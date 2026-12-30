# Panduan Modul Voucher

Modul untuk membagikan voucher (misalnya voucher taksi) ke departemen, menerima request dari user, memvalidasinya, dan mencatat penyelesaiannya. Ada dua jenis voucher:

- **Fisik**: voucher kertas. Jatahnya berupa jumlah lembar, sesuai banyaknya nomor seri yang disediakan Admin. Satu request boleh berisi beberapa lembar.
- **Elektrik**: jatahnya berupa **budget** (Rupiah) per departemen. User mengisi **nominal sendiri**, selama masih cukup dengan sisa budget.

Nomor seri **Fisik** disediakan Admin per lembar di *Periode & Kuota*, lalu ditentukan otomatis (urut nomor yang tersedia) saat user mengajukan request. Voucher **Elektrik** mendapat **Nomor Request** yang dibuat otomatis saat request diajukan, contoh `EV-202612-000042`.

Rencana teknis dan keputusan desain ada di [../plans/voucher-feature-plan.md](../plans/voucher-feature-plan.md) dan [../plans/voucher-feedback-elektrik-plan.md](../plans/voucher-feedback-elektrik-plan.md).

## Alur singkat

```
Admin      : buat Periode → isi nomor seri Fisik & budget Elektrik tiap departemen
User       : pilih Jenis → Departemen → (Fisik: Jumlah lembar, nomor seri otomatis / Elektrik: Nominal)
             → Tanggal & lokasi ............................................ Pending
Admin / Sub Admin (departemen terkait): Validasi ..................... On Progress
             (Fisik: serahkan lembar dengan nomor yang tertulis di request)
User (atau Admin / Sub Admin bila user sibuk): Form penyelesaian ...... Done
             (Fisik: satu isian per lembar; Elektrik: nominal otomatis = yang diajukan)
Cancel     : User saat Pending; Admin / Sub Admin saat Pending atau On Progress (wajib alasan)
             (Fisik beberapa lembar: bisa dibatalkan sebagian)
```

Aturan penting:

- Jatah langsung **dipesan saat request diajukan**: Fisik sebanyak lembar yang diminta (dengan nomor serinya), Elektrik sebesar nominal yang diisi. Request yang di-Cancel mengembalikan semua nomor Fisik atau budgetnya.
- Request Fisik beberapa lembar bisa **dibatalkan sebagian**. Nomor dan kuota lembar yang dibatalkan kembali ke departemen; lembar lainnya tetap berjalan dengan status yang sama. Bila semua lembar dibatalkan, request menjadi Cancel. Di laporan, jumlah **Cancel** hanya menghitung request yang dibatalkan seluruhnya; lembar yang dibatalkan sebagian terlihat di rincian dan Export Excel.
- Selama user masih punya request **Pending / On Progress** untuk satu jenis di satu departemen, user belum bisa mengajukan jenis itu lagi ke departemen itu. Setelah request tersebut **Done** (atau di-Cancel), user boleh mengajukan lagi. Fisik dan Elektrik dihitung terpisah.
- Tiap **lembar Fisik adalah satu perjalanan**, dengan tanggal, rute, dan data penyelesaian (nominal, nomor lambung, driver, foto) sendiri. Satu request maksimal **20 lembar**. Request menjadi Done setelah semua lembar diisi sekaligus.
- Periode hanya punya **tanggal mulai**. Periode berlaku sampai sehari sebelum periode berikutnya dimulai; periode terbaru berjalan terus sampai Admin membuat periode baru.
- Request hanya bisa diajukan selama ada **periode aktif**. Sisa jatah hangus saat periode berganti.
- Satu nomor seri tidak boleh dipakai dua request yang belum di-Cancel, dan tidak boleh terdaftar dua kali dalam satu periode.
- Foto penyelesaian disimpan **private**. Hanya pemohon, Admin, dan Sub Admin departemen terkait yang bisa membukanya.

## Peran

| Peran | Bisa apa |
|-------|----------|
| **User** | Menu *Voucher → Voucher Saya*: request voucher, batalkan selama Pending, isi form penyelesaian saat On Progress |
| **Sub Admin** | Semua fitur User, ditambah *Kelola Request Voucher* dan *Laporan Voucher* untuk **departemen yang dipegang** saja: validasi, cancel, isi form penyelesaian atas nama user |
| **Admin** | Semua departemen, ditambah *Periode & Kuota*, *Kelola Departemen*, penugasan Sub Admin di *Kelola User*, dan *Atur Kartu* di laporan |

## Admin

### Menyiapkan departemen

*Administrasi → Kelola Departemen.* Daftar ini juga dipakai dropdown departemen di form booking ruangan.

