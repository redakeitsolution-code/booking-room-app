# Rencana Fitur Voucher

Rencana implementasi modul Voucher: admin membagikan kuota voucher per departemen per periode, user mengajukan voucher, admin/sub admin memvalidasi, lalu form penyelesaian diisi (nominal, nomor lambung, driver, foto).

Status dokumen: **disetujui 9 Desember 2026** (termasuk semua asumsi). Progres: **Fase 1–6 selesai** (9 Desember 2026). Panduan pemakaian: [../guides/voucher.md](../guides/voucher.md).

> **Diperbarui 16 Desember 2026** oleh feedback klien ([voucher-feedback-elektrik-plan.md](voucher-feedback-elektrik-plan.md)): ada jenis Voucher Elektrik (budget Rupiah + pecahan), periode tidak lagi punya tanggal selesai, request cukup satu tanggal, nomor seri saat validasi, aturan 1x menjadi per jenis per departemen, dan laporan memakai Excel + total nominal. Bagian dokumen ini yang bertentangan sudah digantikan oleh dokumen tersebut.

## Alur

```
Admin  : buat Periode (nama + tanggal mulai/selesai) → isi kuota tiap departemen
User   : Request voucher ke departemen ............................ status = Pending
         (pilih departemen, Date From–To, Location From–To)          kuota langsung dipesan
Admin / Sub Admin (dept terkait): Validasi ........................ status = On Progress
User (atau Admin / Sub Admin jika user sibuk): Form penyelesaian ... status = Done
         (nominal, nomor lambung, nama driver, 1 foto)

Cancel : User → request miliknya selama Pending
         Admin / Sub Admin → saat Pending atau On Progress, wajib alasan
         Kuota kembali; request Cancel tidak dihitung ke aturan 1x
```

## Keputusan (hasil wawancara)

| Topik | Keputusan |
|-------|-----------|
| Bentuk kuota | Jumlah voucher (angka), tanpa kode unik per voucher |
| Model kuota | Per periode. Admin membuat periode (nama + tanggal mulai/selesai), lalu mengisi kuota tiap departemen |
| Periode untuk request | Periode yang aktif saat request diajukan |
| Aturan 1x | Tiap user hanya boleh 1 request per departemen **per periode** |
| Pemotongan kuota | Saat request diajukan (Pending); dikembalikan bila Cancel |
| Status | Pending → On Progress → Done, plus Cancel |
| Cancel | User: selama Pending. Admin/Sub Admin: Pending atau On Progress, dengan alasan |
| Request Cancel | Tidak dihitung ke aturan 1x; user boleh request ulang |
| Departemen | Jadi master data; user bebas memilih departemen mana pun |
| Form booking ruangan | Ikut memakai master departemen yang sama (menggantikan daftar hardcode) |
| Sub Admin | Role baru `sub_admin`, memegang 1 atau lebih departemen |
| Sub Admin: validasi | Boleh memvalidasi dan cancel request di departemennya |
| Sub Admin: bypass | Boleh mengisi form penyelesaian atas nama user di departemennya |
| Sub Admin: akses lain | Tetap punya semua fitur user (booking, events, request voucher) + menu kelola voucher. Tidak bisa membuka menu admin lain |
| Form request | Date From/To = tanggal saja; Location From/To = teks bebas |
| Foto | 1 foto wajib, JPG/PNG/WEBP, maks 2 MB |
| Report | Kuota, terpakai, sisa per departemen + filter periode & departemen + detail tiap request + export CSV. Admin: semua departemen; Sub Admin: departemennya saja |
| Notifikasi | Badge jumlah request Pending di sidebar Admin/Sub Admin. Tanpa email |

## Asumsi (sudah dikonfirmasi)

