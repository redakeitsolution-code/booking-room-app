# Tutorial Fitur Voucher (Admin, Sub Admin, User)

Tutorial langkah demi langkah untuk mencoba fitur Voucher di situs development: **https://development.rfggroup.web.id**. Tidak perlu memahami kode. Ikuti alurnya berurutan, lalu centang checklist di bagian akhir.

Ringkasan aturan dan peran ada di [voucher.md](voucher.md); rencana teknis ada di [../plans/voucher-feature-plan.md](../plans/voucher-feature-plan.md).

---

## Gambaran singkat

Voucher (misalnya voucher taksi) dibagikan ke departemen per **periode**. Ada dua jenis:

- **Fisik**: voucher kertas, jatahnya berupa jumlah lembar. Satu request boleh beberapa lembar.
- **Elektrik**: jatahnya berupa budget Rupiah. User mengisi nominal sendiri, yang memotong budget itu.

Nomor seri Fisik disediakan Admin per lembar saat membuat periode, lalu ditentukan otomatis (urut nomor yang tersedia) saat user request. Voucher Elektrik mendapat **Nomor Request** yang dibuat otomatis saat request diajukan.

User memilih jenis lalu departemen, Admin atau Sub Admin departemen itu memvalidasi, lalu setelah perjalanan user mengisi form penyelesaian.

Status request:

```
Pending  →  On Progress  →  Done
   │             │
   └──── Cancel ─┘
```

- **Pending**: baru diajukan, menunggu validasi. Jatah departemen langsung terpotong (Fisik sebanyak lembar yang diminta, Elektrik sebesar nominal yang diisi).
- **On Progress**: sudah divalidasi, menunggu form penyelesaian.
- **Done**: form penyelesaian (nominal, nomor lambung, driver, foto) sudah diisi. Untuk Elektrik, nominal otomatis sama dengan yang diajukan.
- **Cancel**: dibatalkan. Jatahnya kembali ke departemen.

Tiga peran:

- **User**: mengajukan request, membatalkan selama masih Pending, mengisi form penyelesaian.
- **Sub Admin**: semua kemampuan User, ditambah mengelola request dan melihat laporan **hanya untuk departemen yang dipegangnya**.
- **Admin**: mengelola semua departemen, periode & kuota, kartu laporan, serta menentukan siapa yang menjadi Sub Admin.

---

## Sebelum mulai

Siapkan tiga akun uji di situs development. Minta ke tim jika belum punya; jangan pakai akun orang lain.

- **Akun Admin**: role Admin.
- **Akun Sub Admin**: awalnya akun User biasa. Di Alur 2 akun ini dijadikan Sub Admin.
- **Akun User**: role User biasa, untuk mengajukan request.

Login bisa memakai email atau Personal Number. Siapkan juga satu file foto JPG/PNG di bawah 2 MB (misalnya foto struk) untuk Alur 6.

Jika tampilan aneh setelah ada pembaruan, muat ulang halaman dengan **Ctrl+Shift+R**.

---

## Bagian A: Persiapan oleh Admin

### Alur 1: Cek daftar departemen (±2 menit)

Login sebagai **Admin**.

1. Buka menu **Administrasi → Kelola Departemen**.
2. Pastikan departemen yang akan dipakai berstatus **Aktif**. Bawaan sistem: `SED`, `FPD`, `PPC`, `FGP`, `BCS`.
3. Untuk menambah departemen, klik **Tambah**, isi **Kode** (huruf besar, contoh `SED`) dan **Nama**, centang **Aktif (muncul di pilihan form)**, lalu simpan.

Hal yang perlu diketahui:

- Daftar ini juga dipakai dropdown departemen di form booking ruangan.
- Departemen yang sudah dipakai (booking, kuota voucher, atau Sub Admin) tidak bisa dihapus. Nonaktifkan lewat **Edit** agar tidak muncul lagi di pilihan.

**Berhasil jika:** departemen yang dibutuhkan tampil dengan status Aktif.

