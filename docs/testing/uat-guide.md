# 📋 USER ACCEPTANCE TESTING (UAT) GUIDE
## Meeting Room Booking Application

---

## 📌 INFORMASI UAT

**Aplikasi:** Meeting Room Booking System  
**Versi:** 1.0  
**Platform:** Web Application  
**Browser yang Direkomendasikan:** Chrome, Firefox, Safari, Edge (versi terbaru)  
**Tanggal Dokumen:** 28 Desember 2025

---

## 🔑 KREDENSIAL TESTING

### **Admin Account:**
- **Email:** `admin@kantor.com`
- **Password:** `Secret123`
- **Role:** Administrator
- **Akses:** Full system access

### **User Account:**
- **Email:** (cek di database atau buat baru)
- **Password:** (sesuai yang dibuat)
- **Role:** Regular User
- **Akses:** User features only

---

## 🎯 OBJEKTIF UAT

Testing ini bertujuan untuk memvalidasi bahwa aplikasi:
1. ✅ Berfungsi sesuai requirements
2. ✅ User interface intuitif dan mudah digunakan
3. ✅ Data ditampilkan dengan benar
4. ✅ Tidak ada bug atau error critical
5. ✅ Responsif di berbagai ukuran layar
6. ✅ Performa aplikasi baik

---

## 📝 TEST SCENARIOS

---

## 1️⃣ AUTHENTICATION & AUTHORIZATION

### **TC-001: Login dengan Kredensial Valid**
**Priority:** High  
**Prerequisites:** Aplikasi sudah running

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Buka `http://localhost:8000` | Redirect ke halaman login | ☐ Pass ☐ Fail | |
| 2 | Input email: `admin@kantor.com` | Email terisi | ☐ Pass ☐ Fail | |
| 3 | Input password: `Secret123` | Password terisi (hidden) | ☐ Pass ☐ Fail | |
| 4 | Klik tombol "Login" | Redirect ke admin dashboard | ☐ Pass ☐ Fail | |
| 5 | Cek navbar | Tampil "Admin User" + badge "ADMIN" | ☐ Pass ☐ Fail | |

---

### **TC-002: Login dengan Kredensial Invalid**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Input email: `wrong@email.com` | - | ☐ Pass ☐ Fail | |
| 2 | Input password: `wrongpassword` | - | ☐ Pass ☐ Fail | |
| 3 | Klik "Login" | Error: "Email tidak terdaftar" | ☐ Pass ☐ Fail | |
| 4 | Input email yang benar tapi password salah | Error: "Password salah" | ☐ Pass ☐ Fail | |

---

### **TC-003: Logout**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Login sebagai user/admin | Dashboard tampil | ☐ Pass ☐ Fail | |
| 2 | Klik tombol "Logout" di navbar | Redirect ke login page | ☐ Pass ☐ Fail | |
| 3 | Coba akses `/dashboard` manual | Redirect ke login | ☐ Pass ☐ Fail | |

---

### **TC-004: Role-Based Access Control**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Login sebagai User | Redirect ke `/dashboard` | ☐ Pass ☐ Fail | |
| 2 | Manual akses `/admin/dashboard` | Tampil error 403 atau redirect | ☐ Pass ☐ Fail | |
| 3 | Logout, login sebagai Admin | Access `/admin/dashboard` berhasil | ☐ Pass ☐ Fail | |

---

## 2️⃣ USER DASHBOARD

### **TC-005: Dashboard Statistics**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Login sebagai user | Dashboard tampil | ☐ Pass ☐ Fail | |
| 2 | Cek Stats Card "Booking Saya" | Angka sesuai total booking user | ☐ Pass ☐ Fail | |
| 3 | Cek Stats Card "Aktif" | Angka sesuai confirmed bookings | ☐ Pass ☐ Fail | |
| 4 | Cek Stats Card "Hari Ini" | Angka sesuai booking hari ini | ☐ Pass ☐ Fail | |
| 5 | Cek Stats Card "Ruangan Tersedia" | Angka sesuai available rooms | ☐ Pass ☐ Fail | |

---

