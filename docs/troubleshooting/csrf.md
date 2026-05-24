# Troubleshooting CSRF Token Mismatch

## Masalah
Error "CSRF token mismatch" muncul saat submit form atau melakukan request POST/PUT/DELETE.

## Solusi yang Sudah Diimplementasikan

### 1. Auto-Update CSRF Token
- CSRF token otomatis di-update setiap kali ada response dari server
- Token di-share melalui Inertia props
- Meta tag CSRF token otomatis ter-update

### 2. Axios Configuration
- Axios otomatis menggunakan CSRF token dari meta tag
- Token ter-update secara real-time dengan MutationObserver
- Error handling untuk 419 (CSRF mismatch) dengan auto-reload

### 3. Inertia Router
- Inertia router otomatis handle CSRF token
- Token di-refresh setiap kali ada page update

## Cara Mengatasi Jika Masih Error

### 1. Clear Browser Cache & Cookies
```
- Tekan Ctrl+Shift+Delete
- Clear cookies dan cache
- Refresh halaman
```

### 2. Clear Laravel Cache
```bash
php artisan cache:clear
php artisan config:clear
php artisan route:clear
php artisan view:clear
```

### 3. Check Session Configuration
Pastikan di `.env`:
```
SESSION_DRIVER=database
SESSION_LIFETIME=120
```

### 4. Restart Server
```bash
# Jika menggunakan Laravel Sail
./vendor/bin/sail restart

# Atau restart web server
sudo systemctl restart nginx
# atau
sudo systemctl restart apache2
```

### 5. Check Database Session Table
Pastikan tabel `sessions` ada dan bisa diakses:
```bash
php artisan migrate
```

## Debugging

### Check CSRF Token di Browser Console
```javascript
// Di browser console
document.querySelector('meta[name="csrf-token"]')?.getAttribute('content')
```

### Check Session
```bash
php artisan tinker
>>> session()->token()
```

### Check Axios Headers
```javascript
// Di browser console
window.axios.defaults.headers.common['X-CSRF-TOKEN']
```

## File yang Terlibat

1. `resources/js/bootstrap.js` - Setup axios dengan CSRF token
2. `resources/js/app.tsx` - Initialize dan update CSRF token
3. `resources/js/utils/csrfToken.ts` - Utility functions untuk CSRF
4. `app/Http/Middleware/HandleInertiaRequests.php` - Share CSRF token ke frontend
5. `resources/views/app.blade.php` - Meta tag CSRF token

## Catatan Penting

- CSRF token otomatis ter-refresh setiap kali ada response dari server
- Jika masih error, kemungkinan session expired - user perlu login ulang
- Pastikan browser mengizinkan cookies
- Pastikan tidak ada extension browser yang memblokir cookies