### Alur 2: Menjadikan akun uji sebagai Sub Admin (±3 menit)

Masih sebagai **Admin**.

1. Buka **Administrasi → Kelola User**.
2. Cari akun Sub Admin uji, lalu klik **Edit**.
3. Ubah **Role** menjadi **Sub Admin**.
4. Pastikan **Personal Number** terisi. Sub Admin login seperti user biasa.
5. Di **Departemen yang dipegang**, centang minimal satu departemen. Untuk tutorial ini, centang **SED** saja.
6. Simpan.

**Berhasil jika:** di daftar user, akun itu berlabel **SUB ADMIN** dan menampilkan departemen SED.

Catatan: mengubah role Sub Admin kembali menjadi User otomatis melepas semua departemennya.

### Alur 3: Membuat periode & kuota (±3 menit)

Masih sebagai **Admin**.

1. Buka **Voucher → Periode & Kuota**, lalu klik **Buat Periode**.
2. Isi **Nama periode**, contoh `Uji Desember 2026`.
3. Isi **Tanggal mulai** hari ini (atau sebelumnya) supaya periodenya langsung **Aktif**. Tidak ada tanggal selesai: periode berlaku sampai periode berikutnya dimulai.
4. Di **Jatah per departemen**, klik departemennya lalu isi sedikit agar mudah diuji, misalnya:
   - SED: **Nomor seri voucher Fisik** `SED-001` sampai `SED-003` (di **Tambah banyak sekaligus**: Nomor awal `SED-001`, Jumlah lembar `3`), **Budget Elektrik** `300000`
   - FPD: **Nomor seri voucher Fisik** `FPD-001`
   - departemen lain: kosongkan (tidak mendapat voucher)

   Nomor seri diisi di tabel, satu baris untuk satu lembar voucher. Klik **Tambah baris** untuk mengisi satu per satu, atau pakai **Tambah banyak sekaligus** di atas tabel (isi **Nomor awal** dan **Jumlah lembar**, lalu klik **Tambahkan**) untuk nomor berurutan. Jumlah lembarnya tidak dibatasi.
5. Klik **Buat & Bagikan Jatah**.

**Berhasil jika:** muncul pesan *"Periode voucher dibuat dan jatah sudah dibagikan ke departemen."* dan periode berlabel **Aktif** dengan keterangan *"mulai … (berjalan)"*, serta tabel Fisik dan Elektrik per departemen. SED mendapat kuota Fisik `3` (dihitung dari banyaknya nomor) dan budget Elektrik `Rp 300.000`.

Hal yang perlu diketahui:

- Tanggal mulai tidak boleh sama dengan periode lain. Saat periode baru dimulai, periode sebelumnya otomatis berakhir sehari sebelumnya.
- Nomor seri dan budget bisa diubah lewat **Edit Nomor Seri & Budget**, kecuali nomor yang sudah dipakai request. Budget tidak boleh kurang dari yang sudah terpakai.
- Sisa jatah hangus saat periode berganti.
- Periode yang sudah punya request tidak bisa dihapus.

---

## Bagian B: Alur utama

### Alur 4: User mengajukan request voucher Fisik (±3 menit)

Login sebagai **User**.

1. Buka **Voucher → Voucher Saya**.
2. Di kotak periode terlihat nama periode dan, per departemen, sisa Fisik dan sisa Elektrik, contoh `SED · Fisik: sisa 3/3 lembar · Elektrik: sisa Rp 300.000`.
3. Klik **Request Voucher**.
4. Isi form:
   - **Jenis voucher**: pilih **Fisik**.
   - **Departemen**: pilih SED.
   - **Jumlah lembar**: isi `2`. **Nomor seri** `SED-001` dan `SED-002` langsung tampil. Nomor ditentukan otomatis dan tidak bisa dipilih atau diganti.
   - **Perjalanan 1** (`SED-001`): **Tanggal** hari ini atau setelahnya, **Location From** contoh `Kantor Pusat`, **Location To** contoh `Bandara Soekarno-Hatta`.
   - **Perjalanan 2** (`SED-002`): otomatis terisi rute pulang (`Bandara Soekarno-Hatta` → `Kantor Pusat`) di tanggal yang sama. Boleh diubah.
