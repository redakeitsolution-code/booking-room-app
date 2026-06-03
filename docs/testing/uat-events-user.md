# UAT — Modul Events (Sisi User)

**Aplikasi:** Meeting Room Booking System — Modul Events  
**URL base:** `http://localhost:8000` (sesuaikan dengan lingkungan Anda)  
**Prasyarat:** `php artisan serve`, database ter-seed, minimal 1 event + batch dari admin  
**Browser:** Chrome, Firefox, Safari, atau Edge (versi terbaru)

**Panduan ringkas untuk tester:** [../guides/events-user-testing.md](../guides/events-user-testing.md)

---

## Akun uji yang disiapkan admin

Buat di **Admin → Kelola User** (atau gunakan seeder):

| Label | Role | Akses Events (`events_access`) | Password contoh | Dipakai untuk |
|-------|------|-------------------------------|-----------------|---------------|
| U-PARTICIPATE | user | Ikut event (`participate`) | `Test1234!` | Alur utama daftar / batalkan |
| U-VIEW | user | Lihat saja (`view`) | `Test1234!` | Hanya melihat, tidak bisa daftar |
| U-NONE | user | Tidak ada akses (`none`) | `Test1234!` | Menu Events disembunyikan |
| ADMIN | admin | — | `Secret123` | Menyiapkan data event & batch |

### Data event yang disiapkan admin

1. **Klasifikasi** (opsional): Admin → Events → Klasifikasi  
2. **Event** dengan jendela publish (`publish_start_at` / `publish_end_at`) dan minimal 2 batch  
3. Satu batch dengan **kuota 1** peserta (untuk uji daftar tunggu)  
4. Satu batch dengan kuota tidak terbatas (opsional)  
5. Di modal edit batch, atur bila perlu:
   - Izinkan duplikat lintas batch (event sama)
   - Izinkan enrollment lintas event

---

## Ringkasan halaman user

| Halaman | URL | Akses minimum |
|---------|-----|---------------|
| Daftar Events | `/events` | `view` |
| Detail Event | `/events/{id}` | `view` |
| Riwayat | `/events/history` | `view` |
| Kalender Events | `/events/calendar` | `view` |
| Daftar batch | POST `/event-batches/{id}/enroll` | `participate` |
| Batalkan daftar | POST `/event-batches/{id}/cancel-enrollment` | `participate` |

**Penting:** `/calendar` = kalender **booking ruangan** saja. Event ada di `/events/calendar`.

---

## TC-EVT-001 — Menu Events & akses `none`

**Prioritas:** High

| # | Langkah | Hasil yang diharapkan | Pass | Fail | Catatan |
|---|---------|----------------------|------|------|---------|
| 1 | Login sebagai U-NONE | Berhasil masuk dashboard user | ☐ | ☐ | |
| 2 | Cek sidebar | Menu **Events** tidak tampil | ☐ | ☐ | |
| 3 | Buka `/events` langsung di address bar | 403 atau akses ditolak | ☐ | ☐ | |

---

## TC-EVT-002 — Akses `view` (lihat saja)

**Prioritas:** High

| # | Langkah | Hasil yang diharapkan | Pass | Fail | Catatan |
|---|---------|----------------------|------|------|---------|
| 1 | Login U-VIEW | Menu **Events** tampil | ☐ | ☐ | |
| 2 | Buka `/events` | Halaman daftar + program tersedia tampil | ☐ | ☐ | |
| 3 | Klik satu program | Detail + daftar batch tampil | ☐ | ☐ | |
| 4 | Cek tombol daftar | Tidak ada atau tidak bisa mendaftar | ☐ | ☐ | |
| 5 | Buka `/events/history` dan `/events/calendar` | Halaman terbuka normal | ☐ | ☐ | |

---

## TC-EVT-003 — Halaman `/events` (user participate)

**Prioritas:** High

| # | Langkah | Hasil yang diharapkan | Pass | Fail | Catatan |
|---|---------|----------------------|------|------|---------|
| 1 | Login U-PARTICIPATE | Menu Events ada | ☐ | ☐ | |
| 2 | Buka `/events` | Bagian **kelas mendatang** tampil jika sudah pernah daftar | ☐ | ☐ | |
| 3 | | Bagian **program tersedia** dengan badge fase | ☐ | ☐ | |
| 4 | Klik tautan ke kalender / riwayat | Navigasi benar | ☐ | ☐ | |
| 5 | Klik satu program | Masuk ke `/events/{id}` | ☐ | ☐ | |

**Badge fase pada kartu program:**

| Fase | Label UI |
|------|----------|
| `waiting` | Akan datang |
| `open` | Pendaftaran dibuka |
| `closed` | Pendaftaran ditutup |

---

## TC-EVT-004 — Publish window & pendaftaran

**Prioritas:** High  
**Data:** Event A — publish mulai besok; Event B — window sudah buka.

| # | Langkah | Hasil yang diharapkan | Pass | Fail | Catatan |
|---|---------|----------------------|------|------|---------|
| 1 | Buka `/events` | Event A tampil dengan badge **Akan datang** | ☐ | ☐ | |
| 2 | Buka detail Event A | Pendaftaran belum dibuka; tidak bisa daftar | ☐ | ☐ | |
| 3 | Buka detail Event B (open) | Tombol daftar batch tersedia | ☐ | ☐ | |
| 4 | Daftar batch Event B | Flash sukses; status Terkonfirmasi atau daftar tunggu | ☐ | ☐ | |
| 5 | Admin set `publish_end` sudah lewat | Event tidak lagi di program tersedia / detail 404 | ☐ | ☐ | |