### **TC-006: Upcoming Bookings**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Scroll ke section "Booking Mendatang" | Table tampil | ☐ Pass ☐ Fail | |
| 2 | Cek data booking | Hanya booking masa depan (≥ today) | ☐ Pass ☐ Fail | |
| 3 | Cek sorting | Sorted by date ASC, time ASC | ☐ Pass ☐ Fail | |
| 4 | Cek status badge | Warna sesuai status | ☐ Pass ☐ Fail | |

---

## 3️⃣ ROOM MANAGEMENT (USER)

### **TC-007: View Available Rooms**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik menu "Ruangan" | Halaman rooms tampil | ☐ Pass ☐ Fail | |
| 2 | Cek daftar ruangan | Hanya tampil status "available" | ☐ Pass ☐ Fail | |
| 3 | Cek info ruangan | Nama, kapasitas, fasilitas tampil | ☐ Pass ☐ Fail | |
| 4 | Cek gambar ruangan | Image tampil atau placeholder | ☐ Pass ☐ Fail | |

---

### **TC-008: Search Rooms**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Di halaman Rooms, ketik di search box | - | ☐ Pass ☐ Fail | |
| 2 | Ketik nama ruangan | Filter sesuai nama | ☐ Pass ☐ Fail | |
| 3 | Ketik fasilitas (e.g., "Projector") | Filter sesuai fasilitas | ☐ Pass ☐ Fail | |
| 4 | Clear search | Semua rooms tampil kembali | ☐ Pass ☐ Fail | |

---

## 4️⃣ BOOKING MANAGEMENT (USER)

### **TC-009: Create Booking - Happy Path**
**Priority:** Critical

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik "Booking" pada room card | Modal booking terbuka | ☐ Pass ☐ Fail | |
| 2 | Isi Judul Meeting | Input accepted | ☐ Pass ☐ Fail | |
| 3 | Isi Nama Pemesan | Input accepted | ☐ Pass ☐ Fail | |
| 4 | Pilih Departemen | Dropdown berfungsi | ☐ Pass ☐ Fail | |
| 5 | Pilih Ruangan | Dropdown hanya available rooms | ☐ Pass ☐ Fail | |
| 6 | Isi Jumlah Peserta (≤ capacity) | Input accepted | ☐ Pass ☐ Fail | |
| 7 | Pilih Tanggal (future date) | Calendar berfungsi | ☐ Pass ☐ Fail | |
| 8 | Pilih Jam Mulai & Selesai | Time picker berfungsi | ☐ Pass ☐ Fail | |
| 9 | Isi Daftar Peserta | Textarea accepted | ☐ Pass ☐ Fail | |
| 10 | Tambah Additional Items (optional) | Dynamic add/remove works | ☐ Pass ☐ Fail | |
| 11 | Isi Remarks (optional) | Textarea accepted | ☐ Pass ☐ Fail | |
| 12 | Klik "Buat Booking" | Success → redirect ke My Bookings | ☐ Pass ☐ Fail | |
| 13 | Cek My Bookings | Booking baru muncul | ☐ Pass ☐ Fail | |

---

### **TC-010: Create Booking - Validation Errors**
**Priority:** High

| Test Case | Action | Expected Result | Status | Notes |
|-----------|--------|-----------------|--------|-------|
| A | Submit form kosong | Error: semua required fields | ☐ Pass ☐ Fail | |
| B | Jumlah peserta > kapasitas room | Error: "Melebihi kapasitas" | ☐ Pass ☐ Fail | |
| C | Tanggal masa lalu | Error: "Tidak boleh masa lalu" | ☐ Pass ☐ Fail | |
| D | Jam selesai ≤ jam mulai | Error: "Jam selesai harus setelah..." | ☐ Pass ☐ Fail | |
| E | Email format salah | Error: "Format email tidak valid" | ☐ Pass ☐ Fail | |

---

### **TC-011: Create Booking - Time Conflict**
**Priority:** Critical

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Buat booking Room A, 10:00-12:00 | Success | ☐ Pass ☐ Fail | |
| 2 | Coba booking Room A lagi, 11:00-13:00 | Error: "Konflik waktu booking" | ☐ Pass ☐ Fail | |
| 3 | Detail error tampil | Tampil waktu yang sudah dibooking | ☐ Pass ☐ Fail | |
| 4 | Booking Room A, 12:00-14:00 | Success (tidak overlap) | ☐ Pass ☐ Fail | |