5. Klik **Ajukan**.

**Berhasil jika:**

- muncul pesan *"Request voucher Fisik (2 lembar) ke SED berhasil diajukan dengan nomor seri SED-001, SED-002. Status: Pending, menunggu validasi."*;
- request tampil dengan label **Pending** dan **Fisik**, serta keterangan *"Menunggu validasi Admin / Sub Admin departemen."*;
- sisa Fisik langsung berkurang 2 lembar (`Fisik: sisa 1/3 lembar · request aktif`).

### Alur 4b: User mengajukan request voucher Elektrik (±2 menit)

Masih sebagai **User** yang sama.

1. Klik **Request Voucher**, pilih jenis **Elektrik**, lalu departemen **SED**. Fisik ke SED masih aktif dari Alur 4, tapi Elektrik ke SED tetap boleh (Fisik dan Elektrik dihitung terpisah).
2. Isi **Nominal (Rp)** `175000`, angka saja tanpa titik. Di bawahnya tampil `Rp 175.000` dan sisa budget SED. Nominal tidak boleh melebihi sisa budget. Tidak ada pilihan nomor seri.
3. Isi Tanggal dan lokasi, lalu **Ajukan**.

**Berhasil jika:** request berlabel **Elektrik** dengan nilai `Rp 175.000` dan **Nomor Request** otomatis (contoh `EV-202612-000042`) tampil, dan sisa Elektrik SED menjadi `Rp 125.000`.

### Alur 5: Sub Admin memvalidasi request (±2 menit)

Login sebagai **Sub Admin** (departemen SED).

1. Di menu kiri, bagian **Voucher**, ada menu **Kelola Request Voucher** dengan angka oranye, yaitu jumlah request Pending.
2. Buka menu itu. Di bawah judul tertulis *"Departemen yang Anda pegang: SED"*.
3. Pilih tab **Pending**, lalu temukan request **Fisik** dari Alur 4. Klik **Detail** untuk melihat rinciannya.
4. Klik **Validasi**. Tampil nomor seri request itu, yaitu `SED-001, SED-002`. Serahkan 2 lembar dengan nomor itu, lalu klik **Ya, Validasi**.
5. Validasi juga request **Elektrik** dari Alur 4b. Yang tampil di sini adalah **Nomor Request**-nya.

**Berhasil jika:**

- muncul pesan *"Request voucher divalidasi dengan nomor seri SED-001, SED-002. Status: On Progress."*;
- nomor seri dan Nomor Request kedua request tidak berubah dari saat diajukan;
- angka oranye di menu berkurang.

Admin melakukan hal yang sama lewat **Voucher → Request Voucher**, dan bisa melihat request dari semua departemen.

Filter yang tersedia di halaman ini: tab status, periode, departemen, jenis, serta pencarian nama, Personal Number, **nomor seri**, atau **Nomor Request** (tekan Enter). Coba cari `SED-002`.

### Alur 6: User mengisi form penyelesaian (±3 menit)

Login kembali sebagai **User**.

1. Buka **Voucher → Voucher Saya**. Request tadi sekarang berstatus **On Progress** dengan keterangan *"Sudah divalidasi. Setelah perjalanan, isi form penyelesaian."*
2. Klik **Isi Form Penyelesaian**.
3. Isi form:
   Request Fisik 2 lembar menampilkan dua kotak isian, *Lembar 1 dari 2* dan *Lembar 2 dari 2*. Isi keduanya:
   - **Nominal (Rp)**: untuk lembar itu, angka saja tanpa titik, contoh `150000`. Untuk voucher **Elektrik** kolom ini tidak ada; nominal otomatis sama dengan yang diajukan.
   - **Nomor Lambung**: contoh `BB 1234`.
   - **Nama Driver**.
   - **Foto**: satu foto per lembar. JPG, PNG, atau WEBP, maksimal 2 MB.

   Di bawahnya tampil **Total nominal** semua lembar.
