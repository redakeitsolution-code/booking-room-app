# Tutorial Fitur Voucher (Admin, Sub Admin, User)

Tutorial langkah demi langkah untuk mencoba fitur Voucher di situs development: **https://development.rfggroup.web.id**. Tidak perlu memahami kode. Ikuti alurnya berurutan, lalu centang checklist di bagian akhir.

Ringkasan aturan dan peran ada di [voucher.md](voucher.md); rencana teknis ada di [../plans/voucher-feature-plan.md](../plans/voucher-feature-plan.md).

---

## Gambaran singkat

Voucher (misalnya voucher taksi) dibagikan ke departemen per **periode**. User mengajukan request ke salah satu departemen, Admin atau Sub Admin departemen itu memvalidasi, lalu setelah perjalanan user mengisi form penyelesaian.

Status request:

```
Pending  →  On Progress  →  Done
   │             │
   └──── Cancel ─┘
```

- **Pending**: baru diajukan, menunggu validasi. Kuota departemen langsung terpotong.
- **On Progress**: sudah divalidasi, menunggu form penyelesaian.
- **Done**: form penyelesaian (nominal, nomor lambung, driver, foto) sudah diisi.
- **Cancel**: dibatalkan. Kuotanya kembali ke departemen.

Tiga peran:

- **User**: mengajukan request, membatalkan selama masih Pending, mengisi form penyelesaian.
- **Sub Admin**: semua kemampuan User, ditambah mengelola request dan melihat laporan **hanya untuk departemen yang dipegangnya**.
- **Admin**: mengelola semua departemen, periode & kuota, serta menentukan siapa yang menjadi Sub Admin.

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
3. Isi **Tanggal mulai** hari ini (atau sebelumnya) dan **Tanggal selesai** beberapa hari ke depan, supaya periodenya langsung **Aktif**.
4. Di **Kuota per departemen**, isi angka kecil agar mudah diuji, misalnya:
   - SED: `2`
   - FPD: `1`
   - departemen lain: `0` (tidak mendapat voucher)

   Tombol **Isi semua** mengisi angka yang sama ke semua departemen sekaligus.
5. Klik **Buat & Bagikan Kuota**.

**Berhasil jika:** muncul pesan *"Periode voucher dibuat dan kuota sudah dibagikan ke departemen."* dan periode berlabel **Aktif**, dengan tabel Kuota, Pending, On Progress, Done, dan Sisa per departemen.

Hal yang perlu diketahui:

- Periode tidak boleh tumpang tindih tanggalnya dengan periode lain.
- Kuota bisa diubah kapan saja lewat **Edit / Tambah Kuota**, tetapi tidak boleh lebih kecil dari jumlah yang sudah terpakai.
- Sisa kuota hangus saat periode berakhir.
- Periode yang sudah punya request tidak bisa dihapus.

---

## Bagian B: Alur utama

### Alur 4: User mengajukan request voucher (±3 menit)

Login sebagai **User**.

1. Buka **Voucher → Voucher Saya**.
2. Di kotak periode terlihat nama periode, tanggalnya, dan sisa kuota tiap departemen, contoh `SED · sisa 2/2`.
3. Klik **Request Voucher**.
4. Isi form:
   - **Departemen**: pilih SED.
   - **Date From**: hari ini atau setelahnya.
   - **Date To**: sama dengan atau setelah Date From.
   - **Location From**: contoh `Kantor Pusat`.
   - **Location To**: contoh `Bandara Soekarno-Hatta`.
5. Klik **Ajukan**.

**Berhasil jika:**

- muncul pesan *"Request voucher ke SED berhasil diajukan. Status: Pending, menunggu validasi."*;
- request tampil dengan status **Pending** dan keterangan *"Menunggu validasi Admin / Sub Admin departemen."*;
- sisa kuota langsung berkurang (`SED · sisa 1/2 · sudah diajukan`).

### Alur 5: Sub Admin memvalidasi request (±2 menit)

Login sebagai **Sub Admin** (departemen SED).

1. Di menu kiri, bagian **Voucher**, ada menu **Kelola Request Voucher** dengan angka oranye, yaitu jumlah request Pending.
2. Buka menu itu. Di bawah judul tertulis *"Departemen yang Anda pegang: SED"*.
3. Pilih tab **Pending**, lalu temukan request dari Alur 4. Klik **Detail** untuk melihat rinciannya.
4. Klik **Validasi**, lalu **Ya, Validasi**.

