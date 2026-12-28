# CI/CD & Deploy ke aaPanel

> [← Dokumentasi](../README.md) · Workflow: [`.github/workflows/ci-cd.yml`](../../.github/workflows/ci-cd.yml) · Script server: [`deploy/`](../../deploy/)

Panduan ini menjelaskan pipeline GitHub Actions project Booking Room dan langkah sekali-jalan untuk
menyiapkan server aaPanel. Polanya mengikuti pipeline project Reflash yang sudah berjalan di aaPanel.

## Alur singkat

```
feature/xxx ──PR──▶ development ──push──▶ CI ──hijau──▶ deploy ke server DEVELOPMENT
                         │
                         └──PR──▶ main ──push──▶ CI ──hijau──▶ deploy ke server PRODUCTION
```

| Event | Build frontend | Tes | Deploy |
|-------|:-:|:-:|:-:|
| Pull request ke `development` / `main` | ✅ | ✅ | — |
| Push ke `development` | ✅ | ✅ | ke `DEPLOY_PATH_DEVELOPMENT` |
| Push ke `main` | ✅ | ✅ | ke `DEPLOY_PATH_PRODUCTION` |
| Manual (tab **Actions** → **CI/CD** → **Run workflow**) | ✅ | ✅ | sesuai branch yang dipilih |

Deploy **hanya** jalan kalau build + tes lulus **dan** variable `DEPLOY_PATH_*` untuk branch itu
sudah diisi. Selama variable belum diisi, job deploy berstatus *skipped*, bukan gagal.

## Isi pipeline

1. **Build frontend**: `npm ci` + `npm run build` (Vite) di runner GitHub. Hasil `public/build`
   disimpan sebagai artifact. Server tidak perlu Node/npm, dan VPS kecil tidak kehabisan RAM saat build.
2. **Tests**: PHP 8.4 + **MariaDB 10.11**, sama dengan server (bukan SQLite, karena ada migrasi berisi SQL khusus MySQL),
   `php artisan test`, lalu `php artisan optimize` untuk menangkap error yang biasanya baru muncul
   saat deploy (nama route dobel, dll.).