4. Klik **Simpan & Selesai**. Ulangi untuk request Elektrik.

**Berhasil jika:** muncul pesan *"Form penyelesaian tersimpan. Status voucher: Done."* Di **Detail** terlihat total nominal, lalu untuk tiap lembar: nomor seri, tanggal, rute, nominal, nomor lambung, nama driver, dan tautan **Lihat foto**. Nominal request Elektrik = `Rp 175.000`.

Foto disimpan secara private. Hanya pemohon, Admin, dan Sub Admin departemen terkait yang bisa membukanya.

### Alur 7: Melihat laporan & export Excel (±5 menit)

Login sebagai **Admin** (semua departemen) atau **Sub Admin** (hanya departemen yang dipegang).

1. Buka **Laporan → Laporan Voucher**.
2. Atur filter di baris atas: **Periode** (atau *Semua periode*), **Tanggal dari / sampai** (tanggal voucher), **Departemen**, **Jenis**, dan **Status (rincian)**.
3. Perhatikan bagian-bagiannya:
   - **Kartu ringkasan** dalam tab Total, Jumlah, Sisa, dan Analisa (contoh: Total Nominal, Fisik Terpakai, Sisa Budget Elektrik, Pemakaian Kuota Fisik).
   - **Grafik tren**: garis Fisik dan Elektrik per tanggal voucher. Ganti angkanya lewat tombol *Jumlah request / Total nominal*, dan arahkan kursor ke grafik untuk melihat angka per tanggal.
   - **Grafik per departemen**: ganti angkanya lewat tombol *Total nominal / Jumlah request / Fisik terpakai / Elektrik terpakai*. Arahkan kursor ke batang untuk melihat rinciannya.
   - **Ringkasan per departemen**: nomor urut, Fisik, Elektrik, jumlah request, total nominal, dan baris **Total**.
   - **Rincian request**: nomor urut, jenis, nomor seri, tanggal & rute, status, nominal, nomor lambung, driver, dan foto. Ganti **Per halaman** untuk mengubah jumlah baris.
4. (Admin) Klik **Atur Kartu**, hilangkan centang beberapa kartu, lalu **Simpan**. Kartu itu hilang dari laporan, juga bagi Sub Admin.
5. Klik **Export Excel**. File .xlsx yang diunduh mengikuti filter yang sedang aktif.
6. Di bagian **Rincian request**, klik **Export Rincian** untuk mengunduh rinciannya saja (tanpa sheet *Ringkasan*), dengan filter yang sama.

**Berhasil jika:** angka di laporan cocok dengan yang dikerjakan di Alur 4 sampai 6, dan file Excel terbuka dengan sheet *Ringkasan* dan *Rincian*; kolom **Link Foto** bisa diklik (perlu login).

"Terpakai" = Pending + On Progress + Done, yaitu jatah yang sudah dipesan. Dengan filter tanggal, kuota, budget, dan sisa tetap dihitung dari seluruh periode.

---

## Bagian C: Skenario tambahan

Skenario di bawah memakai **FPD** supaya terpisah dari request SED di Alur 4–6. FPD tidak dipegang Sub Admin, jadi validasi dan cancel di sini dilakukan oleh **Admin**. Sub Admin bisa melakukan hal yang sama untuk departemen yang dipegangnya.

### Alur 8: Pembatalan (±5 menit)

**a. User membatalkan sendiri (hanya selama Pending)**