- Kode otomatis huruf besar (contoh `SED`).
- Departemen yang sudah dipakai (booking, kuota, atau Sub Admin) tidak bisa dihapus. **Nonaktifkan** lewat Edit agar tidak muncul lagi di pilihan.
- Kode departemen yang sudah dipakai di booking tidak bisa diganti, karena booking lama menyimpan kodenya.

### Membuat Sub Admin

*Administrasi → Kelola User → Tambah User* (atau Edit user yang ada).

1. Pilih Role **Sub Admin**.
2. Isi Personal Number (Sub Admin login seperti user biasa).
3. Centang minimal 1 departemen yang dipegang.

Mengubah role Sub Admin menjadi User otomatis melepas semua departemennya.

### Membuat periode & kuota ("generate voucher")

*Voucher → Periode & Kuota → Buat Periode.*

1. Isi nama (contoh `Januari 2027`) dan **tanggal mulai**. Tidak ada tanggal selesai: periode berakhir otomatis saat periode berikutnya dimulai. Tanggal mulai tidak boleh sama dengan periode lain.
2. Klik tiap departemen, lalu isi jatahnya:
   - **Nomor seri voucher Fisik**: tabel, satu baris untuk satu lembar. Untuk nomor berurutan, pakai **Tambah banyak sekaligus** di atas tabel: isi **Nomor awal** (contoh `SED-001`) dan **Jumlah lembar**, lalu klik **Tambahkan**. Jumlah lembarnya tidak dibatasi. Untuk mengisi satu per satu, klik **Tambah baris** di bawah tabel (atau tempel beberapa nomor dari Excel ke satu baris). Kolom Status menunjukkan nomor yang *Tersedia*, *Dipakai* (terkunci), atau *Dobel*. Kuota Fisik = banyaknya nomor.
   - **Budget Elektrik (Rp)**: cukup nominalnya, contoh `5000000`. Tidak perlu nomor seri.

   Kosongkan jenis yang tidak didapat departemen.
3. Simpan.

Lewat **Edit Nomor Seri & Budget**, nomor bisa ditambah, dihapus, atau dipindah ke departemen lain dan budget bisa diubah kapan saja, dengan batasan:

- Nomor yang sudah dipakai request (termasuk yang masih Pending) tidak bisa dihapus atau dipindah.
- Budget Elektrik tidak boleh kurang dari yang sudah terpakai.
- Nomor yang tidak terpakai di periode lama boleh didaftarkan lagi di periode baru.

Periode yang sudah punya request tidak bisa dihapus.

**Periode dari sebelum fitur ini** (kuotanya diketik manual) ditandai *"Belum ada nomor seri untuk …"*. Kuota lamanya tetap sampai Admin mengisi nomor; sesudah itu jatah mengikuti banyaknya nomor. Selama nomornya belum diisi, voucher Fisik departemen itu belum bisa diajukan. Voucher Elektrik tidak terpengaruh.

## Admin & Sub Admin

### Memproses request

*Voucher → Request Voucher* (Admin) atau *Voucher → Kelola Request Voucher* (Sub Admin). Angka oranye di menu adalah jumlah request **Pending**.

- **Validasi**: Pending → On Progress. Nomornya sudah ada sejak request diajukan; untuk Fisik, serahkan semua lembar dengan nomor yang tertulis (dipisah koma bila lebih dari satu). Hanya request Fisik lama yang belum punya nomor yang nomornya dipilih di sini.
- **Cancel**: wajib isi alasan. Untuk Fisik beberapa lembar, centang lembar yang dibatalkan. Jatahnya kembali ke departemen, dan nomor seri yang dibatalkan bisa dipakai lagi.
- **Isi Form Penyelesaian**: dipakai bila user sibuk. Tercatat siapa yang mengisinya ("diisi oleh …").

Filter tersedia per status, periode (default: periode aktif), departemen, jenis, serta pencarian nama, Personal Number, **nomor seri**, atau **Nomor Request**.

### Laporan

*Laporan → Laporan Voucher.*

- **Filter** dalam satu baris: periode (atau **Semua periode**), rentang **tanggal voucher** (dari–sampai), departemen, jenis, dan status rincian.
- **Kartu ringkasan** dalam 4 tab:
  - Total: kuota Fisik, budget Elektrik, total nominal.
  - Jumlah: jumlah request, Fisik terpakai, Elektrik terpakai, Pending, On Progress, Done, Cancel.
  - Sisa: sisa kuota Fisik, sisa budget Elektrik.
  - Analisa: % pemakaian Fisik, % pemakaian Elektrik, tingkat penyelesaian, rata-rata nominal, departemen dengan request terbanyak.

  Admin memilih kartu mana yang tampil lewat tombol **Atur Kartu**. Pilihan ini berlaku untuk semua yang membuka laporan.
