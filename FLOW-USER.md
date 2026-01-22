# FLOW USER - RFG Group Booking Room App
## Dokumentasi Langkah-Langkah Penggunaan Aplikasi untuk User

---

## FORMAT UNTUK COPY KE EXCEL
### (Copy tabel di bawah ini ke Excel)

---

## 1. FLOW UTAMA USER

| No | Langkah | Deskripsi | Halaman/Menu | Keterangan |
|---|---|---|---|---|
| 1 | Login | Buka aplikasi di browser, masukkan email dan password | /login | Setelah login berhasil, otomatis redirect ke Dashboard |
| 2 | Dashboard | Lihat statistik booking dan booking mendatang | /dashboard | Menampilkan: Booking Saya, Aktif, Hari Ini, Ruangan Tersedia |
| 3 | Logout | Klik tombol Logout di navbar | Navbar (kanan atas) | Kembali ke halaman login |

---

## 2. FLOW BOOKING RUANGAN

| No | Langkah | Deskripsi | Halaman/Menu | Keterangan |
|---|---|---|---|---|
| 1 | Akses Daftar Ruangan | Klik menu "Daftar Ruangan" di sidebar atau tombol "Lihat Ruangan" di Dashboard | /rooms | Menampilkan semua ruangan yang tersedia |
| 2 | Cari Ruangan (Opsional) | Gunakan search bar untuk mencari ruangan berdasarkan nama atau fasilitas | /rooms | Filter real-time saat mengetik |
| 3 | Pilih Ruangan | Klik tombol "Booking" pada card ruangan yang diinginkan | /rooms | Modal form booking akan muncul |
| 4 | Isi Form Booking | Lengkapi semua field yang wajib diisi: | Modal Booking | Form muncul setelah klik tombol Booking |
| 4.1 | | - Judul Meeting (wajib) | Modal Booking | Contoh: "Weekly Meeting Marketing" |
| 4.2 | | - Nama Pemesan (wajib) | Modal Booking | Nama orang yang melakukan booking |
| 4.3 | | - Departemen (wajib) | Modal Booking | Pilih dari dropdown: Marketing, HRD, IT, Finance, Operations |
| 4.4 | | - Pilih Ruangan (wajib) | Modal Booking | Dropdown menampilkan ruangan tersedia dengan kapasitas |
| 4.5 | | - Jumlah Peserta (wajib) | Modal Booking | Harus sesuai dengan kapasitas ruangan |
| 4.6 | | - Tanggal (wajib) | Modal Booking | Tidak boleh tanggal masa lalu |
| 4.7 | | - Jam Mulai (wajib) | Modal Booking | Format: HH:mm (contoh: 09:00) |
| 4.8 | | - Jam Selesai (wajib) | Modal Booking | Harus setelah jam mulai |
| 4.9 | | - Daftar Peserta (wajib) | Modal Booking | Satu nama per baris |
| 4.10 | | - Additional Items (opsional) | Modal Booking | Bisa tambah multiple items |
| 4.11 | | - Remark/Catatan (opsional) | Modal Booking | Catatan tambahan |
| 5 | Validasi Form | Sistem akan validasi: | Modal Booking | Validasi real-time |
| 5.1 | | - Kapasitas ruangan vs jumlah peserta | Modal Booking | Jika melebihi, muncul error |
| 5.2 | | - Konflik waktu dengan booking lain | Modal Booking | Cek otomatis sebelum submit |
| 5.3 | | - Tanggal tidak boleh masa lalu | Modal Booking | Validasi tanggal |
| 5.4 | | - Waktu selesai > waktu mulai | Modal Booking | Validasi waktu |
| 6 | Submit Booking | Klik tombol "Buat Booking" | Modal Booking | Booking langsung dikonfirmasi (auto-confirm) |
| 7 | Konfirmasi | Setelah submit berhasil, redirect ke halaman "Booking Saya" | /my-bookings | Muncul notifikasi sukses |

---

## 3. FLOW MELIHAT BOOKING SAYA