---

### **TC-012: View My Bookings**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik menu "My Bookings" | Halaman bookings tampil | ☐ Pass ☐ Fail | |
| 2 | Cek daftar booking | Hanya booking user yang login | ☐ Pass ☐ Fail | |
| 3 | Cek sorting | Sorted by date DESC | ☐ Pass ☐ Fail | |
| 4 | Klik detail booking | Modal detail terbuka | ☐ Pass ☐ Fail | |
| 5 | Cek semua field di detail | Semua data lengkap tampil | ☐ Pass ☐ Fail | |

---

### **TC-013: Filter Bookings by Status**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik filter "Semua" | Semua booking tampil | ☐ Pass ☐ Fail | |
| 2 | Klik filter "Dikonfirmasi" | Hanya confirmed bookings | ☐ Pass ☐ Fail | |
| 3 | Klik filter "Menunggu" | Hanya pending bookings | ☐ Pass ☐ Fail | |
| 4 | Klik filter "Dibatalkan" | Hanya cancelled bookings | ☐ Pass ☐ Fail | |

---

### **TC-014: Cancel Booking**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Di My Bookings, cari booking aktif | - | ☐ Pass ☐ Fail | |
| 2 | Klik tombol "Cancel Booking" | Confirmation dialog muncul | ☐ Pass ☐ Fail | |
| 3 | Klik "Ya, Cancel" | Success message muncul | ☐ Pass ☐ Fail | |
| 4 | Cek status booking | Status berubah "Cancelled" | ☐ Pass ☐ Fail | |
| 5 | Coba cancel lagi | Error: "Sudah dibatalkan" | ☐ Pass ☐ Fail | |

---

## 5️⃣ CALENDAR VIEW (USER)

### **TC-015: View Calendar**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik menu "Kalender" | Calendar tampil | ☐ Pass ☐ Fail | |
| 2 | Cek bulan/tahun current | Tampil bulan & tahun sekarang | ☐ Pass ☐ Fail | |
| 3 | Cek booking events | Booking muncul di tanggal yang sesuai | ☐ Pass ☐ Fail | |
| 4 | Klik event booking | Modal detail terbuka | ☐ Pass ☐ Fail | |
| 5 | Klik tombol Previous Month | Pindah ke bulan sebelumnya | ☐ Pass ☐ Fail | |
| 6 | Klik tombol Next Month | Pindah ke bulan berikutnya | ☐ Pass ☐ Fail | |

---

### **TC-016: Calendar Color Coding**
**Priority:** Low

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Cek warna event confirmed/pending | Hijau (secondary) | ☐ Pass ☐ Fail | |
| 2 | Cek warna event cancelled | Merah (danger) | ☐ Pass ☐ Fail | |
| 3 | Cek warna event completed | Biru (primary) | ☐ Pass ☐ Fail | |

---

## 6️⃣ REPORT (USER)

### **TC-017: View Report**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik menu "Laporan" | Halaman report tampil | ☐ Pass ☐ Fail | |
| 2 | Cek summary statistics | 4 stats cards tampil dengan angka benar | ☐ Pass ☐ Fail | |
| 3 | Cek tabel data | Semua booking tampil lengkap | ☐ Pass ☐ Fail | |
| 4 | Cek kolom tabel | 7 kolom: Tanggal, Waktu, Ruangan, Judul & Detail, Peserta, Item Tambahan, Status | ☐ Pass ☐ Fail | |
| 5 | Cek multi-line data | Peserta & item tampil dalam satu cell | ☐ Pass ☐ Fail | |

---

### **TC-018: Filter Report**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Pilih Start Date | Date picker berfungsi | ☐ Pass ☐ Fail | |
| 2 | Pilih End Date | Filter by range bekerja | ☐ Pass ☐ Fail | |
| 3 | Pilih Status | Filter by status bekerja | ☐ Pass ☐ Fail | |
| 4 | Clear filter | Semua data tampil kembali | ☐ Pass ☐ Fail | |

---

