# ✅ UAT QUICK CHECKLIST

## 🚀 Pre-Testing Setup

- [ ] Server running: `php artisan serve`
- [ ] Database seeded with test data
- [ ] Browser cache cleared
- [ ] Test accounts ready (admin + user)

---

## 🔑 Login Credentials

**Admin:** admin@kantor.com / Secret123  
**User:** (cek di database)

---

## ✅ QUICK TEST CHECKLIST

### 🔐 **AUTHENTICATION** (5 min)
- [ ] Login admin - SUCCESS
- [ ] Login user - SUCCESS
- [ ] Login dengan password salah - ERROR SHOWN
- [ ] Logout - REDIRECT TO LOGIN
- [ ] User tidak bisa akses `/admin/*` - BLOCKED

---

### 👤 **USER FEATURES** (20 min)

#### Dashboard
- [ ] Stats cards tampil angka yang benar
- [ ] Upcoming bookings tampil (jika ada)

#### Rooms
- [ ] Daftar ruangan tampil (hanya available)
- [ ] Search ruangan berfungsi
- [ ] Klik "Booking" buka modal

#### Create Booking
- [ ] Form lengkap bisa diisi
- [ ] Validation bekerja (peserta > kapasitas = ERROR)
- [ ] Create booking SUCCESS
- [ ] Booking muncul di "My Bookings"

#### My Bookings
- [ ] Daftar booking user tampil
- [ ] Filter status berfungsi
- [ ] Detail booking bisa dibuka
- [ ] Cancel booking berfungsi

#### Calendar
- [ ] Booking muncul di tanggal yang sesuai
- [ ] Previous/Next month berfungsi
- [ ] Klik event buka detail

#### Report
- [ ] Tabel tampil dengan data lengkap (7 kolom)
- [ ] Multi-line data (peserta, item) dalam 1 cell
- [ ] Filter tanggal & status berfungsi
- [ ] Export CSV berhasil download
- [ ] CSV berisi 13 kolom data lengkap

#### Events (modul terpisah dari booking)
Panduan lengkap: [events-user-testing.md](../guides/events-user-testing.md) · UAT formal: [uat-events-user.md](uat-events-user.md)

- [ ] Menu Events tampil (user dengan akses participate/view)
- [ ] `/events` — kelas mendatang + program tersedia
- [ ] Detail event — daftar & batalkan batch (participate)
- [ ] `/events/history` — hanya sesi sudah lewat
- [ ] `/events/calendar` ≠ `/calendar` (booking saja)
- [ ] User `view` tidak bisa daftar; user `none` tanpa menu Events

---

### 👨‍💼 **ADMIN FEATURES** (30 min)

#### Admin Dashboard
- [ ] Stats cards: Total, Aktif, Belum Disiapkan, Tersedia
- [ ] Recent bookings (10 items)
- [ ] Info boxes: Hari Ini, Dikonfirmasi, Menunggu

#### Kelola User
- [ ] Daftar all users tampil
- [ ] Search & filter by role berfungsi
- [ ] Tambah user baru - SUCCESS
- [ ] Edit user - SUCCESS
- [ ] Hapus user - SUCCESS
- [ ] Tidak bisa hapus diri sendiri - ERROR

#### Kelola Ruangan
- [ ] Daftar all rooms tampil (available + maintenance)
- [ ] Tambah ruangan + upload image - SUCCESS
- [ ] Edit ruangan - SUCCESS
- [ ] Upload image > 2MB - ERROR
- [ ] Hapus ruangan - SUCCESS
- [ ] Toggle status (available ↔ maintenance) - SUCCESS

#### Semua Booking
- [ ] Tampil all bookings dari all users
- [ ] Search & filter berfungsi
- [ ] Detail booking lengkap
- [ ] Admin bisa cancel booking - SUCCESS

#### Permintaan Tambahan
- [ ] Tampil bookings dengan additional items
- [ ] Filter: Semua / Belum / Sudah Disiapkan
- [ ] **TIDAK ADA tombol action** (read-only)
- [ ] Status badge tampil dengan benar

#### Admin Calendar
- [ ] Tampil all bookings dari all users
- [ ] Filter by room berfungsi
- [ ] Previous/Next month
- [ ] Detail booking dengan user info

#### Admin Report
- [ ] Tabel 8 kolom (+ User & Email)
- [ ] Filter: tanggal, status, room
- [ ] Export CSV - 16 kolom data lengkap

---

### 📱 **RESPONSIVE** (10 min)

#### Mobile (375px)
- [ ] Navbar: hamburger menu muncul
- [ ] Sidebar: collapsible/overlay
- [ ] Stats cards: 1-2 columns
- [ ] Tables: horizontal scroll
- [ ] Forms: full width inputs
- [ ] Buttons: touch-friendly

#### Tablet (768px)
- [ ] Stats cards: 2 columns
- [ ] Room cards: 2 columns
- [ ] Tables: scrollable atau fit

#### Desktop (1920px)
- [ ] Navbar: logo kiri, user kanan (full width)
- [ ] Sidebar: always visible
- [ ] Stats cards: 4 columns
- [ ] Tables: full width

---

### 🎨 **UI/UX** (5 min)
- [ ] Loading states saat submit form
- [ ] Success message (hijau) tampil
- [ ] Error message (merah) tampil, jelas
- [ ] Hover effects pada buttons
- [ ] Modal fade-in/out smooth
- [ ] No broken images
- [ ] No console errors

