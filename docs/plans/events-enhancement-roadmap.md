# Events Enhancement Roadmap

Rencana eksekusi bertahap untuk pengembangan modul Events. Setiap fase dapat dikerjakan dan diuji secara independen.

## Baseline

Modul events menggunakan 3 tabel: `events`, `event_batches`, `event_enrollments`.

| Area | Sebelum roadmap | Setelah roadmap |
|------|-----------------|-----------------|
| Klasifikasi | `specialty` free-text per batch | Master `event_classifications` + FK di event |
| Cross-event | Tidak ada blokir | Default blokir enrollment aktif di event lain |
| Publish | Jendela `publish_start_at` / `publish_end_at` (tanpa status manual) | Fase waiting/open/closed otomatis |
| User listing | Katalog saja | Kelas mendatang + program dalam satu halaman |
| Kalender | Tercampur di `/calendar` | Kalender khusus `/events/calendar` |
| Akses user | Role global saja | `events_access` per user |

## Urutan fase

```
Fase 1 Klasifikasi → Fase 2 Akses User → Fase 3 Cross-Event
→ Fase 4 Publish Window → Fase 5 Upcoming UI → Fase 6 Event Calendar
```

## Fase 1 — Master Klasifikasi Event

**Tujuan:** Admin kelola master klasifikasi; event punya klasifikasi; tampil di user.

### Checklist

- [x] Migration `event_classifications` + FK `events.event_classification_id`
- [x] Model `EventClassification`, relasi di `Event`
- [x] Admin CRUD klasifikasi
- [x] Dropdown klasifikasi di form event create/edit
- [x] Badge klasifikasi di user events index & show
- [x] Feature test dasar

### File utama

- `database/migrations/*_create_event_classifications_table.php`
- `app/Models/EventClassification.php`
- `app/Http/Controllers/Admin/EventClassificationController.php`
- `resources/js/Pages/Admin/EventClassifications/Index.tsx`

### Acceptance

Admin CRUD klasifikasi; event punya picker; user melihat klasifikasi di list & detail.

---

## Fase 2 — Akses User ke Module Events

**Tujuan:** Admin menandai level akses events per user di Kelola User.

| `events_access` | Sidebar | Lihat | Daftar | Kelola events |
|-----------------|---------|-------|--------|---------------|
| `none` | Hidden | - | - | - |
| `view` | Visible | Ya | Tidak | Tidak |
| `participate` | Visible | Ya | Ya | Tidak |
| `manage` | Visible | Ya | Ya | Ya (admin events routes) |

### Checklist

- [x] Migration `users.events_access`
- [x] Helper `User::canViewEvents()` dll.
- [x] Middleware `EnsureEventsAccess`, `EnsureEventsManage`
- [x] Share `eventsAccess` via Inertia
- [x] UI di ManageUsers
- [x] Sembunyikan menu Events jika `none`
- [x] Sembunyikan tombol Daftar jika `view`

### Acceptance

Admin set akses per user; view-only tidak bisa enroll; user `manage` akses CRUD events.

---

## Fase 3 — Aturan Cross-Event Enrollment

**Tujuan:** Default blokir enrollment aktif di event lain; flag `allow_cross_event_enrollment` per event.

**Keputusan:** Hanya enrollment **aktif** (`confirmed`/`waitlisted`) di event lain yang memblokir.

### Checklist

- [x] Migration `allow_cross_event_enrollment` di `event_batches` (bukan di event)
- [x] Kolom `status` dihapus dari `events`
- [x] Logic di `EventEnrollmentService::enroll()`
- [x] Checkbox di modal tambah/edit batch (admin)
- [x] Feature tests

### Acceptance

Cross-event enforced + tested; admin toggle per event.

---

## Fase 4 — Publish Window

**Tujuan:** Event publish dengan rentang waktu; fase waiting sebelum window buka.

### Checklist

- [x] Migration `publish_start_at`, `publish_end_at`
- [x] `Event::isVisibleToUsers()`, `isEnrollmentOpen()`, `displayPhase()`
- [x] Update enrollment service
- [x] Admin datetime picker
- [x] Badge fase di user UI

### Acceptance

Admin set window; user lihat event waiting; enroll hanya saat window open.

---

## Fase 5 — Event Mendatang (Konsolidasi UI)

**Tujuan:** Satu halaman `/events` untuk kelas mendatang + program tersedia.

### Checklist

- [x] `User/EventController::index()` return `myUpcoming` + `availableEvents`
- [x] Redesign `User/Events/Index.tsx`
- [x] `History.tsx` fokus sudah diikuti

### Acceptance

User lihat kelas mendatang tanpa buka halaman terpisah.

---

## Fase 6 — Kalender Events Terpisah

**Tujuan:** Kalender booking hanya booking; events punya kalender sendiri.

### Checklist

- [x] `User/EventCalendarController`, `Admin/EventCalendarController`
- [x] Routes `/events/calendar`, `/admin/events/calendar`
- [x] Hapus events dari booking calendar controllers
- [x] Pages `User/Events/Calendar.tsx`, `Admin/Events/Calendar.tsx`
- [x] Tombol Kalender di module events

### Acceptance

`/calendar` = booking only; `/events/calendar` = events only.

---

## Catatan implementasi

- Visibility logic terpusat di model `Event`.
- Default `events_access=participate`, `allow_cross_event_enrollment=false` untuk backward compat.
- User `manage` akses admin events routes via middleware terpisah dari full admin.