### **TC-019: Export Report to CSV**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik "Export ke CSV" | File CSV terdownload | ☐ Pass ☐ Fail | |
| 2 | Buka file CSV | Data lengkap (13 kolom) | ☐ Pass ☐ Fail | |
| 3 | Cek encoding | UTF-8 support (karakter Indonesia) | ☐ Pass ☐ Fail | |
| 4 | Cek multi-line data | Daftar peserta & item dalam format pipe-separated | ☐ Pass ☐ Fail | |

---

## 7️⃣ ADMIN DASHBOARD

### **TC-020: Admin Dashboard Statistics**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Login sebagai admin | Admin dashboard tampil | ☐ Pass ☐ Fail | |
| 2 | Cek Stats Card "Total Booking" | Angka sesuai semua booking | ☐ Pass ☐ Fail | |
| 3 | Cek Stats Card "Booking Aktif" | Angka sesuai active bookings | ☐ Pass ☐ Fail | |
| 4 | Cek Stats Card "Belum Disiapkan" | Angka sesuai unprepared items | ☐ Pass ☐ Fail | |
| 5 | Cek Stats Card "Ruangan Tersedia" | Angka sesuai available rooms | ☐ Pass ☐ Fail | |
| 6 | Cek Info Boxes | 3 boxes: Hari Ini, Dikonfirmasi, Menunggu | ☐ Pass ☐ Fail | |

---

### **TC-021: Recent Bookings (Admin)**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Scroll ke "Booking Terbaru" | Table tampil | ☐ Pass ☐ Fail | |
| 2 | Cek data | Semua booking dari semua user | ☐ Pass ☐ Fail | |
| 3 | Cek sorting | Sorted by created_at DESC | ☐ Pass ☐ Fail | |
| 4 | Cek limit | Max 10 bookings | ☐ Pass ☐ Fail | |

---

## 8️⃣ USER MANAGEMENT (ADMIN)

### **TC-022: View All Users**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik menu "Kelola User" | Halaman users tampil | ☐ Pass ☐ Fail | |
| 2 | Cek daftar users | Semua users tampil | ☐ Pass ☐ Fail | |
| 3 | Cek kolom: ID, Nama, Email, Role, Aksi | 5 kolom tampil | ☐ Pass ☐ Fail | |
| 4 | Cek role badge | Admin = orange, User = blue | ☐ Pass ☐ Fail | |

---

### **TC-023: Search & Filter Users**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Ketik di search box | Filter by name/email | ☐ Pass ☐ Fail | |
| 2 | Klik filter "Admin" | Hanya admin users | ☐ Pass ☐ Fail | |
| 3 | Klik filter "User" | Hanya regular users | ☐ Pass ☐ Fail | |
| 4 | Klik filter "Semua" | All users tampil | ☐ Pass ☐ Fail | |

---

### **TC-024: Create New User**
**Priority:** Critical

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik "Tambah User" | Modal terbuka | ☐ Pass ☐ Fail | |
| 2 | Isi Nama Lengkap | Input accepted | ☐ Pass ☐ Fail | |
| 3 | Isi Email (valid & unique) | Input accepted | ☐ Pass ☐ Fail | |
| 4 | Isi Password (min 8 char) | Input accepted, hidden | ☐ Pass ☐ Fail | |
| 5 | Isi Konfirmasi Password (match) | Input accepted | ☐ Pass ☐ Fail | |
| 6 | Pilih Role (Admin/User) | Dropdown berfungsi | ☐ Pass ☐ Fail | |
| 7 | Klik "Simpan User" | Success, modal close, user baru muncul | ☐ Pass ☐ Fail | |

---

### **TC-025: Create User - Validation**
**Priority:** High

| Test Case | Action | Expected Result | Status | Notes |
|-----------|--------|-----------------|--------|-------|
| A | Email sudah terdaftar | Error: "Email sudah digunakan" | ☐ Pass ☐ Fail | |
| B | Password < 8 karakter | Error: "Password minimal 8 karakter" | ☐ Pass ☐ Fail | |
| C | Konfirmasi password tidak match | Error: "Password tidak cocok" | ☐ Pass ☐ Fail | |
| D | Email format invalid | Error: "Format email tidak valid" | ☐ Pass ☐ Fail | |

---

