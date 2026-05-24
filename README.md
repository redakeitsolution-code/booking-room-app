# Booking Room App

Aplikasi pemesanan ruang meeting untuk RFG Group. Stack: **Laravel** + **Inertia.js** + **React** + **TypeScript** + **Tailwind CSS v4**.

## Quick start

```bash
composer install
npm install
cp .env.example .env   # sesuaikan database jika perlu
php artisan key:generate
npm run build
php artisan serve
```

Buka http://localhost:8000 — halaman login di `/login`.

Untuk detail setup, routes, dan status implementasi, lihat [docs/implementation.md](docs/implementation.md).

## Dokumentasi

Semua panduan ada di folder **[docs/](docs/)**:

- [Indeks dokumentasi](docs/README.md)
- [Implementasi & menjalankan proyek](docs/implementation.md)
- [Panduan modul & fitur](docs/guides/modules.md)
- [UAT & checklist testing](docs/testing/uat-guide.md)
- [Troubleshooting](docs/troubleshooting/login.md)

## Struktur singkat

```
app/              # Backend Laravel (controllers, models, middleware)
resources/js/     # Frontend React + Inertia (Pages, Components, Layouts)
routes/web.php    # Routes aplikasi
docs/             # Dokumentasi proyek
```

## License

Proyek internal / sesuai lisensi yang berlaku untuk repositori ini.
