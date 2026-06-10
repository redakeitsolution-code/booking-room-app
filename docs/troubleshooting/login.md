# 🔧 Troubleshooting Login Issues

## ✅ Status Verifikasi

Saya sudah memverifikasi:
- ✅ User admin ada di database
- ✅ Password `Secret123` sudah benar
- ✅ Authentication logic bekerja (tested di tinker)
- ✅ Routes sudah terdaftar dengan benar
- ✅ Cache sudah di-clear

## 🔍 Langkah Troubleshooting

### 1. **Clear Browser Cache**
Masalah paling umum adalah browser cache. Coba:

**Chrome/Edge:**
- Press `Ctrl + Shift + Delete`
- Pilih "Cached images and files"
- Clear data
- Atau hard refresh: `Ctrl + Shift + R`

**Firefox:**
- Press `Ctrl + Shift + Delete`
- Pilih "Cache"
- Clear Now
- Atau hard refresh: `Ctrl + F5`

### 2. **Pastikan Credentials Benar**
```
Email: admin@kantor.com
Password: Secret123
```

**Perhatikan:**
- ✅ Email: lowercase, tanpa spasi
- ✅ Password: case-sensitive (S besar, s kecil, 123)
- ✅ Tidak ada spasi di awal/akhir

### 3. **Check Database**
Pastikan user ada di database:
```bash
php artisan tinker
>>> User::where('email', 'admin@kantor.com')->first();
```

Jika tidak ada, jalankan seeder:
```bash
php artisan db:seed --class=UserSeeder
```

### 4. **Clear Laravel Cache**
```bash
php artisan config:clear
php artisan cache:clear
php artisan route:clear
php artisan view:clear
```

### 5. **Check Session Storage**
Pastikan folder `storage/framework/sessions` writable:
```bash
chmod -R 775 storage/framework/sessions
chown -R www-data:www-data storage/framework/sessions
```

### 6. **Test Authentication Langsung**
```bash
php artisan tinker
>>> Auth::attempt(['email' => 'admin@kantor.com', 'password' => 'Secret123']);
# Should return: true
```

### 7. **Check Browser Console**
Buka browser DevTools (F12) dan check:
- **Console tab**: Apakah ada JavaScript errors?
- **Network tab**: Apakah request ke `/login` berhasil?
  - Status code harus 200 atau 302
  - Check request payload (email & password terkirim)

### 8. **Check Laravel Logs**
```bash
tail -f storage/logs/laravel.log
```
Lalu coba login lagi dan lihat apakah ada error di log.

### 9. **Verify Session Driver**
Check `.env` file:
```env
SESSION_DRIVER=file
SESSION_LIFETIME=120
```

### 10. **Test dengan User Lain**
Coba login dengan user lain:
```
Email: john@kantor.com
Password: password
```

## 🐛 Common Issues & Solutions

### Issue: "Email atau password tidak sesuai"

**Possible Causes:**
1. ❌ Password salah (case-sensitive)
2. ❌ Email salah atau ada typo
3. ❌ User tidak ada di database
4. ❌ Session storage issue
5. ❌ Browser cache issue

**Solutions:**
1. ✅ Copy-paste email: `admin@kantor.com`
2. ✅ Copy-paste password: `Secret123`
3. ✅ Run seeder: `php artisan db:seed --class=UserSeeder`
4. ✅ Clear browser cache
5. ✅ Check storage permissions

### Issue: "Email tidak terdaftar"

**Solution:**
```bash
php artisan db:seed --class=UserSeeder
```

### Issue: Redirect Loop

**Solution:**
1. Clear browser cookies untuk domain
2. Check middleware configuration
3. Verify route names

### Issue: Session Not Persisting

**Solution:**
```bash
# Check permissions
ls -la storage/framework/sessions

# Fix permissions
chmod -R 775 storage
chown -R www-data:www-data storage
```

## 🧪 Quick Test

### Test 1: Verify User Exists
```bash
php artisan tinker --execute="echo App\Models\User::where('email', 'admin@kantor.com')->exists() ? 'EXISTS' : 'NOT FOUND';"
```

### Test 2: Verify Password
```bash
php artisan tinker --execute="
\$user = App\Models\User::where('email', 'admin@kantor.com')->first();
echo Illuminate\Support\Facades\Hash::check('Secret123', \$user->password) ? 'PASSWORD OK' : 'PASSWORD WRONG';
"
```

### Test 3: Test Authentication
```bash
php artisan tinker --execute="
echo Illuminate\Support\Facades\Auth::attempt(['email' => 'admin@kantor.com', 'password' => 'Secret123']) ? 'AUTH SUCCESS' : 'AUTH FAILED';
"
```

## 📋 Checklist

Sebelum report issue, pastikan:

- [ ] Browser cache sudah di-clear
- [ ] Email: `admin@kantor.com` (exact, no spaces)
- [ ] Password: `Secret123` (case-sensitive)
- [ ] User sudah di-seed: `php artisan db:seed --class=UserSeeder`
- [ ] Laravel cache cleared: `php artisan config:clear`
- [ ] Storage permissions OK
- [ ] No JavaScript errors di console
- [ ] Network request berhasil (200/302)

## 🔄 Reset (tanpa menghapus database)

> **PENTING:** Jangan `migrate:fresh` / `migrate:refresh` di server production — semua user & booking akan hilang. Lihat [database-production.md](../guides/database-production.md).

Jika masih tidak bekerja, reset cache & permission saja:

```bash
# 1. Clear all caches
php artisan config:clear
php artisan cache:clear
php artisan route:clear
php artisan view:clear

# 2. Pastikan migrasi up to date (AMAN — tidak menghapus data)
php artisan migrate --force

# 3. Hanya development / DB kosong: user demo
# php artisan db:seed --class=UserSeeder

# 4. Fix permissions
chmod -R 775 storage bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache

# 5. Restart server
php artisan serve
```

## 📞 Still Not Working?

Jika masih error setelah semua langkah di atas:

1. **Check Laravel Logs:**
   ```bash
   tail -50 storage/logs/laravel.log
   ```

2. **Check Browser Network Tab:**
   - Open DevTools (F12)
   - Go to Network tab
   - Try login
   - Check POST /login request
   - See request payload and response

3. **Verify .env Configuration:**
   ```env
   APP_ENV=local
   APP_DEBUG=true
   SESSION_DRIVER=file
   ```

4. **Test dengan curl:**
   ```bash
   curl -X POST http://localhost:8000/login \
     -H "Content-Type: application/json" \
     -d '{"email":"admin@kantor.com","password":"Secret123"}' \
     -c cookies.txt -v
   ```

## ✅ Expected Behavior

Setelah login berhasil:
- ✅ Redirect ke `/admin/dashboard` (untuk admin)
- ✅ Redirect ke `/dashboard` (untuk user)
- ✅ Navbar menampilkan nama user
- ✅ Role badge terlihat (ADMIN/USER)
- ✅ Bisa akses protected routes

## 🎯 Quick Fix Commands

```bash
# Aman di production (tidak menghapus user/booking)
php artisan migrate --force && \
php artisan config:clear && \
php artisan cache:clear && \
php artisan route:clear && \
chmod -R 775 storage bootstrap/cache
```

---

**Jika masih error, coba hard refresh browser (Ctrl+Shift+R) dan pastikan credentials benar!**