### **TC-026: Edit User**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik "Edit" pada user | Modal edit terbuka | ☐ Pass ☐ Fail | |
| 2 | Data user ter-populate | Nama, email, role ter-isi | ☐ Pass ☐ Fail | |
| 3 | Ubah nama | Input accepted | ☐ Pass ☐ Fail | |
| 4 | Ubah role | Dropdown berfungsi | ☐ Pass ☐ Fail | |
| 5 | Kosongkan password fields | Password tidak diubah (optional update) | ☐ Pass ☐ Fail | |
| 6 | Klik "Simpan Perubahan" | Success, data terupdate | ☐ Pass ☐ Fail | |

---

### **TC-027: Delete User**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik "Hapus" pada user | Confirmation dialog muncul | ☐ Pass ☐ Fail | |
| 2 | Klik "Batal" | Dialog close, user tidak dihapus | ☐ Pass ☐ Fail | |
| 3 | Klik "Hapus" lagi, klik "Ya, Hapus" | Success, user dihapus | ☐ Pass ☐ Fail | |
| 4 | Coba hapus diri sendiri (admin login) | Error: "Tidak dapat hapus sendiri" | ☐ Pass ☐ Fail | |

---

## 9️⃣ ROOM MANAGEMENT (ADMIN)

### **TC-028: View All Rooms**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik menu "Kelola Ruangan" | Halaman rooms tampil | ☐ Pass ☐ Fail | |
| 2 | Cek daftar rooms | Semua rooms tampil (available & maintenance) | ☐ Pass ☐ Fail | |
| 3 | Cek card info | Nama, kapasitas, fasilitas, status, image | ☐ Pass ☐ Fail | |
| 4 | Cek status badge | Available = hijau, Maintenance = merah | ☐ Pass ☐ Fail | |

---

### **TC-029: Create New Room**
**Priority:** Critical

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik "Tambah Ruangan" | Modal terbuka | ☐ Pass ☐ Fail | |
| 2 | Isi Nama Ruangan | Input accepted | ☐ Pass ☐ Fail | |
| 3 | Isi Kapasitas (number) | Input accepted | ☐ Pass ☐ Fail | |
| 4 | Isi Fasilitas | Textarea accepted | ☐ Pass ☐ Fail | |
| 5 | Pilih Status | Dropdown: available/maintenance | ☐ Pass ☐ Fail | |
| 6 | Upload Image (optional) | File picker, preview tampil | ☐ Pass ☐ Fail | |
| 7 | Isi Deskripsi (optional) | Textarea accepted | ☐ Pass ☐ Fail | |
| 8 | Klik "Simpan Ruangan" | Success, room baru muncul | ☐ Pass ☐ Fail | |

---

### **TC-030: Create Room - Image Validation**
**Priority:** Medium

| Test Case | Action | Expected Result | Status | Notes |
|-----------|--------|-----------------|--------|-------|
| A | Upload file non-image (.pdf) | Error: "Harus berupa gambar" | ☐ Pass ☐ Fail | |
| B | Upload image > 2MB | Error: "Max 2MB" | ☐ Pass ☐ Fail | |
| C | Upload format tidak support (.bmp) | Error: "Format tidak didukung" | ☐ Pass ☐ Fail | |
| D | Upload JPEG/PNG valid | Success, image uploaded | ☐ Pass ☐ Fail | |

---

### **TC-031: Edit Room**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik "Edit" pada room card | Modal edit terbuka | ☐ Pass ☐ Fail | |
| 2 | Data room ter-populate | Semua field ter-isi | ☐ Pass ☐ Fail | |
| 3 | Current image tampil | Preview image existing | ☐ Pass ☐ Fail | |
| 4 | Ubah nama & kapasitas | Input accepted | ☐ Pass ☐ Fail | |
| 5 | Upload new image | Old image replaced | ☐ Pass ☐ Fail | |
| 6 | Klik "Simpan Perubahan" | Success, data & image terupdate | ☐ Pass ☐ Fail | |

---

### **TC-032: Delete Room**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik "Hapus" pada room | Confirmation dialog muncul | ☐ Pass ☐ Fail | |
| 2 | Klik "Ya, Hapus" | Success, room dihapus | ☐ Pass ☐ Fail | |
| 3 | Cek image file | Image file terhapus dari storage | ☐ Pass ☐ Fail | |