3. **Deploy** (via SSH):
   1. `deploy/preflight.sh`: cek folder target ada, `.env` sudah ada, `php` & `composer` tersedia,
      dan PHP/PHP-FPM server bukan versi yang rentan PHP2Shell. **Belum ada file yang diubah**;
      kalau gagal, server tetap di versi lama.
   2. `rsync --delete`: kirim kode + `public/build` ke server. Folder runtime tidak disentuh
      (lihat [Yang tidak disentuh rsync](#yang-tidak-disentuh-rsync)).
   3. `deploy/post-deploy.sh`: cek ekstensi PHP vs `composer.lock`, `composer install --no-dev`,
      `storage:link`, `migrate --force`, `optimize`, `queue:restart`, rapikan permission.

## Setup sekali jalan

Lakukan untuk **setiap** server/site (development dan production). Contoh di bawah memakai
`/www/wwwroot/booking-room`; ganti sesuai domain Anda.

### 1. Site & database di aaPanel

1. **Website → Add site**
   - Domain: mis. `booking-dev.domain.com` (development) / `booking.domain.com` (production)
   - PHP version: **8.3 atau 8.4** (minimal 8.2 sesuai `composer.json`)
   - Database: MySQL/MariaDB (server saat ini memakai MariaDB 10.11), catat nama/user/password-nya
2. Buka site → **Site directory**
   - **Running directory**: `/public` → Save
   - Biarkan *Anti-XSS attack (open_basedir)* aktif. Kalau nanti muncul error `open_basedir restriction`,
     lihat [Troubleshooting](#troubleshooting).
3. Site → **URL rewrite** → pilih template **`laravel5`** → Save.
4. Site → **SSL**: pasang Let's Encrypt (folder `.well-known` untuk verifikasinya aman dari rsync).
5. **App Store → PHP 8.x → Setting → Install extensions**: pastikan **`fileinfo`** terpasang
   (di aaPanel tidak terpasang bawaan, padahal dibutuhkan Laravel). Ekstensi lain yang dicek
   otomatis saat deploy: `ctype dom filter hash json libxml mbstring openssl pcre session tokenizer`.
6. Pastikan `composer` tersedia di server: `composer --version`. Kalau belum ada, pasang lewat
   App Store aaPanel atau dari [getcomposer.org](https://getcomposer.org/download/).

File bawaan aaPanel (`index.html`, `404.html`) tidak perlu dihapus manual: rsync menghapusnya
saat deploy pertama. `.user.ini` milik aaPanel sengaja tidak disentuh.

### 2. User SSH untuk deploy

Disarankan user khusus (bukan root) yang menjadi anggota grup `www` (user PHP-FPM di aaPanel).
Jalankan sebagai root di server:

```bash
adduser --disabled-password --gecos "" deploy
usermod -aG www deploy

chown -R deploy:www /www/wwwroot/booking-room
chmod 2775 /www/wwwroot/booking-room
```

> `chown` akan menampilkan *Operation not permitted* untuk `.user.ini`: itu normal (file tersebut
> dikunci aaPanel dengan `chattr +i`).

Kalau tetap memakai root, cukup isi `SERVER_USER` dengan `root`; script deploy menangani permission
`storage/` dan `bootstrap/cache/` untuk keduanya.

### 3. SSH key khusus GitHub Actions

Di komputer lokal (tanpa passphrase):

```bash
ssh-keygen -t ed25519 -C "github-actions-booking-room" -f ~/.ssh/booking_room_deploy -N ""
ssh-copy-id -i ~/.ssh/booking_room_deploy.pub deploy@IP_SERVER

# Tes: harus masuk tanpa password, lalu cek tools
ssh -i ~/.ssh/booking_room_deploy deploy@IP_SERVER 'php -v | head -1; composer --version'
```

Ambil juga host key server untuk secret `SSH_KNOWN_HOSTS` (mencegah penyamaran server):

```bash
ssh-keyscan -p 22 IP_SERVER 2>/dev/null
```

Bandingkan fingerprint-nya dengan yang ada di server (`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`).

### 4. File `.env` di server

`.env` **tidak** dikirim oleh pipeline dan **wajib** ada sebelum deploy pertama (preflight akan
menolak deploy kalau belum ada). Buat `/www/wwwroot/booking-room/.env` dari `.env.example`, minimal:

```dotenv
APP_NAME="Booking Room"
APP_ENV=production          # development: boleh `staging`
APP_KEY=                    # isi hasil: php artisan key:generate --show (jalankan di lokal)
APP_DEBUG=false
APP_URL=https://booking.domain.com
APP_TIMEZONE=Asia/Jakarta

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=nama_db
DB_USERNAME=user_db
DB_PASSWORD=password_db

SESSION_DRIVER=database
CACHE_STORE=database
QUEUE_CONNECTION=database
```

> Dengan `APP_ENV=production`, perintah destruktif (`migrate:fresh`, `db:wipe`, dll.) diblokir
> aplikasi. Lihat juga [database-production.md](../guides/database-production.md).

### 5. Secrets & variables di GitHub

Hanya **admin repo** yang bisa mengisi ini: **Settings → Secrets and variables → Actions**.

**Secrets** (tab *Secrets*):

| Nama | Wajib | Isi |
|------|:-:|-----|
| `SSH_PRIVATE_KEY` | ✅ | Seluruh isi `~/.ssh/booking_room_deploy` (termasuk baris `-----BEGIN…` / `-----END…`) |
| `SERVER_IP` | ✅ | IP atau hostname server |
| `SERVER_USER` | ✅ | User SSH, mis. `deploy` |
| `SERVER_PORT` | — | Port SSH kalau bukan `22` |
| `SSH_KNOWN_HOSTS` | disarankan | Output `ssh-keyscan` di langkah 3. Kosong = diambil otomatis saat deploy (muncul peringatan) |

**Variables** (tab *Variables*):

| Nama | Isi | Efek |
|------|-----|------|
| `DEPLOY_PATH_DEVELOPMENT` | mis. `/www/wwwroot/booking-dev.domain.com` | Push ke `development` ter-deploy ke sini |
| `DEPLOY_PATH_PRODUCTION` | mis. `/www/wwwroot/booking.domain.com` | Push ke `main` ter-deploy ke sini |

Path harus absolut, minimal dua tingkat, dan hanya berisi huruf/angka/`.`/`_`/`-`/`/`
(pengaman supaya `rsync --delete` tidak pernah diarahkan ke folder yang salah).
Kalau development dan production ada di satu server, cukup bedakan variable path-nya.

> Repo ini **public**: log GitHub Actions bisa dibaca siapa pun. Secret otomatis disensor di log,
> tapi jangan pernah menambahkan perintah yang mencetak isi `.env` ke workflow.

### 6. Deploy pertama

1. Push/merge ke `development`, atau **Actions → CI/CD → Run workflow** → pilih `development`.
2. Setelah hijau, buka situsnya. Database sudah termigrasi tapi masih kosong.
3. Buat akun admin pertama. Hati-hati: `DatabaseSeeder` membuat user demo `@kantor.com`; jalankan
   hanya kalau memang diinginkan:
   ```bash
   cd /www/wwwroot/booking-room && php artisan db:seed --force
   ```

## Alur kerja sehari-hari

1. Buat branch dari `development` (`feature/...`, `fix/...`), lalu buka PR ke `development`.
   CI menjalankan build + tes di PR.
2. Merge PR: otomatis deploy ke server development untuk UAT.
3. Setelah UAT lolos, buka PR `development → main`. Merge: otomatis deploy ke production.

## Yang tidak disentuh rsync

Tidak dikirim dan **tidak dihapus** di server:

| Path | Alasan |
|------|--------|
| `.env`, `.user.ini` | Konfigurasi server / file aaPanel (dikunci root) |
| `vendor/` | Dikelola `composer install` di server |
| `storage/app/public/`, `storage/app/private/` | Upload user (foto ruangan, foto voucher) |
| `storage/framework/`, `storage/logs/`, `bootstrap/cache/` | Runtime Laravel (session, cache, log) |
| `storage/*.key`, `database/*.sqlite*` | Kunci & database lokal kalau ada |
| `.well-known/`, `public/.well-known/`, `public/storage` | Verifikasi SSL Let's Encrypt (aaPanel menaruhnya di root site) & symlink storage |
| `tests/`, `docs/`, `Mockup/`, `node_modules/`, `.git*` | Tidak dibutuhkan di server |

File lain di folder deploy yang **tidak ada di repo** akan dihapus (`--delete`). Jangan menyimpan
file manual di folder aplikasi selain di path di atas.

## Rollback

Cara paling aman: `git revert <commit>` di branch yang bermasalah lalu push. Pipeline akan
mendeploy ulang versi sebelumnya.

Migrasi **tidak** di-rollback otomatis. Kalau perlu, jalankan manual setelah backup
(`mysqldump`), dan baca dulu [database-production.md](../guides/database-production.md).

## Troubleshooting

| Gejala | Penyebab & solusi |
|--------|-------------------|
| Job **deploy** *skipped* | Variable `DEPLOY_PATH_DEVELOPMENT`/`_PRODUCTION` belum diisi, atau event-nya pull request (PR tidak pernah deploy). |
| Job **tests** merah, deploy tidak jalan | Memang disengaja: perbaiki tesnya dulu. Jalankan lokal dengan MySQL: `DB_CONNECTION=mysql DB_DATABASE=nama_db_test php artisan test` (pakai database **khusus tes**, isinya dihapus). |
| `Secret SSH_PRIVATE_KEY belum diisi` | Isi secret di GitHub (langkah 5). |
| `Permission denied (publickey)` | Public key belum ada di `~deploy/.ssh/authorized_keys`, atau secret tidak memuat key lengkap. Cek `chmod 700 ~/.ssh` dan `chmod 600 ~/.ssh/authorized_keys`. |
| `Host key verification failed` | Isi `SSH_KNOWN_HOSTS` tidak cocok dengan server (server di-install ulang / port beda). Ambil ulang dengan `ssh-keyscan -p PORT IP`. |
| `.env belum ada` | Buat `.env` di server (langkah 4). |
| `PHP ... masih rentan PHP2Shell` | Update PHP lewat **App Store** aaPanel, lalu `sudo systemctl restart php-fpm-84` (sesuaikan versi). |
| `PHP/ekstensi di server belum memenuhi composer.lock` | Lihat baris `FAILED` di log, pasang ekstensinya di **App Store → PHP → Install extensions**, lalu deploy ulang. |
| `... has been disabled for security reasons` (mis. `putenv`, `proc_open`, `symlink`) | aaPanel → **App Store → PHP → Setting → Disabled functions**: hapus fungsi tersebut, lalu restart PHP. |
| `open_basedir restriction in effect` | Site → **Site directory**: pastikan *Running directory* `/public` sudah disimpan (aaPanel memperbarui `open_basedir`), atau matikan lalu nyalakan lagi *Anti-XSS attack*. |
| rsync exit code **23** | Ada file di folder deploy yang tidak bisa dihapus/ditimpa user deploy (biasanya milik root). Cek di log baris `cannot delete`/`failed`, lalu `chown deploy:www` file itu (atau tambahkan pengecualian di workflow kalau memang file milik server). |
| Halaman 500 setelah deploy, log: `Permission denied` di `storage/` | User deploy bukan anggota grup `www` (lihat peringatan di log deploy). Jalankan `usermod -aG www deploy`, lalu `chown -R deploy:www storage bootstrap/cache`. |
| Tampilan lama / aset 404 | Hard refresh browser. Pastikan `public/build/manifest.json` ada di server. |
