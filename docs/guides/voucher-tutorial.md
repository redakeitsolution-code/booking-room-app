# Tutorial Fitur Voucher (Admin, Sub Admin, User)

Tutorial langkah demi langkah untuk mencoba fitur Voucher di situs development: **https://development.rfggroup.web.id**. Tidak perlu memahami kode. Ikuti alurnya berurutan, lalu centang checklist di bagian akhir.

Ringkasan aturan dan peran ada di [voucher.md](voucher.md); rencana teknis ada di [../plans/voucher-feature-plan.md](../plans/voucher-feature-plan.md).

---

## Gambaran singkat

Voucher (misalnya voucher taksi) dibagikan ke departemen per **periode**. Ada dua jenis:

- **Fisik**: voucher kertas, jatahnya berupa jumlah lembar.
- **Elektrik**: jatahnya berupa budget Rupiah. User memilih pecahan (contoh Rp 100.000) yang memotong budget itu.

Nomor seri Fisik disediakan Admin per lembar saat membuat periode, lalu dipilih user saat request. Nomor seri Elektrik dibuat otomatis saat request diajukan.

User memilih jenis lalu departemen, Admin atau Sub Admin departemen itu memvalidasi, lalu setelah perjalanan user mengisi form penyelesaian.

Status request:

```
Pending  →  On Progress  →  Done
   │             │
   └──── Cancel ─┘
```

- **Pending**: baru diajukan, menunggu validasi. Jatah departemen langsung terpotong (Fisik 1 lembar, Elektrik sebesar pecahan).
- **On Progress**: sudah divalidasi, menunggu form penyelesaian.
- **Done**: form penyelesaian (nominal, nomor lambung, driver, foto) sudah diisi. Untuk Elektrik, nominal otomatis sama dengan pecahan.
- **Cancel**: dibatalkan. Jatahnya kembali ke departemen.

Tiga peran:

- **User**: mengajukan request, membatalkan selama masih Pending, mengisi form penyelesaian.
- **Sub Admin**: semua kemampuan User, ditambah mengelola request dan melihat laporan **hanya untuk departemen yang dipegangnya**.
- **Admin**: mengelola semua departemen, periode & kuota, pecahan elektrik, kartu laporan, serta menentukan siapa yang menjadi Sub Admin.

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

### Alur 3: Cek pecahan elektrik (±1 menit)

Masih sebagai **Admin**.

1. Buka **Voucher → Pecahan Elektrik**.
2. Pastikan ada pecahan berstatus **Aktif**. Bawaan sistem: Rp 100.000, Rp 200.000, Rp 300.000.
3. Untuk menambah, klik **Tambah Pecahan**, isi nilainya (contoh `50000`), lalu **Simpan**. Klik label **Aktif / Nonaktif** untuk menyembunyikan pecahan dari form user.

**Berhasil jika:** minimal satu pecahan berstatus Aktif.

### Alur 3b: Membuat periode & kuota (±3 menit)

Masih sebagai **Admin**.

1. Buka **Voucher → Periode & Kuota**, lalu klik **Buat Periode**.
2. Isi **Nama periode**, contoh `Uji Desember 2026`.
3. Isi **Tanggal mulai** hari ini (atau sebelumnya) supaya periodenya langsung **Aktif**. Tidak ada tanggal selesai: periode berlaku sampai periode berikutnya dimulai.
4. Di **Jatah per departemen**, klik departemennya lalu isi sedikit agar mudah diuji, misalnya:
   - SED: **Nomor seri voucher Fisik** `SED-001` dan `SED-002`, **Budget Elektrik** `300000`
   - FPD: **Nomor seri voucher Fisik** `FPD-001`
   - departemen lain: kosongkan (tidak mendapat voucher)

   Nomor seri diisi di tabel, satu baris untuk satu lembar voucher. Klik **Tambah baris** untuk mengisi satu per satu, atau pakai **Tambah banyak sekaligus** di atas tabel (isi **Nomor awal** dan **Jumlah lembar**, lalu klik **Tambahkan**) untuk nomor berurutan.
5. Klik **Buat & Bagikan Jatah**.