---

### **TC-033: Toggle Room Status**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Room status = Available | Badge hijau | ☐ Pass ☐ Fail | |
| 2 | Klik "Toggle Status" | Status berubah → Maintenance | ☐ Pass ☐ Fail | |
| 3 | Badge color berubah | Badge merah | ☐ Pass ☐ Fail | |
| 4 | Klik lagi | Status kembali → Available | ☐ Pass ☐ Fail | |
| 5 | Cek di halaman user Rooms | Room maintenance tidak muncul | ☐ Pass ☐ Fail | |

---

## 🔟 ALL BOOKINGS (ADMIN)

### **TC-034: View All Bookings**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik menu "Semua Booking" | Halaman all bookings tampil | ☐ Pass ☐ Fail | |
| 2 | Cek daftar bookings | Semua booking dari semua user | ☐ Pass ☐ Fail | |
| 3 | Cek info user | Nama & email user tampil | ☐ Pass ☐ Fail | |
| 4 | Cek sorting | Sorted by date DESC | ☐ Pass ☐ Fail | |

---

### **TC-035: Search & Filter Bookings**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Ketik di search box | Filter by title/room/user | ☐ Pass ☐ Fail | |
| 2 | Klik filter status | Filter bekerja | ☐ Pass ☐ Fail | |
| 3 | Klik detail booking | Modal detail lengkap terbuka | ☐ Pass ☐ Fail | |

---

### **TC-036: Admin Cancel Booking**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik "Cancel Booking" pada any booking | Confirmation dialog | ☐ Pass ☐ Fail | |
| 2 | Klik "Ya, Cancel" | Booking cancelled, status update | ☐ Pass ☐ Fail | |
| 3 | Notification ke user (jika ada) | User notified (future feature) | ☐ Pass ☐ Fail | |

---

## 1️⃣1️⃣ REMARKS / PERMINTAAN TAMBAHAN (ADMIN)

### **TC-037: View Remarks**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik menu "Permintaan Tambahan" | Halaman remarks tampil | ☐ Pass ☐ Fail | |
| 2 | Cek daftar bookings | Hanya booking yang punya additional items | ☐ Pass ☐ Fail | |
| 3 | Cek info booking | User, ruangan, tanggal, waktu tampil | ☐ Pass ☐ Fail | |
| 4 | Cek list items | Item name, quantity, notes tampil | ☐ Pass ☐ Fail | |
| 5 | Cek status badge | Disiapkan (hijau) / Belum (oranye) | ☐ Pass ☐ Fail | |

---

### **TC-038: Filter Remarks**
**Priority:** Low

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik filter "Semua" | Semua remarks tampil | ☐ Pass ☐ Fail | |
| 2 | Klik filter "Belum Disiapkan" | Hanya unprepared items | ☐ Pass ☐ Fail | |
| 3 | Klik filter "Sudah Disiapkan" | Hanya prepared items | ☐ Pass ☐ Fail | |

---

### **TC-039: Remarks - Read Only**
**Priority:** Low

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Cek halaman remarks | TIDAK ADA tombol "Tandai Disiapkan" | ☐ Pass ☐ Fail | |
| 2 | Coba ubah status | Tidak ada action button | ☐ Pass ☐ Fail | |
| 3 | Hanya view information | Halaman read-only | ☐ Pass ☐ Fail | |

---

## 1️⃣2️⃣ ADMIN CALENDAR

### **TC-040: Admin Calendar View**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik menu "Kalender" (admin) | Admin calendar tampil | ☐ Pass ☐ Fail | |
| 2 | Cek events | Semua booking dari semua user | ☐ Pass ☐ Fail | |
| 3 | Klik event | Detail booking dengan user info | ☐ Pass ☐ Fail | |

---

### **TC-041: Filter Calendar by Room**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Pilih "Semua Ruangan" di dropdown | Semua booking tampil | ☐ Pass ☐ Fail | |
| 2 | Pilih specific room | Hanya booking room tersebut | ☐ Pass ☐ Fail | |
| 3 | Ganti bulan | Filter room tetap aktif | ☐ Pass ☐ Fail | |

---

## 1️⃣3️⃣ ADMIN REPORT