---

## TC-EVT-005 — Daftar & batalkan (happy path)

**Prioritas:** High

| # | Langkah | Hasil yang diharapkan | Pass | Fail | Catatan |
|---|---------|----------------------|------|------|---------|
| 1 | Detail event open, batch jadwal mendatang | Kuota / sisa slot tampil | ☐ | ☐ | |
| 2 | Klik daftar pada batch | Dialog konfirmasi → sukses | ☐ | ☐ | |
| 3 | Kembali ke `/events` | Batch muncul di kelas mendatang | ☐ | ☐ | |
| 4 | Klik batalkan pendaftaran | Sukses; status hilang / bisa daftar lagi | ☐ | ☐ | |

---

## TC-EVT-006 — Kuota & daftar tunggu

**Prioritas:** Medium  
**Data:** Batch `max_participants = 1`.

| # | Langkah | Hasil yang diharapkan | Pass | Fail | Catatan |
|---|---------|----------------------|------|------|---------|
| 1 | User A daftar batch | Terkonfirmasi | ☐ | ☐ | |
| 2 | User B daftar batch sama | Sukses; status **Menunggu** (waitlisted) | ☐ | ☐ | |
| 3 | User A batalkan | (Opsional) User B dipromosi ke terkonfirmasi | ☐ | ☐ | |

---

## TC-EVT-007 — Cross-batch (event sama)

**Prioritas:** Medium  
**Data:** Batch 1 & 2; keduanya **tanpa** izin duplikat lintas batch.

| # | Langkah | Hasil yang diharapkan | Pass | Fail | Catatan |
|---|---------|----------------------|------|------|---------|
| 1 | Daftar batch 1 | Sukses | ☐ | ☐ | |
| 2 | Daftar batch 2 | Error: sudah terdaftar batch lain di event ini | ☐ | ☐ | |
| 3 | Admin aktifkan izin duplikat di batch 2 | — | ☐ | ☐ | |
| 4 | Ulangi daftar batch 2 | Sukses | ☐ | ☐ | |

---

## TC-EVT-008 — Cross-event

**Prioritas:** Medium  
**Data:** Event X & Y; batch Y **tanpa** izin lintas event.

| # | Langkah | Hasil yang diharapkan | Pass | Fail | Catatan |
|---|---------|----------------------|------|------|---------|
| 1 | Daftar batch di Event X | Sukses | ☐ | ☐ | |
| 2 | Daftar batch di Event Y | Error: masih terdaftar di event lain | ☐ | ☐ | |
| 3 | Batalkan di Event X, daftar Event Y | Sukses | ☐ | ☐ | |
| 4 | Batch Y izinkan lintas event | Bisa aktif di X dan Y bersamaan | ☐ | ☐ | |

---

## TC-EVT-009 — Riwayat (`/events/history`)

**Prioritas:** Medium

| # | Langkah | Hasil yang diharapkan | Pass | Fail | Catatan |
|---|---------|----------------------|------|------|---------|
| 1 | Enrollment dengan sesi **sudah lewat** | Muncul di riwayat | ☐ | ☐ | |
| 2 | Enrollment sesi **belum lewat** | Ada di `/events` (mendatang), tidak di riwayat | ☐ | ☐ | |

---

## TC-EVT-010 — Kalender events

**Prioritas:** Medium

| # | Langkah | Hasil yang diharapkan | Pass | Fail | Catatan |
|---|---------|----------------------|------|------|---------|
| 1 | Buka `/events/calendar` | Batch/event tampil per tanggal | ☐ | ☐ | |
| 2 | Navigasi bulan | Berpindah bulan benar | ☐ | ☐ | |
| 3 | Klik item kalender | Detail / info batch | ☐ | ☐ | |
| 4 | Buka `/calendar` (booking) | Hanya booking ruangan, tanpa event | ☐ | ☐ | |

---

## TC-EVT-011 — Regresi modul booking

**Prioritas:** Low

| # | Langkah | Hasil yang diharapkan | Pass | Fail | Catatan |
|---|---------|----------------------|------|------|---------|
| 1 | U-PARTICIPATE buat booking ruangan | Tetap berhasil | ☐ | ☐ | |
| 2 | U-NONE tidak lihat Events | Booking ruangan tetap bisa | ☐ | ☐ | |

---

## Checklist singkat (~15 menit)

- [ ] U-PARTICIPATE: `/events` → detail → daftar → batalkan  
- [ ] U-VIEW: lihat saja, tidak bisa daftar  
- [ ] U-NONE: tanpa menu Events  
- [ ] Badge fase waiting / open  
- [ ] `/events/history` vs kelas mendatang  
- [ ] `/events/calendar` ≠ `/calendar`  

---

## Otomatisasi (referensi developer)

```bash
php artisan test --filter=EventEnrollmentTest
```

File: `tests/Feature/EventEnrollmentTest.php` (10 skenario enroll/cancel, kuota, cross-batch/event, akses view).

---

## Sign-off

| Peran | Nama | Tanggal | Tanda tangan |
|-------|------|---------|--------------|
| Tester | | | |
| Product Owner | | | |
| Developer | | | |