**Berhasil jika:** muncul pesan *"Periode voucher dibuat dan jatah sudah dibagikan ke departemen."* dan periode berlabel **Aktif** dengan keterangan *"mulai … (berjalan)"*, serta tabel Fisik dan Elektrik per departemen. SED mendapat kuota Fisik `2` (dihitung dari banyaknya nomor) dan budget Elektrik `Rp 300.000`.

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
2. Di kotak periode terlihat nama periode dan, per departemen, sisa Fisik dan sisa Elektrik, contoh `SED · Fisik: sisa 2/2 lembar · Elektrik: sisa Rp 300.000`.
3. Klik **Request Voucher**.
4. Isi form:
   - **Jenis voucher**: pilih **Fisik**.
   - **Departemen**: pilih SED.
   - **Nomor seri voucher**: muncul daftar nomor SED yang belum dipakai. Pilih `SED-001`.
   - **Tanggal**: hari ini atau setelahnya.
   - **Location From**: contoh `Kantor Pusat`.
   - **Location To**: contoh `Bandara Soekarno-Hatta`.
5. Klik **Ajukan**.

**Berhasil jika:**

- muncul pesan *"Request voucher Fisik ke SED berhasil diajukan dengan nomor seri SED-001. Status: Pending, menunggu validasi."*;
- request tampil dengan label **Pending** dan **Fisik**, serta keterangan *"Menunggu validasi Admin / Sub Admin departemen."*;
- sisa Fisik langsung berkurang (`Fisik: sisa 1/2 lembar · sudah diajukan`).

### Alur 4b: User mengajukan request voucher Elektrik (±2 menit)

Masih sebagai **User** yang sama.

1. Klik **Request Voucher**, pilih jenis **Elektrik**, lalu departemen **SED**. Fisik ke SED sudah diajukan di Alur 4, tapi Elektrik ke SED masih boleh (aturan 1x berlaku per jenis).
2. Muncul pilihan **Pecahan** dan sisa budget SED. Pilih `Rp 200.000`. Pecahan yang melebihi sisa budget tidak bisa dipilih. Tidak ada pilihan nomor seri.
3. Isi Tanggal dan lokasi, lalu **Ajukan**.

**Berhasil jika:** request berlabel **Elektrik** dengan nilai `Rp 200.000` dan nomor seri otomatis (contoh `EV-202612-000042`) tampil, dan sisa Elektrik SED menjadi `Rp 100.000`.

### Alur 5: Sub Admin memvalidasi request (±2 menit)

Login sebagai **Sub Admin** (departemen SED).

1. Di menu kiri, bagian **Voucher**, ada menu **Kelola Request Voucher** dengan angka oranye, yaitu jumlah request Pending.
2. Buka menu itu. Di bawah judul tertulis *"Departemen yang Anda pegang: SED"*.
3. Pilih tab **Pending**, lalu temukan request **Fisik** dari Alur 4. Klik **Detail** untuk melihat rinciannya.
4. Klik **Validasi**. Tampil nomor seri yang dipilih user, yaitu `SED-001`. Serahkan lembar dengan nomor itu, lalu klik **Ya, Validasi**.
5. Validasi juga request **Elektrik** dari Alur 4b.

**Berhasil jika:**

- muncul pesan *"Request voucher divalidasi dengan nomor seri SED-001. Status: On Progress."*;
- nomor seri kedua request tidak berubah dari saat diajukan;
- angka oranye di menu berkurang.

Admin melakukan hal yang sama lewat **Voucher → Request Voucher**, dan bisa melihat request dari semua departemen.

Filter yang tersedia di halaman ini: tab status, periode, departemen, jenis, serta pencarian nama, Personal Number, atau **nomor seri** (tekan Enter). Coba cari `SED-001`.

### Alur 6: User mengisi form penyelesaian (±3 menit)

Login kembali sebagai **User**.

1. Buka **Voucher → Voucher Saya**. Request tadi sekarang berstatus **On Progress** dengan keterangan *"Sudah divalidasi. Setelah perjalanan, isi form penyelesaian."*
2. Klik **Isi Form Penyelesaian**.
3. Isi form:
   - **Nominal (Rp)**: angka saja tanpa titik, contoh `150000`. Untuk voucher **Elektrik** kolom ini tidak ada; nominal otomatis sama dengan pecahan.
   - **Nomor Lambung**: contoh `BB 1234`.
   - **Nama Driver**.
   - **Foto**: JPG, PNG, atau WEBP, maksimal 2 MB.
