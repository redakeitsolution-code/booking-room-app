#!/usr/bin/env bash
# Dijalankan di SERVER oleh GitHub Actions SEBELUM file dikirim (lihat .github/workflows/ci-cd.yml):
#   ssh deploy-target "bash -ls -- /www/wwwroot/booking-room" < deploy/preflight.sh
# Tidak mengubah apa pun. Kalau gagal, deploy berhenti dan server tetap memakai versi lama.
#
# Isi script dibungkus fungsi main(): bash membaca seluruh fungsi dari stdin dulu sebelum
# menjalankannya, jadi perintah di dalamnya tidak bisa "memakan" sisa script dari stdin.
set -euo pipefail

main() {
    local deploy_path="${1:?Path deploy tidak dikirim (argumen pertama).}"

    echo "→ Target: $deploy_path ($(id -un)@$(hostname))"

    if [ ! -d "$deploy_path" ]; then
        echo "::error::Folder $deploy_path tidak ada. Buat dulu site-nya di aaPanel (lihat docs/deployment/aapanel.md)."
        exit 1
    fi

    # .env dibuat manual sekali per server. Sekaligus pengaman: rsync --delete hanya diizinkan
    # ke folder yang memang sudah disiapkan untuk aplikasi ini.
    if [ ! -f "$deploy_path/.env" ]; then
        echo "::error::$deploy_path/.env belum ada. Salin .env.example ke server, isi nilai production, lalu jalankan ulang workflow."
        exit 1
    fi

    if [ ! -w "$deploy_path" ]; then
        echo "::error::User $(id -un) tidak punya izin tulis ke $deploy_path."
        exit 1
    fi

    for tool in php composer; do
        if ! command -v "$tool" >/dev/null 2>&1; then
            echo "::error::'$tool' tidak ditemukan di PATH server untuk user $(id -un)."
            exit 1
        fi
    done
    echo "→ $(composer --version 2>/dev/null | head -n1)"

    check_php_version
}

# Diambil dari project Reflash (deploy/check-php-version.sh): hentikan deploy selama PHP CLI
# atau PHP-FPM server masih build yang rentan PHP2Shell.
check_php_version() {
    php -r '
      $fixed = ["8.2" => "8.2.35", "8.3" => "8.3.36", "8.4" => "8.4.27", "8.5" => "8.5.12"];
      $branch = PHP_MAJOR_VERSION . "." . PHP_MINOR_VERSION;
      $required = $fixed[$branch] ?? (version_compare($branch, "8.5", ">") ? null : "8.2.35");
      echo "→ PHP CLI: " . PHP_VERSION . " (" . realpath(PHP_BINARY) . ")" . PHP_EOL;
      if ($required !== null && version_compare(PHP_VERSION, $required, "<")) {
        echo "::error::PHP " . PHP_VERSION . " masih rentan PHP2Shell (CVE-2026-109618/109619). Update ke >= " . $required . " lewat App Store aaPanel, lalu restart PHP-FPM." . PHP_EOL;
        exit(1);
      }
    '

    local php_root fpm_bin fpm_version master_pid master_started
    php_root="$(dirname "$(dirname "$(readlink -f "$(command -v php)")")")"
    fpm_bin="$php_root/sbin/php-fpm"
    if [ ! -x "$fpm_bin" ]; then
        echo "::warning::PHP-FPM tidak ditemukan di $fpm_bin, versi dan restart FPM tidak dicek."
        return 0
    fi
    fpm_version="$("$fpm_bin" -v)"
    echo "→ PHP-FPM: ${fpm_version%%$'\n'*}"

    master_pid="$(pgrep -o -f "php-fpm: master process \($php_root/" || true)"
    if [ -z "$master_pid" ]; then
        echo "::warning::Proses master PHP-FPM untuk $php_root tidak ditemukan, status restart FPM tidak dicek."
        return 0
    fi

    master_started=$(( $(date +%s) - $(ps -o etimes= -p "$master_pid") ))
    if [ "$master_started" -lt "$(stat -c %Y "$fpm_bin")" ]; then
        echo "::error::PHP-FPM belum di-restart sejak binary-nya diupdate, jadi situs masih memakai PHP lama. Jalankan: sudo systemctl restart php-fpm-${php_root##*/}"
        exit 1
    fi
    echo "→ PHP-FPM master aktif sejak $(date -d "@$master_started" '+%F %T %Z')"
}

main "$@" </dev/null
