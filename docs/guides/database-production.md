# Database — Production & Server

Panduan ini mencegah kehilangan data user, booking, dan events saat deploy atau troubleshooting di server live.

## Larangan di production (`APP_ENV=production`)

**Jangan pernah** menjalankan perintah berikut di server yang sudah berisi data asli:

```bash
php artisan migrate:fresh
php artisan migrate:fresh --seed
php artisan migrate:refresh
php artisan migrate:reset
php artisan db:wipe
php artisan migrate:rollback   # kecuali Anda paham batch mana yang di-rollback
```

Perintah di atas **menghapus atau mengosongkan tabel** (termasuk `users`, `bookings`, `rooms`).

Aplikasi memblokir perintah destruktif otomatis saat `APP_ENV=production` (lihat `AppServiceProvider`).

## Yang aman di production

```bash
php artisan migrate:status
php artisan migrate --force
php artisan config:clear
php artisan cache:clear
```

`migrate --force` hanya menjalankan migrasi **pending** dan tidak menghapus baris yang sudah ada.

## Setup pertama kali (hanya development / DB kosong)

Untuk komputer lokal atau database **benar-benar kosong**:

```bash
php artisan migrate
php artisan db:seed   # opsional: user demo @kantor.com
```

`migrate:fresh --seed` **hanya** untuk development ketika Anda sengaja ingin mengosongkan DB lokal.

## Error: `Table 'events' already exists`

Artinya tabel sudah ada di MySQL, tetapi baris migrasi belum tercatat di tabel `migrations`.

**Jangan** pakai `migrate:fresh`.

1. Cek status:

```bash
php artisan migrate:status
```

2. Migrasi events di project ini sudah **idempotent** (aman dijalankan ulang). Coba:

```bash
php artisan migrate --force
```

3. Jika masih gagal, tandai migrasi yang sudah sesuai struktur DB (via phpMyAdmin atau tinker), contoh:

```php
// php artisan tinker — sesuaikan daftar dengan migrate:status
DB::table('migrations')->insert([
    'migration' => '2026_05_12_000001_create_events_tables',
    'batch' => DB::table('migrations')->max('batch') + 1,
]);
```

Lalu `php artisan migrate --force` lagi.

## Backup sebelum migrate di server

```bash
mysqldump -u USER -p NAMA_DATABASE > backup-$(date +%F-%H%M).sql
```

Simpan backup harian di hosting (cPanel, snapshot VPS, dll.).

## Pulihkan data yang hilang

Laravel **tidak** bisa mengembalikan data terhapus tanpa backup. Restore dari:

- Backup hosting / mysqldump
- Snapshot VPS
- Binary log MySQL (jika diaktifkan)

## Login gagal setelah deploy (tanpa menghapus DB)

```bash
php artisan config:clear
php artisan cache:clear
chmod -R 775 storage bootstrap/cache
```

Jika user demo diperlukan **hanya di lokal**:

```bash
php artisan db:seed --class=UserSeeder
```

Jangan seed di production kecuali Anda memang ingin menambah data contoh.