| No | Langkah | Deskripsi | Halaman/Menu | Keterangan |
|---|---|---|---|---|
| 1 | Akses Booking Saya | Klik menu "Booking Saya" di sidebar | /my-bookings | Menampilkan semua booking user |
| 2 | Filter Status (Opsional) | Gunakan filter untuk melihat booking berdasarkan status: | /my-bookings | Filter di bagian atas halaman |
| 2.1 | | - Semua | /my-bookings | Menampilkan semua booking |
| 2.2 | | - Aktif | /my-bookings | Hanya booking dengan status confirmed |
| 2.3 | | - Dibatalkan | /my-bookings | Hanya booking yang dibatalkan |
| 2.4 | | - Selesai | /my-bookings | Hanya booking yang sudah selesai |
| 3 | Lihat Detail Booking | Klik tombol "Detail" pada booking yang ingin dilihat | /my-bookings | Modal detail akan muncul |
| 3.1 | | Informasi yang ditampilkan: | Modal Detail | |
| 3.1.1 | | - Ruangan | Modal Detail | Nama ruangan |
| 3.1.2 | | - Judul | Modal Detail | Judul meeting |
| 3.1.3 | | - Deskripsi | Modal Detail | Deskripsi meeting |
| 3.1.4 | | - Tanggal | Modal Detail | Format Indonesia (contoh: 12 Januari 2026) |
| 3.1.5 | | - Waktu | Modal Detail | Format: HH:mm - HH:mm |
| 3.1.6 | | - Peserta | Modal Detail | Daftar peserta |
| 3.1.7 | | - Tujuan | Modal Detail | Tujuan meeting |
| 3.1.8 | | - Item Tambahan | Modal Detail | Jika ada, menampilkan item dan status persiapan |
| 4 | Tutup Detail | Klik tombol "X" atau area di luar modal | Modal Detail | Modal tertutup |

---

## 4. FLOW MEMBATALKAN BOOKING

| No | Langkah | Deskripsi | Halaman/Menu | Keterangan |
|---|---|---|---|---|
| 1 | Akses Booking Saya | Klik menu "Booking Saya" di sidebar | /my-bookings | |
| 2 | Pilih Booking | Cari booking yang ingin dibatalkan | /my-bookings | Hanya booking dengan status "Aktif" yang bisa dibatalkan |
| 3 | Klik Tombol Batal | Klik tombol "Batal" pada booking yang dipilih | /my-bookings | Tombol hanya muncul untuk booking aktif |
| 4 | Konfirmasi Pembatalan | Dialog konfirmasi akan muncul | Dialog Konfirmasi | Menampilkan detail booking |
| 5 | Konfirmasi | Klik "Ya, Batalkan" untuk membatalkan | Dialog Konfirmasi | Atau klik "Tidak" untuk membatalkan aksi |
| 6 | Hasil | Booking berhasil dibatalkan, status berubah menjadi "Dibatalkan" | /my-bookings | Muncul notifikasi sukses |

---

## 5. FLOW MELIHAT KALENDER

| No | Langkah | Deskripsi | Halaman/Menu | Keterangan |
|---|---|---|---|---|
| 1 | Akses Kalender | Klik menu "Kalender" di sidebar atau tombol "Lihat Kalender" di Dashboard | /calendar | Menampilkan kalender bulanan |
| 2 | Navigasi Bulan | Gunakan tombol panah kiri/kanan untuk pindah bulan | /calendar | Di bagian atas kalender |
| 3 | Lihat Booking | Booking ditampilkan sebagai event di tanggal yang sesuai | /calendar | Event berwarna sesuai status |
| 3.1 | | - Hijau: Dikonfirmasi/Menunggu | /calendar | Status confirmed atau pending |
| 3.2 | | - Merah: Dibatalkan | /calendar | Status cancelled |
| 3.3 | | - Biru: Selesai | /calendar | Status completed |
| 4 | Klik Event | Klik pada event booking untuk melihat detail | /calendar | Modal detail akan muncul |
| 5 | Klik Tanggal | Klik pada tanggal kosong untuk membuat booking baru | /calendar | Modal placeholder muncul (belum diimplementasi) |

---

## 6. FLOW MELIHAT LAPORAN

| No | Langkah | Deskripsi | Halaman/Menu | Keterangan |
|---|---|---|---|---|
| 1 | Akses Laporan | Klik menu "Laporan" di sidebar | /report | Menampilkan laporan booking user |
| 2 | Lihat Statistik | Di bagian atas, lihat summary statistik: | /report | |
| 2.1 | | - Total Booking | /report | Jumlah semua booking |
| 2.2 | | - Dikonfirmasi | /report | Booking yang dikonfirmasi |
| 2.3 | | - Selesai | /report | Booking yang sudah selesai |
| 2.4 | | - Dibatalkan | /report | Booking yang dibatalkan |
| 3 | Filter Laporan (Opsional) | Gunakan filter untuk mempersempit hasil: | /report | Filter di bagian tengah |
| 3.1 | | - Tanggal Mulai | /report | Filter dari tanggal tertentu |
| 3.2 | | - Tanggal Akhir | /report | Filter sampai tanggal tertentu |
| 3.3 | | - Status | /report | Filter berdasarkan status |
| 4 | Lihat Data | Scroll ke bawah untuk melihat tabel data booking | /report | Tabel menampilkan detail lengkap |
| 5 | Export CSV (Opsional) | Klik tombol "Export ke CSV" untuk download laporan | /report | File CSV akan terdownload |