1. **Done langsung** saat form penyelesaian disimpan, tanpa pengecekan ulang oleh admin.
2. **Sisa kuota hangus** di akhir periode (tidak dibawa ke periode berikutnya).
3. **Periode tidak boleh tumpang tindih**, sehingga paling banyak ada satu periode aktif. Tanpa periode aktif, user tidak bisa request.
4. Request yang sudah **On Progress tetap bisa diselesaikan** walaupun periodenya sudah lewat.
5. Date From minimal hari ini; Date To ≥ Date From. Tanggal perjalanan tidak harus di dalam rentang periode.
6. Nominal dalam **Rupiah bulat** (tanpa desimal).
7. Hanya **Admin** yang mengelola master departemen, periode & kuota, dan penugasan Sub Admin.
8. Sub Admin login dan diatur seperti user biasa (Personal Number, `events_access` bisa dipilih).
9. Foto disimpan di **disk private** (bukan `public` seperti gambar ruangan), dan hanya bisa dibuka oleh pemilik request, Admin, dan Sub Admin departemen terkait.
10. User yang punya riwayat voucher **tidak bisa dihapus** (FK restrict), supaya riwayat dan hitungan kuota tidak ikut hilang. Admin mendapat pesan error yang jelas.
11. Departemen yang sudah dipakai tidak dihapus, tapi **dinonaktifkan** (`is_active = false`).
12. Kode departemen tetap disimpan sebagai string di `bookings.department`, jadi data booking lama tidak perlu dimigrasi.

## Desain data

### `departments` (master)

| Kolom | Tipe | Catatan |
|-------|------|---------|
| id | bigint | |
| code | string(20), unique | `SED`, `FPD`, ... (nilai yang disimpan di `bookings.department`) |
| name | string | `Strategic Funding Ecosystem Department` |
| is_active | boolean, default true | Yang nonaktif tidak muncul di dropdown |

Data awal SED, FPD, PPC, FGP, BCS (dari daftar hardcode lama di `resources/js/Pages/User/Rooms.tsx`) diisi **di dalam migrasi**, bukan di seeder. Alasannya, server production hanya menjalankan `migrate --force`; kalau data awal hanya ada di seeder, dropdown departemen di form booking akan kosong. Pola ini sama dengan `event_classifications`.

### `department_user` (penugasan Sub Admin)

`department_id`, `user_id`, unique(`department_id`, `user_id`). Hanya bermakna untuk user dengan role `sub_admin`.

### `voucher_periods`

| Kolom | Tipe | Catatan |
|-------|------|---------|
| id | bigint | |
| name | string | `Desember 2026` |
| start_date, end_date | date | Tidak boleh tumpang tindih dengan periode lain |
| created_by | FK users | |

### `voucher_quotas`

| Kolom | Tipe | Catatan |
|-------|------|---------|
| id | bigint | |
| voucher_period_id | FK | |
| department_id | FK | |
| quota | unsigned int | Tidak boleh diubah di bawah jumlah yang sudah terpakai |

Unique(`voucher_period_id`, `department_id`).

**Terpakai** = jumlah `voucher_requests` di kuota ini dengan status selain `cancelled` (Pending + On Progress + Done). Nilai ini dihitung, bukan disimpan, sehingga hanya ada satu sumber kebenaran. **Sisa** = `quota − terpakai`.

### `voucher_requests`

| Kolom | Tipe | Catatan |
|-------|------|---------|
| id | bigint | |
| user_id | FK users, restrict | Pemohon |
| voucher_quota_id | FK voucher_quotas, restrict | Menentukan periode + departemen |
| date_from, date_to | date | |
| location_from, location_to | string(255) | |
| status | enum `pending`, `on_progress`, `done`, `cancelled` | Default `pending` |
| validated_by, validated_at | FK users / timestamp, nullable | |
| nominal | unsigned bigint, nullable | Diisi saat penyelesaian |
| hull_number | string(50), nullable | Nomor lambung |
| driver_name | string(100), nullable | |
| photo_path | string, nullable | Path di disk private |
| completed_by, completed_at | FK users / timestamp, nullable | Bisa berbeda dari `user_id` (bypass) |
| cancelled_by, cancelled_at, cancel_reason | nullable | |

Index: (`voucher_quota_id`, `status`), (`user_id`, `status`).

### Perubahan `users`

- Enum `role` menjadi `admin`, `sub_admin`, `user`.
- Relasi `managedDepartments()` (belongsToMany lewat `department_user`).

## Aturan bisnis & konkurensi

Semua perubahan status dilakukan di `App\Services\VoucherRequestService`, mengikuti pola `EventEnrollmentService` (`DB::transaction` + `lockForUpdate`).