### **TC-042: Admin Report View**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik menu "Laporan" (admin) | Admin report tampil | ☐ Pass ☐ Fail | |
| 2 | Cek summary stats | 4 stats: Total Booking, Dikonfirmasi, Total Ruangan, Total User | ☐ Pass ☐ Fail | |
| 3 | Cek tabel data | 8 kolom: Tanggal, Waktu, Ruangan, User, Judul & Detail, Peserta, Item, Status | ☐ Pass ☐ Fail | |
| 4 | Cek user info | Nama + email tampil | ☐ Pass ☐ Fail | |

---

### **TC-043: Admin Report Filters**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Filter by date range | Bekerja | ☐ Pass ☐ Fail | |
| 2 | Filter by status | Bekerja | ☐ Pass ☐ Fail | |
| 3 | Filter by room | Bekerja | ☐ Pass ☐ Fail | |
| 4 | Kombinasi multiple filters | All filters apply | ☐ Pass ☐ Fail | |

---

### **TC-044: Admin Export CSV**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Klik "Export ke CSV" | File terdownload | ☐ Pass ☐ Fail | |
| 2 | Buka file | 16 kolom data lengkap | ☐ Pass ☐ Fail | |
| 3 | Cek user data | Email user included | ☐ Pass ☐ Fail | |
| 4 | Cek all fields | Semua data booking terexport | ☐ Pass ☐ Fail | |

---

## 1️⃣4️⃣ RESPONSIVE DESIGN

### **TC-045: Mobile View (< 768px)**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Resize browser ke 375px width | Layout responsive | ☐ Pass ☐ Fail | |
| 2 | Cek navbar | Hamburger menu muncul | ☐ Pass ☐ Fail | |
| 3 | Klik hamburger | Sidebar/menu terbuka | ☐ Pass ☐ Fail | |
| 4 | Cek stats cards | Stack vertical (1 column) | ☐ Pass ☐ Fail | |
| 5 | Cek tables | Horizontal scroll berfungsi | ☐ Pass ☐ Fail | |
| 6 | Cek forms | Input fields full width | ☐ Pass ☐ Fail | |
| 7 | Cek buttons | Touch-friendly size | ☐ Pass ☐ Fail | |

---

### **TC-046: Tablet View (768px - 1024px)**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Resize ke 768px | Layout adjusted | ☐ Pass ☐ Fail | |
| 2 | Cek stats cards | 2 columns grid | ☐ Pass ☐ Fail | |
| 3 | Cek room cards | 2 columns grid | ☐ Pass ☐ Fail | |
| 4 | Cek sidebar | Visible atau collapsible | ☐ Pass ☐ Fail | |

---

### **TC-047: Desktop View (> 1024px)**
**Priority:** High

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Resize ke 1920px | Full desktop layout | ☐ Pass ☐ Fail | |
| 2 | Cek navbar | Logo pojok kiri, user pojok kanan | ☐ Pass ☐ Fail | |
| 3 | Cek sidebar | Always visible, fixed | ☐ Pass ☐ Fail | |
| 4 | Cek stats cards | 4 columns grid | ☐ Pass ☐ Fail | |
| 5 | Cek tables | Full width, no scroll | ☐ Pass ☐ Fail | |

---

## 1️⃣5️⃣ PERFORMANCE & UX

### **TC-048: Page Load Time**
**Priority:** Medium

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Open dashboard (first load) | Load < 3 seconds | ☐ Pass ☐ Fail | |
| 2 | Navigate between pages | Page transition smooth | ☐ Pass ☐ Fail | |
| 3 | Submit form | Response < 2 seconds | ☐ Pass ☐ Fail | |

---

### **TC-049: User Experience**
**Priority:** Medium

| Area | Check | Expected Result | Status | Notes |
|------|-------|-----------------|--------|-------|
| A | Loading states | Spinner/indicator tampil saat processing | ☐ Pass ☐ Fail | |
| B | Success messages | Toast/alert hijau muncul | ☐ Pass ☐ Fail | |
| C | Error messages | Toast/alert merah, message jelas | ☐ Pass ☐ Fail | |
| D | Form validation | Real-time feedback | ☐ Pass ☐ Fail | |
| E | Button states | Disabled saat processing | ☐ Pass ☐ Fail | |
| F | Modal overlay | Background dim, focus on modal | ☐ Pass ☐ Fail | |