**Berhasil jika:** muncul pesan *"Request voucher divalidasi. Status: On Progress."* dan angka oranye di menu berkurang.

Admin melakukan hal yang sama lewat **Voucher → Request Voucher**, dan bisa melihat request dari semua departemen.

Filter yang tersedia di halaman ini: tab status, periode, departemen, serta pencarian nama atau Personal Number (tekan Enter).

### Alur 6: User mengisi form penyelesaian (±3 menit)

Login kembali sebagai **User**.

1. Buka **Voucher → Voucher Saya**. Request tadi sekarang berstatus **On Progress** dengan keterangan *"Sudah divalidasi. Setelah perjalanan, isi form penyelesaian."*
2. Klik **Isi Form Penyelesaian**.
3. Isi form:
   - **Nominal (Rp)**: angka saja tanpa titik, contoh `150000`.
   - **Nomor Lambung**: contoh `BB 1234`.
   - **Nama Driver**.
   - **Foto**: JPG, PNG, atau WEBP, maksimal 2 MB.
4. Klik **Simpan & Selesai**.

**Berhasil jika:** muncul pesan *"Form penyelesaian tersimpan. Status voucher: Done."* Di **Detail** terlihat nominal, nomor lambung, nama driver, dan tautan **Lihat foto**.

Foto disimpan secara private. Hanya pemohon, Admin, dan Sub Admin departemen terkait yang bisa membukanya.

### Alur 7: Melihat laporan & export CSV (±3 menit)

Login sebagai **Admin** (semua departemen) atau **Sub Admin** (hanya departemen yang dipegang).

1. Buka **Laporan → Laporan Voucher**.
2. Atur filter **Periode**, **Departemen**, dan **Status (rincian)**.
3. Perhatikan bagian-bagiannya:
   - Kotak ringkasan **Total kuota**, **Terpakai**, **Sisa**, dan **Done**.
   - Tabel **Penggunaan per departemen**: Kuota, Pending, On Progress, Done, Terpakai, Sisa, dan bar pemakaian.
   - Tabel **Rincian request**: pemohon, departemen, tanggal & rute, status, nominal, nomor lambung, driver, dan foto.
4. Klik **Export CSV**. File yang diunduh mengikuti filter yang sedang aktif.

**Berhasil jika:** angka di laporan cocok dengan yang dikerjakan di Alur 4 sampai 6, dan file CSV bisa dibuka di Excel.

"Terpakai" = Pending + On Progress + Done, yaitu kuota yang sudah dipesan.

---

## Bagian C: Skenario tambahan

User sudah memakai jatah SED di Alur 4 (tiap user hanya 1 request per departemen per periode). Karena itu, skenario di bawah memakai **FPD**. FPD tidak dipegang Sub Admin, jadi validasi dan cancel di sini dilakukan oleh **Admin**. Sub Admin bisa melakukan hal yang sama untuk departemen yang dipegangnya.

### Alur 8: Pembatalan (±5 menit)

**a. User membatalkan sendiri (hanya selama Pending)**

1. Sebagai **User**, ajukan request baru ke **FPD**.
2. Sebelum dibatalkan, login sebagai **Sub Admin** (SED) dan buka **Kelola Request Voucher**: request FPD ini **tidak muncul**, karena Sub Admin hanya melihat departemen yang dipegangnya.
3. Kembali sebagai **User**, klik **Batalkan** pada request FPD, lalu **Ya, Batalkan**.
4. Muncul pesan *"Request voucher dibatalkan. Kuota dikembalikan ke departemen."*, status menjadi **Cancel**, dan sisa kuota FPD kembali `1/1`.

Request yang dibatalkan tidak dihitung, jadi User boleh mengajukan lagi ke FPD. Setelah request divalidasi (On Progress), tombol **Batalkan** tidak muncul lagi bagi User.

**b. Admin membatalkan dengan alasan (saat Pending atau On Progress)**

1. Sebagai **User**, ajukan lagi request ke FPD.
2. Sebagai **Admin**, buka **Voucher → Request Voucher**, lalu **Validasi** request itu sehingga statusnya On Progress.
3. Klik **Cancel** pada request tersebut.
4. Isi **Alasan** (wajib, maksimal 500 karakter), contoh `Perjalanan dibatalkan`, lalu klik **Cancel Request**.
5. Sebagai **User**, cek **Voucher Saya**: status **Cancel** dengan keterangan *"Alasan: Perjalanan dibatalkan"*.