**Submit request**
1. Ada periode aktif (hari ini di antara `start_date` dan `end_date`).
2. Departemen punya baris kuota di periode itu dan departemennya aktif.
3. Kunci baris `voucher_quotas` (`lockForUpdate`), lalu hitung terpakai. Tolak bila `terpakai >= quota`.
4. Tolak bila user sudah punya request non-cancelled di kuota yang sama (aturan 1x).
5. Simpan dengan status `pending`.

Penguncian baris kuota di langkah 3 membuat dua request bersamaan tidak bisa sama-sama mengambil voucher terakhir, dan juga mencegah dobel request dari user yang sama.

**Validasi:** hanya dari `pending` ke `on_progress`.
**Penyelesaian:** hanya dari `on_progress` ke `done`. Semua field wajib, termasuk foto.
**Cancel:** user hanya untuk `pending` miliknya; Admin/Sub Admin untuk `pending`/`on_progress`, alasan wajib.
**Ubah kuota:** nilai baru ≥ terpakai.
**Hapus periode:** hanya bila belum ada request.

## Hak akses

| Aksi | User | Sub Admin | Admin |
|------|:----:|:---------:|:-----:|
| Request voucher, lihat & cancel request sendiri (Pending) | ✓ | ✓ | ✓ |
| Isi form penyelesaian request sendiri | ✓ | ✓ | ✓ |
| Lihat daftar request departemen | | dept sendiri | semua |
| Validasi / cancel request orang lain | | dept sendiri | semua |
| Isi form penyelesaian atas nama user (bypass) | | dept sendiri | semua |
| Report voucher + export CSV | | dept sendiri | semua |
| Kelola departemen, periode & kuota, penugasan Sub Admin | | | ✓ |

Implementasi:
- Middleware baru `voucher.manage`: lolos untuk `admin`, atau `sub_admin` yang memegang minimal 1 departemen.
- `VoucherRequestPolicy` (`view`, `validate`, `cancel`, `complete`, `viewPhoto`) untuk cek per request dan per departemen.
- Helper di `User`: `isSubAdmin()`, `managedDepartmentIds()`, `canManageVoucherDepartment(int $departmentId)`.
- Query daftar dan report untuk Sub Admin selalu di-scope ke `managedDepartmentIds()`.

## Halaman & route

**User** (`auth`)

| Route | Halaman / aksi |
|-------|----------------|
| `GET /vouchers` | `User/Vouchers/Index`: "Voucher Saya". Daftar request + status, tombol Request Voucher (modal), Isi Form Penyelesaian (modal, saat On Progress), Cancel (saat Pending). Dropdown departemen menampilkan sisa kuota periode aktif |
| `POST /vouchers` | Submit request |
| `POST /vouchers/{voucherRequest}/cancel` | Cancel oleh pemilik |
| `POST /vouchers/{voucherRequest}/complete` | Form penyelesaian (multipart). Dipakai pemilik maupun Admin/Sub Admin, diotorisasi lewat policy |
| `GET /vouchers/{voucherRequest}/photo` | Menampilkan foto dari disk private (policy `viewPhoto`) |

**Admin + Sub Admin** (`auth`, `voucher.manage`, prefix `/admin`)

| Route | Halaman / aksi |
|-------|----------------|
| `GET /admin/voucher-requests` | `Admin/Vouchers/Requests`: daftar request (filter status, periode, departemen), aksi Validasi / Cancel / Isi Form Penyelesaian |
| `POST /admin/voucher-requests/{voucherRequest}/validate` | Pending → On Progress |
| `POST /admin/voucher-requests/{voucherRequest}/cancel` | Cancel dengan alasan |
| `GET /admin/voucher-report` | `Admin/Vouchers/Report`: ringkasan per departemen + detail; `?export=1` untuk CSV |

**Admin saja** (`auth`, `admin`, prefix `/admin`)

| Route | Halaman / aksi |
|-------|----------------|
| `/admin/departments` (index, store, update, destroy/nonaktifkan) | `Admin/Departments/Index` |
| `/admin/voucher-periods` (index, store, update, destroy) | `Admin/Vouchers/Periods`: buat periode dan isi kuota semua departemen dalam satu form ("generate") |