---

### **TC-050: Animations & Transitions**
**Priority:** Low

| Step | Action | Expected Result | Status | Notes |
|------|--------|-----------------|--------|-------|
| 1 | Hover pada button | Scale/color transition smooth | ☐ Pass ☐ Fail | |
| 2 | Open modal | Fade-in animation | ☐ Pass ☐ Fail | |
| 3 | Close modal | Fade-out animation | ☐ Pass ☐ Fail | |
| 4 | List items | Staggered fade-in | ☐ Pass ☐ Fail | |

---

## 1️⃣6️⃣ CROSS-BROWSER TESTING

### **TC-051: Browser Compatibility**
**Priority:** High

| Browser | Version | Status | Notes |
|---------|---------|--------|-------|
| Chrome | Latest | ☐ Pass ☐ Fail | |
| Firefox | Latest | ☐ Pass ☐ Fail | |
| Safari | Latest | ☐ Pass ☐ Fail | |
| Edge | Latest | ☐ Pass ☐ Fail | |
| Mobile Chrome | Latest | ☐ Pass ☐ Fail | |
| Mobile Safari | Latest | ☐ Pass ☐ Fail | |

---

## 📊 TEST SUMMARY

### **Test Execution Summary**

| Category | Total Tests | Passed | Failed | Blocked | Pass Rate |
|----------|-------------|--------|--------|---------|-----------|
| Authentication | 4 | - | - | - | - |
| User Dashboard | 2 | - | - | - | - |
| Room Management (User) | 2 | - | - | - | - |
| Booking Management | 6 | - | - | - | - |
| Calendar | 2 | - | - | - | - |
| Report (User) | 3 | - | - | - | - |
| Admin Dashboard | 2 | - | - | - | - |
| User Management | 6 | - | - | - | - |
| Room Management (Admin) | 6 | - | - | - | - |
| All Bookings | 3 | - | - | - | - |
| Remarks | 3 | - | - | - | - |
| Admin Calendar | 2 | - | - | - | - |
| Admin Report | 3 | - | - | - | - |
| Responsive Design | 3 | - | - | - | - |
| Performance & UX | 3 | - | - | - | - |
| Cross-Browser | 1 | - | - | - | - |
| **TOTAL** | **51** | **-** | **-** | **-** | **-%** |

---

## 🐛 BUG REPORT TEMPLATE

Gunakan format ini untuk melaporkan bug yang ditemukan:

```
**Bug ID:** BUG-XXX
**Severity:** Critical / High / Medium / Low
**Priority:** High / Medium / Low
**Test Case:** TC-XXX

**Environment:**
- Browser: 
- OS: 
- Screen Size: 

**Steps to Reproduce:**
1. 
2. 
3. 

**Expected Result:**


**Actual Result:**


**Screenshot/Video:**
[Attach if available]

**Additional Notes:**

```

---

## ✅ SIGN-OFF

### **Tester Information**

| Field | Value |
|-------|-------|
| Tester Name | |
| Date | |
| Signature | |

### **Approval**

| Role | Name | Date | Signature | Status |
|------|------|------|-----------|--------|
| QA Lead | | | | ☐ Approved ☐ Rejected |
| Product Owner | | | | ☐ Approved ☐ Rejected |
| Project Manager | | | | ☐ Approved ☐ Rejected |

---

## 📝 NOTES

- Testing harus dilakukan di environment yang clean (fresh database atau seeding)
- Screenshot bug/error sangat membantu untuk debugging
- Priority testing: Critical > High > Medium > Low
- Jika menemukan bug critical, stop testing dan report immediately
- UAT ini fokus pada functionality, usability, dan user experience
- Security testing (XSS, SQL Injection, etc.) dilakukan terpisah

---

## 🔗 REFERENCES

- **Application URL:** `http://localhost:8000`
- **Documentation:** [implementation.md](../implementation.md)
- **Technical Docs:** Source code comments
- **Support Contact:** [Your contact info]

---

**Document Version:** 1.0  
**Last Updated:** 28 Desember 2025  
**Next Review:** [Date]

---

✅ **END OF UAT DOCUMENT**










