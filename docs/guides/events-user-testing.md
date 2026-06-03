# Panduan Menguji Modul Events (User / Tester)

Panduan ini untuk **penguji manual** yang ingin mencoba fitur Events tanpa perlu memahami kode. Ikuti urutan di bawah dan centang setiap langkah yang sudah berhasil.

**UAT formal (lembar Pass/Fail):** [../testing/uat-events-user.md](../testing/uat-events-user.md)

---

## Sebelum mulai

1. Pastikan aplikasi sudah jalan (biasanya `http://localhost:8000`).
2. Minta admin menyiapkan:
   - **Akun A** — bisa ikut event (akses: *Ikut event*)
   - **Akun B** — hanya lihat (akses: *Lihat saja*)
   - **Minimal 1 program event** dengan 2 kelas (batch) dan jadwal di masa depan
3. Bersihkan cache browser jika halaman tampil aneh (Ctrl+Shift+R).

**Login admin (menyiapkan data):**

| Field | Nilai |
|-------|--------|
| Email | `admin@kantor.com` |
| Password | `Secret123` |

---

## Di mana menu Events?

Setelah login sebagai user, lihat menu kiri:

- **Events** — daftar program, kelas mendatang, kalender & riwayat event  
- **Kalender** — booking ruangan (bukan event)  
- **Kelola Events** — hanya jika akun punya akses kelola (jarang untuk user biasa)

Jika **tidak ada** menu Events → akun Anda `Tidak ada akses`. Minta admin ubah kolom **Akses Events** di Kelola User.

---

## Alur 1 — Melihat program (±5 menit)

1. Klik **Events**.
2. Perhatikan dua bagian:
   - **Kelas mendatang** — kelas yang sudah Anda daftar (jika ada).
   - **Program tersedia** — program yang bisa dilihat/diikuti.
3. Pada kartu program, perhatikan label:
   - **Akan datang** — program sudah tampil, pendaftaran belum dibuka.
   - **Pendaftaran dibuka** — Anda boleh mendaftar (jika akun punya izin).
   - **Pendaftaran ditutup** — tidak menerima pendaftar baru.
4. Klik satu program → halaman **detail** berisi daftar kelas (batch), jadwal, kuota.

**Berhasil jika:** halaman terbuka tanpa error; jadwal dan nama kelas terbaca jelas.

---

## Alur 2 — Mendaftar kelas (±5 menit)

Gunakan **Akun A** (bisa ikut event).

1. Buka program dengan label **Pendaftaran dibuka**.
2. Pilih kelas (batch) yang tanggal/jamnya **belum lewat**.
3. Klik tombol untuk **mendaftar** → konfirmasi di dialog.
4. Harus muncul pesan **berhasil** (terkonfirmasi atau masuk daftar tunggu jika penuh).
5. Kembali ke **Events** → kelas tersebut muncul di **Kelas mendatang**.

**Pesan gagal yang umum:**

| Pesan | Arti singkat |
|-------|----------------|
| Event tidak tersedia untuk pendaftaran | Jendela publish belum buka atau sudah tutup |
| Sesi kelas ini sudah lewat | Pilih batch dengan jadwal mendatang |
| Anda sudah terdaftar di batch lain di event ini | Hanya satu kelas per program (kecuali admin mengizinkan) |
| Anda masih terdaftar di event lain | Selesaikan/batalkan event lain dulu (kecuali diizinkan) |
| Anda tidak memiliki izin untuk mendaftar | Akun *Lihat saja* |

---

## Alur 3 — Membatalkan pendaftaran (±3 menit)

1. Buka lagi detail program tempat Anda sudah daftar.
2. Klik **Batalkan pendaftaran** pada batch yang sama → konfirmasi.
3. Harus muncul pesan berhasil; status pendaftaran hilang.

**Berhasil jika:** Anda bisa mendaftar lagi ke batch yang sama (jika masih ada kuota dan pendaftaran dibuka).

---

## Alur 4 — Akun "lihat saja" (±3 menit)

Gunakan **Akun B**.

1. Buka **Events** dan detail program — **boleh**.
2. Pastikan **tidak bisa** menyelesaikan pendaftaran (tanpa tombol atau ditolak).

---

## Alur 5 — Riwayat & kalender (±5 menit)

### Riwayat

1. Dari halaman Events, buka **Riwayat** (`/events/history`).
2. Hanya kelas yang **sudah selesai** (waktu sesi lewat) yang muncul.

### Kalender Events

1. Buka **Kalender** dari halaman Events (`/events/calendar`).
2. Lihat jadwal per tanggal; klik item untuk melihat detail.

### Kalender booking (bukan Events)

1. Buka menu **Kalender** utama (`/calendar`).
2. Yang tampil hanya **booking ruangan**, bukan program event.

---

## Skenario lanjutan (minta admin menyiapkan data)

| Uji | Langkah singkat | Hasil yang benar |
|-----|-----------------|------------------|
| Kuota penuh | 2 user daftar batch kuota 1 | Pertama: terkonfirmasi; kedua: menunggu |
| Dua kelas, satu program | Daftar kelas 1 lalu kelas 2 | Kedua ditolak kecuali admin izinkan duplikat |
| Dua program | Daftar program 1 lalu program 2 | Program 2 ditolak jika masih aktif di program 1 |
| Setelah batal | Batal program 1, daftar program 2 | Boleh |

Detail teknis: [../plans/events-enhancement-roadmap.md](../plans/events-enhancement-roadmap.md)

---

## Cara melaporkan bug

Catat:

1. **Akun** yang dipakai (email / personal number)  
2. **URL** halaman (contoh: `/events/3`)  
3. **Langkah** persis sebelum error  
4. **Pesan** di layar (screenshot)  
5. **Waktu** kejadian  

Lampirkan ke lembar UAT: [../testing/uat-events-user.md](../testing/uat-events-user.md)

---

## Bantuan lebih lanjut

| Kebutuhan | Siapa / di mana |
|-----------|-----------------|
| Buat program & kelas | Admin → Kelola Events |
| Ubah akses user | Admin → Kelola User → Akses Events |
| Cara membaca semua dokumen | [reading-documentation.md](reading-documentation.md) |
| UAT lengkap aplikasi | [../testing/uat-guide.md](../testing/uat-guide.md) |