**Menu**
- AdminLayout: grup baru "Voucher" (Request Voucher + badge Pending, Periode & Kuota, Laporan Voucher), dan "Kelola Departemen" di grup Administrasi.
- UserLayout: grup "Voucher" (Voucher Saya). Untuk Sub Admin ditambah Kelola Request Voucher (+ badge) dan Laporan Voucher.
- Halaman voucher yang dibuka Sub Admin memakai **UserLayout**, karena Sub Admin tetap di panel user. Halaman Events untuk `events_access=manage` saat ini selalu memakai AdminLayout, sehingga user non-admin melihat menu admin yang tidak bisa mereka buka; pola itu tidak ditiru.

## Dampak ke kode yang sudah ada

| File | Perubahan |
|------|-----------|
| `database/migrations/*` | Migrasi baru untuk enum `role` (`->change()`), tanpa mengubah migrasi lama |
| `app/Http/Controllers/Admin/UserController.php` | Cabang `else` saat ini memberi `events_access = 'manage'` ke semua role selain `user`, jadi Sub Admin akan otomatis jadi pengelola Events. Ubah agar `sub_admin` diperlakukan seperti `user`, lalu simpan penugasan departemen |
| `app/Http/Requests/Admin/StoreUserRequest.php`, `UpdateUserRequest.php` | `role` `in:admin,sub_admin,user`; aturan `personal_number` berlaku juga untuk `sub_admin`; `department_ids` wajib minimal 1 untuk `sub_admin` |
| `resources/js/Pages/Admin/ManageUsers.tsx` | Filter, badge, dan opsi role Sub Admin; multi-select departemen |
| `resources/js/types/index.d.ts` | Union `role` tambah `'sub_admin'`; tipe `Department`, `VoucherPeriod`, `VoucherQuota`, `VoucherRequest` |
| `app/Http/Middleware/HandleInertiaRequests.php` | Share `auth.user.managed_department_ids` dan `voucherPendingCount` (di-scope untuk Sub Admin; hanya dihitung untuk Admin/Sub Admin) |
| `resources/js/Components/Sidebar.tsx` | `SidebarMenuItem` tambah field opsional `badge` + ikon baru di `iconMap` |
| `resources/js/Pages/User/Rooms.tsx`, `app/Http/Controllers/User/RoomController.php` | Daftar departemen diambil dari master (prop), bukan hardcode |
| `app/Http/Requests/User/StoreBookingRequest.php` | `department` divalidasi `exists:departments,code` (yang aktif) |
| `app/Http/Controllers/Admin/ReportController.php` | `total_users` saat ini hanya menghitung `role = user`; sertakan `sub_admin` |
| `bootstrap/app.php` | Alias middleware `voucher.manage` |
| `routes/web.php` | Grup route voucher |
| `database/seeders/` | `VoucherDemoSeeder` (idempoten): akun Sub Admin contoh + periode bulan berjalan. Departemen awal sudah diisi lewat migrasi |

Yang **tidak** perlu diubah: `EnsureUserIsAdmin` (Sub Admin memang harus tertolak di menu admin lain), `PanelSwitchController`, dan logika panel di `HandleInertiaRequests` (role selain `admin` otomatis ke panel user).

## Fase implementasi

Setiap fase bisa dikerjakan, di-review, dan diuji sendiri.

```
Fase 1 Master Departemen → Fase 2 Role Sub Admin → Fase 3 Periode & Kuota
→ Fase 4 Request User → Fase 5 Validasi & Penyelesaian → Fase 6 Report
```

### Fase 1 — Master Departemen ✅

- [x] Migration `departments` + 5 departemen awal (diisi di migrasi, lihat Desain data)
- [x] Model `Department` (relasi `bookings()` lewat kode, `scopeActive()`, `isInUse()`)
- [x] Admin CRUD departemen di `/admin/departments` (menu Administrasi → Kelola Departemen)
  - Kode otomatis huruf besar; hanya huruf, angka, `-`, `_`; kode & nama unik
  - Departemen yang sudah dipakai booking tidak bisa dihapus dan kodenya tidak bisa diubah; nama dan status aktif tetap bisa diubah