### Alur 9: Admin mengisi form atas nama user (±3 menit)

Dipakai bila user sibuk dan tidak sempat mengisi sendiri.

1. Sebagai **User**, ajukan lagi request ke FPD.
2. Sebagai **Admin**, **Validasi** request itu, lalu klik **Isi Form Penyelesaian**. Isi semua kolom dan foto, lalu klik **Simpan & Selesai**.
3. Buka **Detail**: di baris **Diselesaikan** tertulis *"diisi oleh (nama Admin)"*. Keterangan ini hanya muncul bila form diisi orang lain, bukan pemohonnya sendiri.

Setelah alur ini, User sudah memakai jatah SED dan FPD, sehingga tombol **Request Voucher** miliknya nonaktif. Ini memang perilaku yang diharapkan.

### Alur 10: Uji batasan (±10 menit)

Coba hal-hal berikut. Hasil yang diharapkan ditulis setelah tanda panah.

- User mengajukan kedua kalinya ke departemen yang sama di periode yang sama → departemen itu tidak bisa dipilih lagi (ditandai *sudah diajukan*).
- Kuota departemen habis → departemen tidak bisa dipilih. Jika semua departemen habis atau sudah diajukan, tombol **Request Voucher** nonaktif.
- **Date From** diisi kemarin → *"Date From tidak boleh sebelum hari ini."*
- **Date To** sebelum Date From → *"Date To tidak boleh sebelum Date From."*
- Foto lebih dari 2 MB → *"Ukuran foto maksimal 2 MB."*
- File bukan gambar, misalnya PDF → *"File harus berupa gambar."* atau *"Format foto harus JPG, PNG, atau WEBP."*
- Admin membuat periode yang tanggalnya bertabrakan dengan periode lain → *"Tanggal bertabrakan dengan periode … Periode tidak boleh tumpang tindih."*
- Admin membuat periode dengan semua kuota `0` → *"Isi kuota minimal untuk 1 departemen."*
- Admin mengurangi kuota di bawah yang sudah terpakai → *"Tidak boleh kurang dari yang sudah terpakai (n)."*
- Admin mencoba menghapus periode yang sudah punya request → tombol hapus nonaktif dengan keterangan *"Sudah ada request voucher di periode ini"*.
- Admin mencoba menghapus departemen yang sudah dipakai → tombol **Hapus** nonaktif dengan keterangan *"Sudah dipakai. Nonaktifkan lewat Edit."*
- Tidak ada periode aktif → User melihat *"Belum ada periode voucher yang aktif…"* dan tombol **Request Voucher** nonaktif.
- User biasa membuka alamat `/admin/voucher-requests` langsung di browser → akses ditolak (*"Akses ditolak. Hanya Admin dan Sub Admin yang dapat mengelola voucher."*).
- Sub Admin SED membuka **Laporan Voucher** → hanya data SED yang tampil, termasuk di file Export CSV.

---

## Checklist uji

Salin ke catatan Anda dan beri tanda `x` pada yang berhasil.

```
[ ] Alur 1  Departemen yang dibutuhkan berstatus Aktif
[ ] Alur 2  Akun uji berlabel SUB ADMIN dengan departemen SED
[ ] Alur 3  Periode dibuat, berlabel Aktif, kuota terbagi
[ ] Alur 4  User request ke SED, status Pending, sisa kuota berkurang
[ ] Alur 5  Sub Admin memvalidasi, status On Progress, angka oranye berkurang
[ ] Alur 6  User mengisi form penyelesaian, status Done, foto bisa dibuka
[ ] Alur 7  Laporan cocok dan Export CSV bisa dibuka
[ ] Alur 8a Sub Admin SED tidak melihat request FPD; User membatalkan saat Pending, kuota kembali
[ ] Alur 8b Admin membatalkan dengan alasan, alasan tampil di sisi User
[ ] Alur 9  Form diisi Admin, tercatat "diisi oleh"
[ ] Alur 10 Semua batasan memberi hasil sesuai harapan
```

Jika ada yang tidak sesuai, catat: akun yang dipakai, langkah ke berapa, pesan yang muncul, dan screenshot.