1. Sebagai **User**, ajukan request baru ke **FPD**.
2. Sebelum dibatalkan, login sebagai **Sub Admin** (SED) dan buka **Kelola Request Voucher**: request FPD ini **tidak muncul**, karena Sub Admin hanya melihat departemen yang dipegangnya.
3. Kembali sebagai **User**, klik **Batalkan** pada request FPD, lalu **Batalkan Request**.
4. Muncul pesan *"Request voucher dibatalkan. Kuota dikembalikan ke departemen."*, status menjadi **Cancel**, dan sisa Fisik FPD kembali `1/1`.

Request yang dibatalkan tidak dihitung, jadi User boleh langsung mengajukan lagi ke FPD. Setelah request divalidasi (On Progress), tombol **Batalkan** tidak muncul lagi bagi User.

**b. Admin membatalkan dengan alasan (saat Pending atau On Progress)**

1. Sebagai **User**, ajukan lagi request ke FPD.
2. Sebagai **Admin**, buka **Voucher → Request Voucher**, lalu **Validasi** request itu (nomor seri `FPD-001`) sehingga statusnya On Progress.
3. Klik **Cancel** pada request tersebut.
4. Isi **Alasan** (wajib, maksimal 500 karakter), contoh `Perjalanan dibatalkan`, lalu klik **Batalkan Request**.
5. Sebagai **User**, cek **Voucher Saya**: status **Cancel** dengan keterangan *"Alasan: Perjalanan dibatalkan"*.

**c. Membatalkan sebagian lembar Fisik**

Butuh departemen dengan sisa Fisik minimal 2 lembar.

1. Sebagai **User**, ajukan request Fisik **2 lembar**.
2. Klik **Batalkan**, centang satu lembar, lalu klik **Batalkan 1 Lembar**.
3. Request tetap **Pending** dengan 1 lembar, muncul keterangan *"Dibatalkan sebagian: (nomor seri)"*, dan sisa Fisik departemen bertambah 1.

Admin / Sub Admin bisa melakukan hal yang sama lewat **Cancel**, juga saat On Progress, dengan mengisi alasan.

### Alur 9: Admin mengisi form atas nama user (±3 menit)

Dipakai bila user sibuk dan tidak sempat mengisi sendiri.

1. Sebagai **User**, ajukan lagi request ke FPD.
2. Sebagai **Admin**, **Validasi** request itu (nomor seri `FPD-001` tersedia lagi karena request sebelumnya sudah di-Cancel), lalu klik **Isi Form Penyelesaian**. Isi semua kolom dan foto, lalu klik **Simpan & Selesai**.
3. Buka **Detail**: di baris **Diselesaikan** tertulis *"diisi oleh (nama Admin)"*. Keterangan ini hanya muncul bila form diisi orang lain, bukan pemohonnya sendiri.

Setelah alur ini, semua request User sudah Done. FPD tidak punya sisa lembar, tapi SED masih punya 1 lembar Fisik dan `Rp 125.000` Elektrik, jadi User masih bisa mengajukan lagi ke SED.

### Alur 10: Uji batasan (±10 menit)

Coba hal-hal berikut. Hasil yang diharapkan ditulis setelah tanda panah.