- [x] Form booking ruangan ambil daftar departemen aktif dari master; validasi `exists:departments,code` (aktif)
- [x] Feature test `tests/Feature/DepartmentTest.php` (13 test)

#### File utama

- `database/migrations/2026_12_09_000001_create_departments_table.php`
- `app/Models/Department.php`
- `app/Http/Controllers/Admin/DepartmentController.php`
- `app/Http/Requests/Admin/StoreDepartmentRequest.php`, `UpdateDepartmentRequest.php`
- `resources/js/Pages/Admin/Departments/Index.tsx`
- Diubah: `routes/web.php`, `app/Http/Requests/User/StoreBookingRequest.php`, `app/Http/Controllers/User/RoomController.php`, `resources/js/Pages/User/Rooms.tsx`, `resources/js/Layouts/AdminLayout.tsx`, `resources/js/Components/Sidebar.tsx`, `resources/js/types/index.d.ts`

### Fase 2 — Role Sub Admin ✅

- [x] Migration enum `role` (`admin`, `sub_admin`, `user`) + tabel `department_user`
- [x] Relasi & helper di `User`: `managedDepartments()`, `isAdmin()`, `isSubAdmin()`, `managedDepartmentIds()`, `canManageVouchers()`, `canManageVoucherDepartment()`
- [x] `UserController`: Sub Admin diperlakukan seperti User (Personal Number, `events_access` dipilih, **tidak** otomatis `manage`); sinkron departemen; user dengan riwayat voucher tidak bisa dihapus
- [x] Store/Update request: role `sub_admin`, `department_ids` wajib minimal 1
- [x] `ManageUsers.tsx`: filter & badge Sub Admin, pilihan departemen (checkbox)
- [x] Middleware `voucher.manage` (Admin, atau Sub Admin yang memegang ≥1 departemen)
- [x] Shared props: `auth.user.can_manage_vouchers`, `auth.user.managed_department_ids`, `voucherPendingCount`
- [x] `Admin\ReportController`: `total_users` ikut menghitung Sub Admin
- [x] Departemen yang dipegang Sub Admin / punya kuota juga tidak bisa dihapus (hanya dinonaktifkan)
- [x] Feature test `SubAdminTest` (9 test)

### Fase 3 — Periode & Kuota ✅

- [x] Migration `voucher_periods`, `voucher_quotas`; model `VoucherPeriod` (`current()`, `overlapping()`, `phase()`), `VoucherQuota` (`withUsage()`, `remaining()`)
- [x] Halaman Periode & Kuota `/admin/voucher-periods`: buat periode + isi kuota semua departemen dalam satu form, tombol "Isi semua", ringkasan pemakaian per departemen
- [x] Validasi: periode tidak tumpang tindih, minimal 1 kuota > 0, kuota ≥ terpakai (dicek di dalam transaksi + lock), hapus periode hanya bila belum ada request; kuota 0 tanpa request menghapus barisnya
- [x] Feature test `VoucherPeriodTest` (9 test)

### Fase 4 — Request Voucher (User) ✅

- [x] Migration `voucher_requests`, model `VoucherRequest` (konstanta status & label, scope `manageableBy()`, `inPeriod()`, `inDepartment()`)
- [x] `VoucherRequestService::submit()` (lock baris kuota; cek periode aktif, departemen aktif, aturan 1x, sisa kuota) dan `cancelByOwner()`
- [x] Halaman Voucher Saya `/vouchers`: periode aktif + sisa kuota per departemen, modal request, daftar request dengan detail
- [x] Feature test `VoucherRequestSubmitTest` (10 test)

### Fase 5 — Validasi & Penyelesaian ✅