4. Klik **Simpan & Selesai**. Ulangi untuk request Elektrik.

**Berhasil jika:** muncul pesan *"Form penyelesaian tersimpan. Status voucher: Done."* Di **Detail** terlihat jenis, nomor seri, nominal, nomor lambung, nama driver, dan tautan **Lihat foto**. Nominal request Elektrik = `Rp 200.000`.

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

User sudah memakai jatah Fisik dan Elektrik SED di Alur 4 dan 4b (tiap user hanya 1 request per jenis per departemen per periode). Karena itu, skenario di bawah memakai **FPD**. FPD tidak dipegang Sub Admin, jadi validasi dan cancel di sini dilakukan oleh **Admin**. Sub Admin bisa melakukan hal yang sama untuk departemen yang dipegangnya.

### Alur 8: Pembatalan (±5 menit)

**a. User membatalkan sendiri (hanya selama Pending)**

1. Sebagai **User**, ajukan request baru ke **FPD**.
2. Sebelum dibatalkan, login sebagai **Sub Admin** (SED) dan buka **Kelola Request Voucher**: request FPD ini **tidak muncul**, karena Sub Admin hanya melihat departemen yang dipegangnya.
3. Kembali sebagai **User**, klik **Batalkan** pada request FPD, lalu **Ya, Batalkan**.
4. Muncul pesan *"Request voucher dibatalkan. Kuota dikembalikan ke departemen."*, status menjadi **Cancel**, dan sisa Fisik FPD kembali `1/1`.

Request yang dibatalkan tidak dihitung, jadi User boleh mengajukan lagi ke FPD. Setelah request divalidasi (On Progress), tombol **Batalkan** tidak muncul lagi bagi User.

**b. Admin membatalkan dengan alasan (saat Pending atau On Progress)**

1. Sebagai **User**, ajukan lagi request ke FPD.
2. Sebagai **Admin**, buka **Voucher → Request Voucher**, lalu **Validasi** request itu (nomor seri `FPD-001`) sehingga statusnya On Progress.
3. Klik **Cancel** pada request tersebut.
4. Isi **Alasan** (wajib, maksimal 500 karakter), contoh `Perjalanan dibatalkan`, lalu klik **Cancel Request**.
5. Sebagai **User**, cek **Voucher Saya**: status **Cancel** dengan keterangan *"Alasan: Perjalanan dibatalkan"*.

### Alur 9: Admin mengisi form atas nama user (±3 menit)

Dipakai bila user sibuk dan tidak sempat mengisi sendiri.

1. Sebagai **User**, ajukan lagi request ke FPD.
2. Sebagai **Admin**, **Validasi** request itu (nomor seri `FPD-001` tersedia lagi karena request sebelumnya sudah di-Cancel), lalu klik **Isi Form Penyelesaian**. Isi semua kolom dan foto, lalu klik **Simpan & Selesai**.
3. Buka **Detail**: di baris **Diselesaikan** tertulis *"diisi oleh (nama Admin)"*. Keterangan ini hanya muncul bila form diisi orang lain, bukan pemohonnya sendiri.

Setelah alur ini, User sudah memakai semua jatah yang tersedia (SED Fisik & Elektrik, FPD Fisik; FPD tidak punya budget Elektrik), sehingga tombol **Request Voucher** miliknya nonaktif. Ini memang perilaku yang diharapkan.

### Alur 10: Uji batasan (±10 menit)

Coba hal-hal berikut. Hasil yang diharapkan ditulis setelah tanda panah.