---

### 🌐 **BROWSERS** (10 min)
- [ ] Chrome - WORKS
- [ ] Firefox - WORKS
- [ ] Safari - WORKS
- [ ] Edge - WORKS

---

## 🐛 CRITICAL ISSUES TO CHECK

- [ ] Data tidak muncul di dashboard → Check date format
- [ ] Kalender kosong → Check date format & data
- [ ] Form submit error → Check validation
- [ ] Image tidak tampil → Check storage link
- [ ] Role access tidak bekerja → Check middleware

---

## 📊 QUICK STATS

- **Total Test Scenarios:** 51
- **Estimated Time:** ~1.5 - 2 hours
- **Critical Tests:** 15
- **High Priority Tests:** 20
- **Medium/Low Priority:** 16

---

## ✅ SIGN-OFF

**Tested By:** ___________________  
**Date:** ___________________  
**Overall Status:** ☐ PASS ☐ FAIL  
**Ready for Production:** ☐ YES ☐ NO  

**Notes:**
_________________________________________
_________________________________________
_________________________________________

---

### 🎟️ **VOUCHER** (25 min)

Panduan lengkap: [../guides/voucher.md](../guides/voucher.md). Akun Sub Admin contoh: subadmin@kantor.com / password (SED, FPD).

#### Admin
- [ ] Kelola Departemen: tambah, edit, nonaktifkan; departemen nonaktif hilang dari form booking & request voucher
- [ ] Kelola User: buat Sub Admin dengan 1+ departemen; tanpa departemen → error
- [ ] Periode & Kuota: buat periode (hanya tanggal mulai) + nomor seri Fisik & budget Elektrik per departemen; kuota Fisik terhitung dari banyaknya nomor (boleh lebih dari 1000 nomor per departemen); tanggal mulai sama dengan periode lain → error
- [ ] Periode lama otomatis berakhir sehari sebelum periode baru dimulai
- [ ] Nomor seri dobel → error; nomor yang sudah dipakai request tidak bisa dihapus atau dipindah; budget Elektrik tidak bisa kurang dari yang terpakai
- [ ] Periode yang sudah punya request tidak bisa dihapus

#### User
- [ ] Voucher Saya: periode aktif, sisa Fisik & sisa budget Elektrik tampil
- [ ] Request Fisik (pilih jenis → departemen → jumlah lembar → nomor seri tiap lembar dari dropdown, satu tanggal) → Pending, sisa Fisik berkurang sebanyak lembarnya; nomor yang sudah dipilih di lembar lain tidak ditawarkan lagi; jumlah melebihi sisa kuota → tidak bisa diajukan
- [ ] Request Elektrik (isi nominal sendiri) → Pending, budget berkurang sebesar nominal, Nomor Request dibuat otomatis; nominal melebihi sisa budget → error
- [ ] Request jenis yang sama ke departemen yang sama selagi request sebelumnya Pending / On Progress → ditolak; setelah Done → boleh lagi; jenis lain tetap boleh
- [ ] Batalkan request Pending → status Cancel, kuota / budget kembali, boleh request ulang
- [ ] Nomor seri (dipisah koma) / Nomor Request tampil sejak diajukan; setelah divalidasi isi form penyelesaian (nominal, nomor lambung, driver, foto) → Done; Elektrik nominal otomatis = yang diajukan
- [ ] User biasa tidak bisa membuka `/admin/voucher-requests`

#### Sub Admin
- [ ] Menu Kelola Request Voucher tampil dengan badge jumlah Pending
- [ ] Hanya melihat request departemen yang dipegang
- [ ] Validasi menampilkan nomor seri dari request → On Progress; Cancel wajib alasan, nomor Fisiknya bisa dipilih lagi
- [ ] Cari request berdasarkan nomor seri; filter jenis berfungsi
- [ ] Isi form penyelesaian atas nama user → Done, tercatat "diisi oleh"
- [ ] Tidak bisa membuka Periode & Kuota / Kelola User
- [ ] Laporan Voucher & export Excel hanya berisi departemennya; tombol Atur Kartu tidak ada

#### Laporan (Admin)
- [ ] Kartu di tab Total / Jumlah / Sisa / Analisa sesuai data; Atur Kartu menyembunyikan kartu yang tidak dicentang
- [ ] Grafik garis tren (Fisik & Elektrik) per tanggal voucher; ganti angka (jumlah request / total nominal); tooltip & tabel sesuai data
- [ ] Grafik bar per departemen; ganti angka (nominal / request / Fisik / Elektrik)
- [ ] Ringkasan per departemen (Fisik, Elektrik, jumlah request, total nominal) + baris Total
- [ ] Rincian bernomor urut, pagination & pilihan per halaman
- [ ] Filter periode (termasuk Semua periode) / rentang tanggal / departemen / jenis / status berfungsi
- [ ] Export Excel mengikuti filter; sheet Ringkasan & Rincian; link foto bisa diklik
- [ ] Export Rincian (di bagian Rincian request) hanya berisi sheet Rincian, mengikuti filter, semua halaman ikut

---

**Quick Access:**
- Full UAT Doc: [uat-guide.md](uat-guide.md)
- Implementation: [../implementation.md](../implementation.md)
- Troubleshooting: [../troubleshooting/login.md](../troubleshooting/login.md)