- [x] `VoucherRequestPolicy` (`view`, `manage`, `cancelOwn`, `complete`, `viewPhoto`)
- [x] `approve()`, `cancelByManager()` (alasan wajib), `complete()` + foto ke disk private `local` (`storage/app/private/voucher-photos/Y/m`), file dihapus lagi bila penyimpanan gagal
- [x] Route foto `/vouchers/{id}/photo` dengan otorisasi
- [x] Halaman Request Voucher `/admin/voucher-requests`: tab status + jumlah, filter periode/departemen/pencarian, Validasi / Cancel / Isi Form Penyelesaian (bypass)
- [x] Badge Pending di sidebar (Admin & Sub Admin)
- [x] `ManagerLayout`: halaman kelola voucher memakai AdminLayout untuk Admin dan UserLayout untuk Sub Admin
- [x] Feature test `VoucherWorkflowTest` (11 test)

### Fase 6 — Report ✅

- [x] Halaman Laporan Voucher `/admin/voucher-report`: KPI (kuota, terpakai, sisa, done), tabel per departemen dengan bar pemakaian bersegmen (Done / On Progress / Pending / sisa), rincian request + link foto
- [x] Filter periode (default: periode aktif, atau periode terbaru), departemen, status rincian
- [x] Export CSV (rincian request sesuai filter; BOM UTF-8 seperti laporan booking)
- [x] Feature test `VoucherReportTest` (5 test)

#### File utama Fase 2–6

- Migrasi: `2026_12_09_000002_add_sub_admin_role_and_department_user_table.php`, `2026_12_09_000003_create_voucher_periods_and_quotas_tables.php`, `2026_12_09_000004_create_voucher_requests_table.php`
- Model: `VoucherPeriod`, `VoucherQuota`, `VoucherRequest` (+ perubahan `User`, `Department`)
- `app/Services/VoucherRequestService.php`, `app/Exceptions/VoucherException.php`, `app/Policies/VoucherRequestPolicy.php`, `app/Http/Middleware/EnsureVoucherManage.php`, `app/Http/Concerns/FormatsVoucherRequests.php`
- Controller: `User\VoucherController`, `Admin\VoucherRequestController`, `Admin\VoucherPeriodController`, `Admin\VoucherReportController`
- Request: `User\SubmitVoucherRequest`, `User\CompleteVoucherRequest`, `Admin\VoucherPeriodRequest`
- Halaman: `User/Vouchers/Index.tsx`, `Admin/Vouchers/{Requests,Periods,Report}.tsx`; komponen `Components/Voucher/*`, `Layouts/ManagerLayout.tsx`, `utils/voucher.ts`
- Seeder: `VoucherDemoSeeder`
- Test: `tests/Feature/{SubAdmin,VoucherPeriod,VoucherRequestSubmit,VoucherWorkflow,VoucherReport}Test.php`, helper `tests/Feature/Concerns/CreatesVoucherData.php`

## Testing

- Feature test per fase seperti pada checklist di atas.
- Test suite tidak bisa berjalan di SQLite (`phpunit.xml`) karena migrasi `2026_01_22_070001_make_email_nullable_in_users_table.php` memakai SQL khusus MySQL. Test dijalankan di database MySQL terpisah `booking_room_testing`. **Jangan** arahkan ke database dev `booking_room`, karena `RefreshDatabase` akan mengosongkannya. `<env>` di `phpunit.xml` tidak memakai `force`, jadi variabel environment dari shell yang dipakai:

  ```bash
  DB_CONNECTION=mysql DB_DATABASE=booking_room_testing \
  DB_USERNAME=booking_room DB_PASSWORD="$(grep '^DB_PASSWORD=' .env | cut -d= -f2-)" \
  php artisan test
  ```

- Sembilan test lama yang dulu gagal (8 `EventEnrollmentTest`, 1 `ExampleTest`) sudah dibetulkan 22 Desember 2026. Penyebabnya di sisi test: user dari factory belum memuat default `events_access`, dan `ExampleTest` masih mengharapkan `/` membalas 200 padahal sekarang redirect ke `/login`.
- UAT manual: tambahkan skenario voucher ke `docs/testing/uat-checklist.md` setelah Fase 6.

## Di luar cakupan

- Kode voucher unik per lembar voucher.
- Notifikasi email.
- Total nominal (Rupiah) sebagai ringkasan di report. Nominal tetap tampil per request di detail dan CSV.
- Admin/Sub Admin membuat request atas nama user (yang dibypass hanya form penyelesaian).
- Pengecekan ulang form penyelesaian oleh admin (lihat Asumsi 1).