- User mengajukan jenis yang sama kedua kalinya ke departemen yang sama di periode yang sama → departemen itu tidak bisa dipilih lagi untuk jenis tersebut (ditandai *sudah Anda ajukan*).
- Kuota Fisik atau budget Elektrik departemen habis → departemen tidak bisa dipilih untuk jenis itu. Jika semua jenis di semua departemen habis atau sudah diajukan, tombol **Request Voucher** nonaktif.
- Elektrik: sisa budget lebih kecil dari pecahan → pecahan itu tidak bisa dipilih.
- Fisik: dua user membuka form bersamaan dan memilih nomor yang sama → user kedua mendapat *"Nomor seri … sudah tidak tersedia di …. Silakan pilih nomor lain."*, isian lainnya tetap ada.
- **Tanggal** diisi kemarin → *"Tanggal tidak boleh sebelum hari ini."*
- Admin mengisi nomor seri yang sama dua kali, juga di departemen berbeda → *"Nomor seri … diisi lebih dari sekali."*
- Foto lebih dari 2 MB → *"Ukuran foto maksimal 2 MB."*
- File bukan gambar, misalnya PDF → *"File harus berupa gambar."* atau *"Format foto harus JPG, PNG, atau WEBP."*
- Admin membuat periode dengan tanggal mulai yang sama dengan periode lain → *"Sudah ada periode lain yang mulai di tanggal ini."*
- Admin membuat periode tanpa nomor seri dan tanpa budget sama sekali → *"Isi nomor seri Fisik atau budget Elektrik minimal untuk 1 departemen."*
- Admin menghapus nomor seri yang sudah dipakai → *"Nomor seri … sudah dipakai request, jadi tidak bisa dihapus atau dipindah."*
- Admin menurunkan budget Elektrik di bawah yang sudah terpakai → *"Budget Elektrik tidak boleh kurang dari Rp …, karena sudah dipakai request."*
- Admin menambah pecahan yang nilainya sudah ada → *"Pecahan dengan nilai ini sudah ada."*
- Admin mencoba menghapus periode yang sudah punya request → tombol hapus nonaktif dengan keterangan *"Sudah ada request voucher di periode ini"*.
- Admin mencoba menghapus departemen yang sudah dipakai → tombol **Hapus** nonaktif dengan keterangan *"Sudah dipakai. Nonaktifkan lewat Edit."*
- Tidak ada periode aktif → User melihat *"Belum ada periode voucher yang aktif…"* dan tombol **Request Voucher** nonaktif.
- User biasa membuka alamat `/admin/voucher-requests` langsung di browser → akses ditolak (*"Akses ditolak. Hanya Admin dan Sub Admin yang dapat mengelola voucher."*).
- Sub Admin SED membuka **Laporan Voucher** → hanya data SED yang tampil, termasuk di file Export Excel. Tombol **Atur Kartu** tidak muncul.
- Sub Admin membuka alamat `/admin/voucher-denominations` → akses ditolak (hanya Admin).

---

## Checklist uji

Salin ke catatan Anda dan beri tanda `x` pada yang berhasil.

```
[ ] Alur 1  Departemen yang dibutuhkan berstatus Aktif
[ ] Alur 2  Akun uji berlabel SUB ADMIN dengan departemen SED
[ ] Alur 3  Ada pecahan elektrik yang Aktif
[ ] Alur 3b Periode dibuat (hanya tanggal mulai), berlabel Aktif, nomor seri Fisik & budget Elektrik terbagi
[ ] Alur 4  User request Fisik ke SED dengan memilih nomor seri, status Pending, sisa Fisik berkurang
[ ] Alur 4b User request Elektrik Rp 200.000 ke SED, nomor seri otomatis, sisa budget berkurang
[ ] Alur 5  Validasi Fisik & Elektrik, nomor seri sesuai request; cari nomor seri berhasil
[ ] Alur 6  Form penyelesaian, status Done, nominal Elektrik otomatis, foto bisa dibuka
[ ] Alur 7  Kartu, grafik, ringkasan & rincian cocok; Atur Kartu tersimpan; Export Excel bisa dibuka
[ ] Alur 8a Sub Admin SED tidak melihat request FPD; User membatalkan saat Pending, kuota kembali
[ ] Alur 8b Admin membatalkan dengan alasan, alasan tampil di sisi User
[ ] Alur 9  Form diisi Admin, tercatat "diisi oleh"
[ ] Alur 10 Semua batasan memberi hasil sesuai harapan
```

Jika ada yang tidak sesuai, catat: akun yang dipakai, langkah ke berapa, pesan yang muncul, dan screenshot.