---

## 7. MENU SIDEBAR USER

| No | Menu | Deskripsi | Route | Icon |
|---|---|---|---|---|
| 1 | Dashboard | Halaman utama dengan statistik dan booking mendatang | /dashboard | Tachometer |
| 2 | Booking Saya | Daftar semua booking yang dibuat user | /my-bookings | Calendar Alt |
| 3 | Daftar Ruangan | Lihat dan booking ruangan yang tersedia | /rooms | Door Open |
| 4 | Kalender | Kalender bulanan dengan event booking | /calendar | Calendar |
| 5 | Laporan | Laporan lengkap booking dengan filter dan export | /report | File Alt |

---

## 8. STATUS BOOKING

| Status | Deskripsi | Warna Badge | Dapat Dibatalkan? |
|---|---|---|---|
| Dikonfirmasi (Confirmed) | Booking sudah dikonfirmasi dan aktif | Hijau | Ya |
| Menunggu (Pending) | Booking menunggu konfirmasi | Kuning | Ya |
| Dibatalkan (Cancelled) | Booking sudah dibatalkan | Merah | Tidak |
| Selesai (Completed) | Booking sudah selesai | Abu-abu | Tidak |

---

## 9. VALIDASI FORM BOOKING

| Validasi | Pesan Error | Kapan Muncul |
|---|---|---|
| Ruangan tidak dipilih | "Ruangan wajib dipilih" | Jika ruangan kosong |
| Kapasitas melebihi | "Jumlah peserta melebihi kapasitas ruangan" | Jika peserta > kapasitas |
| Tanggal masa lalu | "Tanggal tidak boleh di masa lalu" | Jika tanggal < hari ini |
| Waktu tidak valid | "Waktu selesai harus setelah waktu mulai" | Jika end_time <= start_time |
| Konflik waktu | "Ruangan sudah dibooking pada waktu tersebut" | Jika ada booking lain di waktu yang sama |
| Field wajib kosong | "Field wajib diisi" | Jika field required kosong |

---

## 10. FITUR TAMBAHAN

| Fitur | Deskripsi | Lokasi |
|---|---|---|
| Additional Items | User bisa request item tambahan untuk meeting | Form Booking |
| Daftar Peserta | User wajib mengisi daftar peserta yang akan hadir | Form Booking |
| Remark/Catatan | User bisa menambahkan catatan tambahan | Form Booking |
| Real-time Search | Pencarian ruangan secara real-time | Halaman Ruangan |
| Filter Status | Filter booking berdasarkan status | Halaman Booking Saya |
| Export CSV | Download laporan dalam format CSV | Halaman Laporan |
| Responsive Design | Aplikasi bisa diakses dari mobile dan desktop | Semua Halaman |

---

## CATATAN PENTING

1. **Auto-Confirm Booking**: Booking langsung dikonfirmasi setelah dibuat, tidak perlu approval admin
2. **Validasi Konflik**: Sistem otomatis cek konflik waktu sebelum submit booking
3. **Format Tanggal**: Semua tanggal ditampilkan dalam format Indonesia (contoh: 12 Januari 2026)
4. **Kapasitas Ruangan**: Jumlah peserta tidak boleh melebihi kapasitas ruangan
5. **Pembatalan**: Hanya booking dengan status "Aktif" yang bisa dibatalkan
6. **Additional Items**: Admin akan melihat request item tambahan di halaman "Permintaan Tambahan"

---

## FORMAT COPY-PASTE KE EXCEL

### Cara Copy ke Excel:
1. Copy seluruh isi tabel di atas
2. Paste ke Excel
3. Excel akan otomatis mengenali format tabel
4. Atau gunakan "Paste Special" > "Text" jika perlu

### Format Alternatif (Tab Separated):
Copy baris di bawah ini dan paste ke Excel (Excel akan otomatis memisahkan kolom):

```
No	Langkah	Deskripsi	Halaman/Menu	Keterangan
1	Login	Buka aplikasi di browser, masukkan email dan password	/login	Setelah login berhasil, otomatis redirect ke Dashboard
2	Dashboard	Lihat statistik booking dan booking mendatang	/dashboard	Menampilkan: Booking Saya, Aktif, Hari Ini, Ruangan Tersedia
3	Logout	Klik tombol Logout di navbar	Navbar (kanan atas)	Kembali ke halaman login
```

---

**Dokumen ini dibuat untuk: RFG Group Booking Room App**
**Versi: 1.0**
**Tanggal: 2026**









