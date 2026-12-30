# Feedback Klien: Voucher Elektrik & Laporan

Lanjutan dari [voucher-feature-plan.md](voucher-feature-plan.md). Dokumen ini mencatat feedback klien, keputusan hasil wawancara, dan perubahan yang dibuat.

Status: **selesai diimplementasi 16 Desember 2026**, belum di-deploy. Aturan nomor seri dan jatah di bawah **diganti 19 Desember 2026**, lalu **diganti lagi 21 Desember 2026**, lihat [Perubahan: nomor seri dipilih user](#perubahan-21-desember-2026-nomor-seri-fisik-dipilih-user-elektrik-otomatis). Panduan pemakaian: [../guides/voucher.md](../guides/voucher.md).

## Feedback klien

1. Flag jenis voucher baru: **Voucher Elektrik**, di samping **Voucher Fisik** (yang sudah berjalan).
   - Admin memplot nominal (budget) ke departemen, contoh Rp 5.000.000.
   - Admin membuat config pecahan, contoh 100.000 / 200.000 / 300.000.
   - User memilih jenis voucher. Bila Elektrik, user memilih pecahan, lalu alurnya sama seperti sebelumnya.
2. Periode & Kuota: tanggal selesai dihilangkan (cukup satu tanggal). Fisik wajib punya nomor seri manual; Elektrik nomor serinya digenerate.
3. Voucher Saya: cukup satu tanggal.
4. Kelola Request: nomor seri tampil dan bisa dicari.
5. Laporan Voucher: total per departemen, total nominal, grafik bar, tiap kolom punya kartu sendiri, export seluruh data termasuk link foto, nomor urut & pagination, filter rentang.
6. Kartu ringkasan (Analisa, Jumlah, Sisa, Total) di bagian atas laporan, dengan config kartu mana yang tampil.

## Keputusan (hasil wawancara)

| Topik | Keputusan |
|-------|-----------|
| Cakupan pecahan | **Global**: satu daftar untuk semua periode & departemen, dikelola Admin di menu Voucher → Pecahan Elektrik |
| Potong budget | Budget departemen dipotong sebesar pecahan saat submit (kembali bila Cancel). Nominal di form penyelesaian **otomatis = pecahan** |
| Aturan 1x | Tingkatnya **jenis → departemen**: tiap user maksimal 1 request per jenis per departemen per periode (boleh 1 Fisik + 1 Elektrik di departemen yang sama). Di form, user memilih jenis dulu, lalu departemen |
| Nomor seri | Diisi **saat validasi**. Fisik: Admin/Sub Admin mengetik nomor seri lembar voucher (wajib, unik). Elektrik: digenerate sistem |
| Periode tanpa tanggal selesai | Periode berlaku sejak tanggal mulai **sampai sehari sebelum periode berikutnya dimulai**. Periode terbaru berjalan terus sampai Admin membuat periode baru |
| Filter rentang laporan | Memakai **tanggal voucher** (satu tanggal di form request) |
| Export | **Excel .xlsx**, mengikuti filter yang aktif |
| Letak kartu ringkasan | **Bagian atas Laporan Voucher** |

## Keputusan teknis tambahan

Hal-hal di bawah tidak ditanyakan ke klien. Kalau ternyata kurang pas, bisa diubah.

- **Format nomor seri Elektrik**: `EV-<tahun><bulan validasi>-<ID request 6 digit>`, contoh `EV-202612-000042`. Pasti unik karena memakai ID request.
- **Nomor seri Fisik** disimpan dalam huruf besar tanpa spasi di ujung. Unik di antara request yang belum di-Cancel, jadi nomor dari request yang dibatalkan boleh dipakai lagi (lembar vouchernya kembali ke Admin).
- **Pecahan disimpan sebagai angka** di tiap request (snapshot), bukan relasi. Mengubah atau menghapus pecahan tidak mengubah riwayat.
- **Pecahan bawaan** Rp 100.000 / 200.000 / 300.000 diisi lewat migrasi (sama seperti departemen bawaan), supaya server yang hanya menjalankan `migrate --force` langsung punya pilihan.
- **Satu tanggal**: kolom `date_from` diganti namanya menjadi `usage_date` dan `date_to` dihapus. Data lama memakai Date From sebagai tanggalnya.
- **Tanggal mulai periode unik**. Aturan "periode tidak boleh tumpang tindih" otomatis terpenuhi.
- **Angka laporan dengan filter tanggal**: jumlah request, status, terpakai, dan nominal mengikuti rentang tanggal. Kuota, budget, sisa, dan persentase pemakaian tetap dihitung dari seluruh periode, karena jatah tidak punya tanggal. Dengan begitu "Sisa" tetap sisa yang sebenarnya.
- **Filter Jenis** di laporan: angka jenis lain menjadi 0 dan kartu/kolomnya disembunyikan.
- **Kartu ringkasan** (17 kartu dalam 4 grup Total / Jumlah / Sisa / Analisa). Bawaan: semua tampil. Pilihan Admin disimpan di tabel `settings` dan berlaku untuk semua Admin & Sub Admin.
- **Link foto di Excel** mengarah ke route foto aplikasi. Membukanya tetap perlu login dengan akses ke request tersebut, karena foto disimpan private.
- **Grafik bar**: batang horizontal per departemen, terurut dari terbesar, satu warna. Ada pilihan angka: total nominal, jumlah request, fisik terpakai, elektrik terpakai. Tabel ringkasan di bawahnya berfungsi sebagai tampilan tabel dari grafik.

## Desain data

Semua lewat migrasi baru (`2026_12_16_*`). Migrasi lama tidak diubah karena sudah dijalankan di situs development.

| Migrasi | Isi |
|---------|-----|
| `000001_create_voucher_denominations_table` | `voucher_denominations` (`amount` unik, `is_active`) + 3 pecahan bawaan |
| `000002_make_voucher_periods_open_ended` | Hapus `voucher_periods.end_date`, `start_date` jadi unik |
| `000003_add_electric_budget_to_voucher_quotas_table` | `voucher_quotas.electric_budget` (Rupiah, default 0). `quota` tetap = lembar Fisik |
| `000004_add_type_serial_and_single_date_to_voucher_requests_table` | `voucher_requests.type` (`physical`/`electric`, default `physical`), `denomination`, `serial_number`; `date_from` → `usage_date`, hapus `date_to` |
| `000005_create_settings_table` | `settings` (key → JSON), dipakai pilihan kartu laporan |

Semua migrasi punya `down()`. Saat rollback, `end_date` diisi ulang dari tanggal mulai periode berikutnya dan `date_to` = `date_from`.

**Terpakai** tetap dihitung, tidak disimpan:

- Fisik = jumlah request Fisik yang belum di-Cancel.
- Elektrik = jumlah pecahan request Elektrik yang belum di-Cancel.

## File utama

- Model: `VoucherDenomination`, `Setting` (baru); `VoucherPeriod`, `VoucherQuota`, `VoucherRequest` (diubah)
- Service: `VoucherRequestService` (submit per jenis, nomor seri saat validasi, nominal otomatis), `VoucherReportService` (baru, angka laporan)
- Export: `app/Exports/VoucherReportExport.php` (PhpSpreadsheet, sheet Ringkasan + Rincian)
- Config kartu: `app/Support/VoucherReportCards.php`
- Controller: `Admin\VoucherDenominationController` (baru), `Admin\VoucherPeriodController`, `Admin\VoucherRequestController`, `Admin\VoucherReportController`, `User\VoucherController`
- Request: `Admin\VoucherDenominationRequest` (baru), `Admin\VoucherPeriodRequest`, `User\SubmitVoucherRequest`, `User\CompleteVoucherRequest`
- Halaman: `Admin/Vouchers/Denominations.tsx` (baru), `Periods.tsx`, `Requests.tsx`, `Report.tsx`, `User/Vouchers/Index.tsx`
- Komponen: `Voucher/VoucherTypeBadge.tsx`, `Voucher/DepartmentBarChart.tsx` (baru); `CompleteVoucherModal`, `VoucherRequestDetails`
- Route baru: `admin.voucher-denominations.*`, `PUT /admin/voucher-report/cards` (Admin saja)
- Library baru: `phpoffice/phpspreadsheet` ^5.0 (butuh ext gd, zip, xmlwriter; sudah ada di lokal dan server)

## Testing

- Tes lama disesuaikan dengan skema baru, ditambah `tests/Feature/VoucherElectricTest.php` (15 tes) dan 5 tes baru di `VoucherReportTest`.
- Hasil: **77 tes voucher lulus**. Di seluruh suite, 9 tes gagal, sama dengan sebelum perubahan (8 `EventEnrollmentTest`, 1 `ExampleTest`; lihat dokumen rencana sebelumnya).
- Cara menjalankan sama seperti di [voucher-feature-plan.md](voucher-feature-plan.md#testing).

## Deploy

1. `composer install` (ada library baru).
2. `php artisan migrate --force` (7 migrasi baru). Sebaiknya backup database dulu, karena kolom `end_date` dan `date_to` dihapus.
3. Build aset (`npm run build`).
4. Setelah deploy, Admin memeriksa daftar pecahan, lalu mengisi nomor seri Fisik dan budget Elektrik di **Edit Nomor Seri & Budget** periode yang aktif. Sebelum nomornya diisi, voucher Fisik belum bisa diajukan.

## Perubahan 19 Desember 2026: nomor seri disediakan Admin

Feedback klien: nomor seri dibuat di Periode & Kuota per departemen, bukan diketik atau digenerate saat request diproses.

Keputusan (hasil wawancara):

- Admin mengisi **daftar nomor** per departemen; tiap request memakai satu nomor berbeda. Nomor dari request yang di-Cancel bisa dipakai lagi.
- Berlaku untuk **Fisik dan Elektrik**. Nomor otomatis `EV-…` dan pengetikan nomor saat validasi tidak dipakai lagi.
- Nomor Elektrik **terikat pecahan**. User hanya bisa memilih pecahan yang nomornya masih tersedia.

Keputusan teknis (tidak ditanyakan ke klien):

- **Jatah dihitung dari stok**: kuota Fisik = banyaknya nomor, budget Elektrik = jumlah nominal nomor. Kolom `quota` dan `electric_budget` tetap ada dan diisi `VoucherStockService`.
- **Nomor ditentukan saat validasi**, dipilih dari yang tersedia (bawaan: yang pertama didaftarkan), supaya Fisik bisa disesuaikan dengan lembar yang diserahkan. Submit hanya memesan satu nomor dari stok.
- **Unik per periode**. Nomor yang tidak terpakai di periode lama boleh didaftarkan lagi, asalkan tidak sedang dipakai request mana pun.
- **Data lama**: migrasi `2026_12_19_000001_create_voucher_serials_table` memasukkan nomor yang sudah dipakai ke stok. Kuota dan budget lama tidak diubah sampai daftar nomornya diubah.
- **Perbaikan lock submit**: periode aktif sekarang dibaca sebelum transaksi. Sebelumnya pembacaan itu membuat snapshot MySQL (REPEATABLE READ) sebelum lock didapat, sehingga hitungan sisa bisa memakai data lama saat dua user submit bersamaan.

File: `VoucherSerial` (model), `VoucherStockService`, `VoucherPeriodRequest`, `VoucherPeriodController`, `VoucherRequestService`, `Components/Voucher/SerialNumbersInput.tsx`, `Periods.tsx`, `Requests.tsx`, `User/Vouchers/Index.tsx`.

## Perubahan 21 Desember 2026: nomor seri Fisik dipilih user, Elektrik otomatis

Feedback klien (menggantikan bagian yang bertentangan di atas):

- Nomor seri di Periode & Kuota **hanya untuk Fisik**, satu nomor per lembar voucher.
- Saat request Fisik, user memilih departemen lalu **memilih nomor seri** dari dropdown.
- Elektrik tidak punya stok nomor. Admin cukup mengisi **budget** (Rupiah), user memilih pecahan, dan nomor serinya **digenerate saat request diajukan**.

Keputusan teknis (tidak ditanyakan ke klien):

- **Nomor Fisik terkunci sejak Pending**. Bila dua user memilih nomor yang sama, yang kedua mendapat pesan di field dan memilih lagi. Nomor dari request yang di-Cancel bisa dipilih lagi.
- **Validasi tidak mengubah nomor**. Admin / Sub Admin hanya melihat nomor yang dipilih user. Bila lembarnya bermasalah, request di-Cancel lalu diajukan ulang.
- **Format nomor Elektrik**: `EV-<tahun><bulan pengajuan>-<ID request 6 digit>`.
- **Pecahan bisa dipilih** selama tidak melebihi sisa budget departemen. Budget tidak bisa diturunkan di bawah yang sudah terpakai.
- **Data lama**: request Pending yang belum punya nomor tetap bisa divalidasi (Fisik: nomor dipilih Admin saat validasi, Elektrik: digenerate). Kuota Fisik lama tanpa nomor seri belum bisa diajukan sampai Admin mengisi nomornya.
- **Migrasi** `2026_12_21_000001_limit_voucher_serials_to_physical`: menghapus stok nomor Elektrik serta kolom `type` dan `denomination` dari `voucher_serials`. Nomor Elektrik yang sudah dipakai tetap ada di request-nya; budget tidak berubah.

## Perubahan 22 Desember 2026: beberapa lembar per request, nominal Elektrik bebas

Feedback klien (menggantikan bagian yang bertentangan di atas):

1. Request Fisik boleh **lebih dari satu lembar**: user mengisi **Jumlah lembar**, lalu muncul satu dropdown nomor seri per lembar.
2. Di Kelola Request, nomor seri ditampilkan **dipisah koma** (`SED-001, SED-002`).
3. Setelah request **Done**, user boleh mengajukan lagi ke jenis & departemen yang sama.
4. Periode & Kuota: **tidak ada batas jumlah** nomor seri (sebelumnya 1–1000 per departemen dan per klik "Tambah banyak sekaligus").
5. Nomor Elektrik disebut **Nomor Request**.
6. Nominal Elektrik **diisi bebas** oleh user, bukan pecahan. Menu *Pecahan Elektrik* dihapus.

Keputusan teknis (tidak ditanyakan ke klien):

- **Aturan request ulang**: yang menahan hanya request **Pending / On Progress** dengan jenis & departemen yang sama. Request Done atau Cancel tidak menahan. Fisik dan Elektrik tetap dihitung terpisah.
- **Batas lembar per request** = sisa kuota departemen (dan nomor yang tersedia). Tidak ada batas lain.
- **Dropdown nomor**: lembar baru otomatis terisi nomor tersedia berikutnya; nomor yang sudah dipilih di lembar lain tidak ditawarkan. Bila nomor baru saja dipakai user lain, seluruh request ditolak dengan pesan di field dan lembar itu dikosongkan untuk dipilih ulang.
- **Hitungan**: kuota, terpakai, dan sisa Fisik dihitung per **lembar** (`voucher_requests.quantity`); "jumlah request" tetap per request. Grafik tren tetap per request.
- **Nominal Elektrik**: bilangan bulat Rupiah, minimal 1, maksimal sisa budget. Nominal di form penyelesaian otomatis sama.
- **Skema**: tabel baru `voucher_request_serials` (nomor seri tiap lembar, disimpan sebagai teks supaya riwayat request Cancel tetap utuh); kolom `voucher_requests.quantity`; `denomination` diganti nama menjadi `amount`; `voucher_requests.serial_number` sekarang hanya untuk Nomor Request Elektrik. Tabel `voucher_denominations` dihapus.
- **Data lama**: migrasi `2026_12_22_000001_allow_multiple_serials_per_voucher_request` memindahkan nomor seri request Fisik lama ke tabel baru (1 lembar per request). `down()` mengembalikan nomor pertama saja. Migrasi `2026_12_22_000002_drop_voucher_denominations_table` menghapus tabel pecahan; `down()` membuatnya lagi dengan pecahan bawaan.
- **Export Excel** (sheet Rincian): kolom *Pecahan* diganti *Jumlah Lembar* dan *Nominal Elektrik*, kolom nomor menjadi *Nomor Seri / Nomor Request*.

File: `VoucherRequestSerial` (model baru), `VoucherRequest`, `VoucherQuota`, `VoucherSerial`, `VoucherRequestService`, `VoucherStockService`, `VoucherReportService`, `VoucherReportExport`, `SubmitVoucherRequest`, `VoucherPeriodRequest`, controller voucher User & Admin, `User/Vouchers/Index.tsx`, `Admin/Vouchers/Requests.tsx`, `Report.tsx`, `VoucherRequestDetails.tsx`, `CompleteVoucherModal.tsx`, `SerialNumbersInput.tsx`. Dihapus: `VoucherDenomination`, `VoucherDenominationController`, `VoucherDenominationRequest`, `Admin/Vouchers/Denominations.tsx`.

## Perubahan 27 Desember 2026: nomor seri Fisik tidak dipilih user

Menggantikan dropdown nomor seri di atas: user cukup mengisi **Jumlah lembar**, lalu nomor seri langsung **ditampilkan** (nomor tersedia yang pertama, urut pendaftaran Admin) dan tidak bisa diganti. Bila nomornya keburu dipakai user lain, request ditolak dengan pesan di field dan form menampilkan nomor berikutnya untuk diajukan lagi.

## Perubahan 30 Desember 2026: rute dan penyelesaian per lembar

Feedback klien: request 2 lembar (pergi-pulang) hanya bisa diisi untuk satu perjalanan, dan form penyelesaian hanya menerima 1 foto.

Keputusan (hasil wawancara):

- **Pengajuan**: tanggal, Location From, dan Location To diisi **per lembar**. Lembar ke-2 otomatis terisi rute kebalikannya dan bisa diubah.
- **Penyelesaian**: nominal, nomor lambung, driver, dan 1 foto diisi **per lembar**. Total nominal dijumlahkan otomatis. Elektrik tetap satu isian.

Keputusan teknis (tidak ditanyakan ke klien):

- **Maksimal 20 lembar per request** (`VoucherRequest::MAX_SHEETS`), karena PHP bawaan hanya menerima 20 file per pengiriman form.
- **Semua lembar diisi sekaligus**. Request tidak bisa Done bila ada lembar yang belum diisi.
- **Skema**: kolom perjalanan dan penyelesaian ditambahkan ke `voucher_request_serials` (migrasi `2026_12_30_000001`). `voucher_requests` menyimpan perjalanan pertama (dipakai filter tanggal dan grafik tren) dan total nominal.
- **Data lama** tidak diubah. Kolom lembar yang kosong dibaca dari request-nya (`VoucherRequest::sheets()`); nominal request lama beberapa lembar tetap tampil sebagai total.
- **Export Excel**: sheet Rincian satu baris per lembar, *Jumlah Lembar* = 1 per baris.

Belum diputuskan: user masih bisa punya beberapa request aktif sekaligus selama departemen atau jenisnya berbeda. Klien mencatat ini sebagai bug; aturan barunya menunggu konfirmasi.