- **Grafik tren**: garis jumlah request atau total nominal per tanggal voucher, dipisah Fisik dan Elektrik. Bila datanya lebih dari 62 hari, dikelompokkan per bulan. Arahkan kursor (atau fokus lalu panah kiri/kanan) untuk membaca angkanya, atau buka **Lihat sebagai tabel**.
- **Grafik per departemen**: batang horizontal, bisa diganti antara total nominal, jumlah request, Fisik terpakai, dan Elektrik terpakai. Arahkan kursor (atau Tab) ke batang untuk melihat rinciannya.
- **Ringkasan per departemen**: nomor urut, Fisik (pemakaian, kuota, terpakai, sisa), Elektrik (budget, terpakai, sisa), jumlah request, total nominal, dan baris **Total**.
- **Rincian request**: nomor urut, jenis (Fisik dengan jumlah lembar, Elektrik dengan nominalnya), nomor seri / Nomor Request, tanggal, rute, status, nominal, nomor lambung, driver, foto. Request beberapa lembar tampil satu baris per lembar. Jumlah request per halaman bisa dipilih (10 / 20 / 50 / 100).
- **Export Excel** (.xlsx) mengikuti filter yang aktif. Isinya sheet *Ringkasan* dan *Rincian*, termasuk link foto yang bisa diklik (membukanya tetap perlu login). Sub Admin hanya mendapat data departemennya. Sheet *Rincian* berisi satu baris per lembar Fisik; lembar dari request yang sama punya **ID** yang sama.
- **Export Rincian** (tombol di bagian *Rincian request*) mengunduh .xlsx berisi sheet *Rincian* saja, sesuai filter yang aktif. Semua request ikut terunduh, bukan hanya halaman yang sedang tampil.

"Terpakai" = Pending + On Progress + Done (jatah yang sudah dipesan). Angka Fisik dihitung per **lembar**, jumlah request per **request**: satu request 3 lembar = Fisik terpakai 3, jumlah request 1. Filter tanggal dan grafik tren memakai tanggal **perjalanan pertama** di tiap request. Dengan filter tanggal, angka terpakai, jumlah request, dan nominal mengikuti rentang tanggal; kuota, budget, dan sisa tetap dihitung dari seluruh periode.

## User

*Voucher → Voucher Saya.*

1. Lihat periode aktif serta sisa kuota Fisik dan sisa budget Elektrik tiap departemen.
2. **Request Voucher**:
   1. Pilih **jenis**: Fisik atau Elektrik.
   2. Pilih **departemen**. Departemen yang jatahnya habis, atau yang masih punya request Anda (Pending / On Progress) untuk jenis itu, tidak bisa dipilih.
   3. Fisik: isi **Jumlah lembar** (maksimal sisa kuota departemen, dan 20 lembar per request). **Nomor seri** langsung tampil sesuai urutan nomor yang tersedia dan tidak bisa dipilih atau diganti. Elektrik: isi **Nominal (Rp)**, maksimal sisa budget departemen.
   4. Isi **Tanggal**, Location From, dan Location To. Fisik lebih dari satu lembar: tiap lembar punya isian sendiri. Lembar ke-2 otomatis terisi rute pulang (kebalikan lembar pertama) di tanggal yang sama, dan masih bisa diubah.
3. Tunggu validasi. Selama masih Pending, request bisa dibatalkan; Fisik beberapa lembar bisa dibatalkan sebagian saja. Nomor seri (Fisik) atau Nomor Request (Elektrik) tampil di daftar sejak request diajukan.
4. Setelah perjalanan (status On Progress), klik **Isi Form Penyelesaian**: nominal (Fisik saja; Elektrik otomatis sama dengan nominal yang diajukan), nomor lambung, nama driver, dan 1 foto (JPG/PNG/WEBP, maks 2 MB). Fisik lebih dari satu lembar: isi semuanya untuk **tiap lembar**; total nominal dijumlahkan otomatis. Status menjadi Done.

## Data contoh (development)

`php artisan db:seed --class=VoucherDemoSeeder` (aman dijalankan ulang; juga dipanggil oleh `db:seed`):

- Sub Admin `subadmin@kantor.com` / `password` (Personal Number `10000001`), memegang SED dan FPD.
- Periode mulai awal bulan berjalan dengan 10 nomor Fisik (`SED-001` …) dan budget Elektrik Rp 3.000.000 untuk tiap departemen aktif (hanya bila belum ada periode aktif).