- User mengajukan jenis yang sama ke departemen yang sama selagi request sebelumnya masih Pending / On Progress → departemen itu tidak bisa dipilih untuk jenis tersebut (ditandai *request Anda belum selesai*). Setelah request itu Done atau dibatalkan → bisa diajukan lagi.
- Kuota Fisik atau budget Elektrik departemen habis → departemen tidak bisa dipilih untuk jenis itu. Jika semua jenis di semua departemen habis atau masih punya request aktif, tombol **Request Voucher** nonaktif.
- Fisik: **Jumlah lembar** melebihi sisa kuota → *"Isi angka 1 sampai …"* dan tombol **Ajukan** nonaktif.
- Elektrik: **Nominal** melebihi sisa budget → *"Nominal Rp … melebihi sisa budget Elektrik …"*.
- Fisik: dua user membuka form bersamaan sehingga mendapat nomor yang sama → user yang mengajukan belakangan mendapat *"Nomor seri … sudah tidak tersedia di …. Nomor seri sudah diperbarui, silakan ajukan lagi."*. Form menampilkan nomor berikutnya, isian lainnya tetap ada.
- **Tanggal** diisi kemarin → *"Tanggal tidak boleh sebelum hari ini."*
- Admin mengisi nomor seri yang sama dua kali, juga di departemen berbeda → *"Nomor seri … diisi lebih dari sekali."*
- Foto lebih dari 2 MB → *"Ukuran foto maksimal 2 MB."*
- File bukan gambar, misalnya PDF → *"File harus berupa gambar."* atau *"Format foto harus JPG, PNG, atau WEBP."*
- Admin membuat periode dengan tanggal mulai yang sama dengan periode lain → *"Sudah ada periode lain yang mulai di tanggal ini."*
- Admin membuat periode tanpa nomor seri dan tanpa budget sama sekali → *"Isi nomor seri Fisik atau budget Elektrik minimal untuk 1 departemen."*
- Admin menghapus nomor seri yang sudah dipakai → *"Nomor seri … sudah dipakai request, jadi tidak bisa dihapus atau dipindah."*
- Admin menurunkan budget Elektrik di bawah yang sudah terpakai → *"Budget Elektrik tidak boleh kurang dari Rp …, karena sudah dipakai request."*
- Admin menambah lebih dari 1000 nomor seri sekaligus untuk satu departemen → berhasil, tidak ada batas jumlah.
- Admin mencoba menghapus periode yang sudah punya request → tombol hapus nonaktif dengan keterangan *"Sudah ada request voucher di periode ini"*.
- Admin mencoba menghapus departemen yang sudah dipakai → tombol **Hapus** nonaktif dengan keterangan *"Sudah dipakai. Nonaktifkan lewat Edit."*
- Tidak ada periode aktif → User melihat *"Belum ada periode voucher yang aktif…"* dan tombol **Request Voucher** nonaktif.
- User biasa membuka alamat `/admin/voucher-requests` langsung di browser → akses ditolak (*"Akses ditolak. Hanya Admin dan Sub Admin yang dapat mengelola voucher."*).
- Sub Admin SED membuka **Laporan Voucher** → hanya data SED yang tampil, termasuk di file Export Excel. Tombol **Atur Kartu** tidak muncul.

---

## Checklist uji

Salin ke catatan Anda dan beri tanda `x` pada yang berhasil.

```
[ ] Alur 1  Departemen yang dibutuhkan berstatus Aktif
[ ] Alur 2  Akun uji berlabel SUB ADMIN dengan departemen SED
[ ] Alur 3  Periode dibuat (hanya tanggal mulai), berlabel Aktif, nomor seri Fisik & budget Elektrik terbagi
[ ] Alur 4  User request Fisik 2 lembar ke SED dengan memilih nomor seri, status Pending, sisa Fisik berkurang 2
[ ] Alur 4b User request Elektrik Rp 175.000 ke SED, Nomor Request otomatis, sisa budget berkurang
[ ] Alur 5  Validasi Fisik & Elektrik, nomor sesuai request; cari nomor seri berhasil
[ ] Alur 6  Form penyelesaian, status Done, nominal Elektrik otomatis, foto bisa dibuka
[ ] Alur 7  Kartu, grafik, ringkasan & rincian cocok; Atur Kartu tersimpan; Export Excel bisa dibuka
[ ] Alur 8a Sub Admin SED tidak melihat request FPD; User membatalkan saat Pending, kuota kembali
[ ] Alur 8b Admin membatalkan dengan alasan, alasan tampil di sisi User
[ ] Alur 8c Satu dari dua lembar dibatalkan, lembar lainnya tetap berjalan
[ ] Alur 9  Form diisi Admin, tercatat "diisi oleh"
[ ] Alur 10 Semua batasan memberi hasil sesuai harapan
```

Jika ada yang tidak sesuai, catat: akun yang dipakai, langkah ke berapa, pesan yang muncul, dan screenshot.
