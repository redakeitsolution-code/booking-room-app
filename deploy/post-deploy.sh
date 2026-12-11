#!/usr/bin/env bash
# Dijalankan di SERVER oleh GitHub Actions SETELAH rsync (lihat .github/workflows/ci-cd.yml):
#   ssh deploy-target "bash -ls -- /www/wwwroot/booking-room" < deploy/post-deploy.sh
# Bisa juga dijalankan manual di server:  bash deploy/post-deploy.sh /www/wwwroot/booking-room
#
# Frontend (public/build) sudah di-build di CI dan ikut ter-rsync, jadi server tidak perlu Node/npm.
# Isi script dibungkus fungsi main() supaya perintah di dalamnya tidak membaca sisa script dari stdin.
set -euo pipefail

# PHP-FPM di aaPanel berjalan sebagai user/grup `www`.
WEB_GROUP="${WEB_GROUP:-www}"

main() {
    local deploy_path="${1:?Path deploy tidak dikirim (argumen pertama).}"
    cd "$deploy_path"

    # 1. Folder runtime yang sengaja tidak dikelola rsync. Dibuat di sini supaya server baru
    #    langsung lengkap. Aman diulang.
    mkdir -p storage/app/private storage/app/public \
             storage/framework/cache/data storage/framework/sessions storage/framework/views \
             storage/logs bootstrap/cache public/.well-known/acme-challenge

    # 2. Pastikan versi PHP & ekstensi server memenuhi composer.lock. Tanpa cek ini composer hanya
    #    bilang "Your lock file does not contain a compatible set of packages", yang mudah dikira
    #    lock rusak padahal ekstensinya saja yang belum aktif di aaPanel.
    echo "→ Cek kebutuhan platform (PHP & ekstensi)"
    if ! composer check-platform-reqs --lock --no-dev --no-interaction; then
        echo "::error::PHP/ekstensi di server belum memenuhi composer.lock. Aktifkan ekstensi yang FAILED di aaPanel → App Store → PHP → Install extensions, lalu deploy ulang."
        exit 1
    fi

    # 3. Dependensi PHP. --no-scripts: hook pre-package-uninstall framework lama bisa mem-boot
    #    aplikasi di tengah penghapusan paket lalu mati. Script (package:discover) dijalankan
    #    setelah vendor lengkap lewat dump-autoload.
    echo "→ composer install"
    composer install --no-dev --optimize-autoloader --no-interaction --no-progress --no-scripts
    composer dump-autoload --no-dev --optimize --no-interaction

    # 4. Symlink public/storage → storage/app/public (foto ruangan, foto voucher).
    #    Dibuat ulang kalau belum ada ATAU menunjuk ke tempat lain (mis. symlink ikut tersalin dari
    #    laptop developer dan mengarah ke /home/...).
    if [ "$(readlink public/storage 2>/dev/null)" != "$PWD/storage/app/public" ]; then
        php artisan storage:link --force
    fi

    # 5. Migrasi: hanya menjalankan migrasi yang pending, data lama tidak disentuh.
    #    Perintah destruktif (migrate:fresh, db:wipe, ...) diblokir di production oleh AppServiceProvider.
    echo "→ Migrasi database"
    php artisan migrate --force

    # 6. Cache config, route, view, event untuk performa production.
    echo "→ Cache Laravel"
    php artisan optimize

    # Worker queue (kalau nanti dipakai) menyimpan kode lama di memori sampai di-restart.
    php artisan queue:restart

    fix_permissions

    echo "✅ Deploy selesai: $(date '+%F %T %Z')"
}

# File yang dibuat artisan barusan (log, view cache, ...) dimiliki user deploy. PHP-FPM (`www`)
# harus tetap bisa menulisnya, jadi file itu dipindah ke grup www lalu diberi izin grup.
# - Hanya file MILIK user deploy yang disentuh: file milik `www` tidak bisa di-chmod user lain,
#   dulu itu membuat deploy gagal padahal aplikasi sudah ter-deploy.
# - chmod hanya untuk file yang SUDAH bergrup www. Kalau chgrp gagal (user deploy bukan anggota
#   grup www), izin lama dibiarkan: mengunci file ke 2770/660 justru membuat situs error.
# Folder diberi 2770 supaya file baru mewarisi grup www, tanpa akses "other".
fix_permissions() {
    local owner
    owner="$(id -un)"
    echo "→ Permission storage & bootstrap/cache (grup $WEB_GROUP)"

    if ! getent group "$WEB_GROUP" >/dev/null; then
        echo "::warning::Grup '$WEB_GROUP' tidak ada di server, permission storage tidak diubah."
        return 0
    fi
    if [ "$(id -u)" -ne 0 ] && ! id -nG | tr ' ' '\n' | grep -qx "$WEB_GROUP"; then
        echo "::warning::User $owner bukan anggota grup $WEB_GROUP, permission storage tidak diubah. Jalankan: sudo usermod -aG $WEB_GROUP $owner"
        return 0
    fi

    find storage bootstrap/cache -user "$owner" ! -group "$WEB_GROUP" -exec chgrp "$WEB_GROUP" {} + 2>/dev/null || true
    find storage bootstrap/cache -user "$owner" -group "$WEB_GROUP" -type d -exec chmod 2770 {} + 2>/dev/null || true
    find storage bootstrap/cache -user "$owner" -group "$WEB_GROUP" -type f -exec chmod 660 {} + 2>/dev/null || true

    # .env berisi password database: hanya pemilik + grup www yang boleh membaca.
    if [ -O .env ] && chgrp "$WEB_GROUP" .env 2>/dev/null; then
        chmod 640 .env
    fi
}

main "$@" </dev/null
