# Panduan Modul Voucher

Modul untuk membagikan voucher (misalnya voucher taksi) ke departemen, menerima request dari user, memvalidasinya, dan mencatat penyelesaiannya. Rencana teknis dan keputusan desain ada di [../plans/voucher-feature-plan.md](../plans/voucher-feature-plan.md).

## Alur singkat

```
Admin      : buat Periode → isi kuota tiap departemen
User       : Request voucher ke departemen ...................... Pending
Admin / Sub Admin (departemen terkait): Validasi ................ On Progress
User (atau Admin / Sub Admin bila user sibuk): Form penyelesaian . Done
Cancel     : User saat Pending; Admin / Sub Admin saat Pending atau On Progress (wajib alasan)
```

Aturan penting:

- Kuota langsung **dipesan saat request diajukan**. Request yang di-Cancel mengembalikan kuotanya.
- Tiap user hanya boleh **1 request per departemen per periode**. Request yang di-Cancel tidak dihitung.
- Request hanya bisa diajukan selama ada **periode aktif** (hari ini berada di antara tanggal mulai dan selesai periode).
- Periode tidak boleh tumpang tindih. Sisa kuota hangus di akhir periode.
- Foto penyelesaian disimpan **private**. Hanya pemohon, Admin, dan Sub Admin departemen terkait yang bisa membukanya.

## Peran

| Peran | Bisa apa |
|-------|----------|
| **User** | Menu *Voucher → Voucher Saya*: request voucher, batalkan selama Pending, isi form penyelesaian saat On Progress |
| **Sub Admin** | Semua fitur User, ditambah *Kelola Request Voucher* dan *Laporan Voucher* untuk **departemen yang dipegang** saja: validasi, cancel, isi form penyelesaian atas nama user |
| **Admin** | Semua departemen, ditambah *Periode & Kuota*, *Kelola Departemen*, dan penugasan Sub Admin di *Kelola User* |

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

1. Isi nama (contoh `Januari 2027`), tanggal mulai, dan tanggal selesai.
2. Isi kuota tiap departemen. Isi `0` untuk departemen yang tidak mendapat voucher. Tombol **Isi semua** mengisi angka yang sama ke semua departemen.
3. Simpan.

Lewat **Edit / Tambah Kuota**, kuota bisa ditambah atau dikurangi kapan saja, tapi tidak boleh di bawah jumlah yang sudah terpakai. Periode yang sudah punya request tidak bisa dihapus.

## Admin & Sub Admin

### Memproses request

*Voucher → Request Voucher* (Admin) atau *Voucher → Kelola Request Voucher* (Sub Admin). Angka oranye di menu adalah jumlah request **Pending**.

- **Validasi**: Pending → On Progress.
- **Cancel**: wajib isi alasan. Kuota kembali ke departemen.
- **Isi Form Penyelesaian**: dipakai bila user sibuk. Tercatat siapa yang mengisinya ("diisi oleh …").

Filter tersedia per status, periode (default: periode aktif), departemen, serta pencarian nama atau Personal Number.

### Laporan

*Laporan → Laporan Voucher.*

- Ringkasan per departemen: kuota, Pending, On Progress, Done, terpakai, dan sisa, plus bar pemakaian.
- Rincian setiap request, termasuk nominal, nomor lambung, driver, dan foto.
- Filter periode, departemen, dan status rincian.
- **Export CSV** mengikuti filter yang sedang aktif. Sub Admin hanya mendapat data departemennya.

"Terpakai" = Pending + On Progress + Done (kuota yang sudah dipesan).

## User

*Voucher → Voucher Saya.*

1. Lihat periode aktif dan sisa kuota tiap departemen.
2. **Request Voucher**: pilih departemen, Date From – To, Location From – To.
3. Tunggu validasi. Selama masih Pending, request bisa dibatalkan.
4. Setelah perjalanan (status On Progress), klik **Isi Form Penyelesaian**: nominal (Rupiah), nomor lambung, nama driver, dan 1 foto (JPG/PNG/WEBP, maks 2 MB). Status menjadi Done.

## Data contoh (development)

`php artisan db:seed --class=VoucherDemoSeeder` (aman dijalankan ulang; juga dipanggil oleh `db:seed`):

- Sub Admin `subadmin@kantor.com` / `password` (Personal Number `10000001`), memegang SED dan FPD.
- Periode bulan berjalan dengan kuota 10 untuk tiap departemen aktif (hanya bila belum ada periode aktif).
