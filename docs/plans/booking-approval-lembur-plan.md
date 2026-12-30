# Rencana: Approval Booking, Booking Eksternal, dan Lembur

Status: rencana disetujui 30 Desember 2026. **Tahap 1 (fondasi) selesai**, belum di-deploy; tahap 2 dan seterusnya belum dikerjakan.

## Kondisi sekarang

- Booking ruangan langsung `confirmed` saat dibuat. Admin hanya bisa membatalkan; approval belum ada.
- Belum ada Head Department, Booking Eksternal, Lembur, nomor request booking, maupun PDF.
- Flow voucher sudah ada dan dipakai ulang: Pending → On Progress → Done.

## Keputusan klien

| Topik | Keputusan |
|-------|-----------|
| Urutan approval | Sengaja berbeda per jenis. Semua tahap wajib |
| Head Department | Dipilih user saat membuat pengajuan |
| Eksternal | Di luar kantor, tidak memakai ruangan yang terdaftar |
| Voucher Eksternal | Wajib. Booking baru terbentuk setelah voucher diisi |
| Slot ruangan | Terkunci selama menunggu approval, lepas bila ditolak atau dibatalkan |
| Nomor request | `INT/SED/2026/12/0001`, `EXT/...`, `LBR/...` |
| PDF | Memakai template sementara; format resmi menyusul dari klien |

## Alur

**Internal**

1. User mengisi data booking yang sudah ada.
2. User memilih Head Department, lalu submit.
3. Admin menyetujui.
4. Head Department menyetujui → booking **Dikonfirmasi**.

**Eksternal**

1. User mengisi data booking.
2. User memilih Head Department.
3. User mengisi voucher, lalu submit. Sebelum langkah ini selesai, tidak ada yang tersimpan.
4. Head Department menyetujui.
5. Admin menyetujui → booking **Dikonfirmasi**, voucher masuk **Pending**.
6. Voucher lanjut ke flow yang sudah ada (validasi, lalu penyelesaian).

**Lembur**: sama dengan Internal (Admin → Head Department), tanpa ruangan dan voucher.

Penolakan di tahap mana pun wajib disertai alasan dan langsung mengakhiri pengajuan. User membuat pengajuan baru bila ingin mengajukan lagi.

## Isi form

**Internal**: tetap seperti sekarang, ditambah Head Department.

**Eksternal**

- Judul, nama pemesan, departemen
- Nama tempat dan alamat lokasi
- Pihak yang ditemui (opsional)
- Tanggal, jam mulai, jam selesai
- Jumlah dan daftar peserta
- Tujuan, catatan (opsional)
- Head Department
- Voucher: jenis, lembar atau nominal, tanggal, rute. Field sama dengan form voucher sekarang; departemen mengikuti booking

**Lembur** (usulan)

- Nama pengaju (otomatis), departemen
- Tanggal lembur
- Jenis hari: hari kerja atau hari libur
- Jam mulai dan jam selesai; boleh melewati tengah malam. Total jam dihitung otomatis
- Lokasi kerja
- Alasan lembur
- Daftar karyawan: nama, personal number (opsional), uraian tugas. Minimal 1 orang
- Catatan (opsional)
- Head Department

Lembur lebih dari 4 jam di hari kerja memunculkan peringatan, tetapi tidak diblokir. Batas ini mengacu ke PP 35/2021 dan perlu dicocokkan dengan aturan klien. Perhitungan upah lembur tidak termasuk.

## Asumsi yang perlu dicek

1. **Pilihan Head Department**: semua user bisa dipilih, kecuali diri sendiri. Akibatnya, sistem tidak menjamin orang yang dipilih memang seorang Head.
2. **Dua orang berbeda**: satu orang tidak bisa menyetujui dua tahap pada pengajuan yang sama, meskipun ia Admin sekaligus Head. Head yang dipilih tidak bisa mengambil tahap Admin, jadi pengajuan ditolak sejak awal bila tidak ada Admin lain.
3. **Validasi voucher tetap ada**: approval booking tidak menggantikan validasi voucher oleh Admin/Sub Admin.
4. **Jatah voucher dipotong saat submit**, lalu kembali bila booking ditolak atau dibatalkan. Departemen tanpa sisa jatah tidak bisa membuat Booking Eksternal.
5. **Batas satu voucher aktif tidak berlaku untuk voucher Eksternal**. Kalau berlaku, user tidak bisa membuat booking Eksternal kedua sebelum voucher pertamanya Done.
6. **Booking lama** tetap `confirmed`, tanpa nomor request dan tanpa approval.
7. **Pemberitahuan** berupa badge angka di menu. Email dan WhatsApp tidak termasuk.

## Desain teknis

### Data

- `approval_requests`: nomor request (unik), jenis, relasi polymorphic ke pengajuan, pengaju, departemen, Head yang dipilih, status.
- `approval_steps`: urutan, peran (`admin`/`head`), status, pelaku, waktu, catatan.
- `approval_logs`: audit trail yang hanya ditambah: diajukan, disetujui, ditolak, dibatalkan; beserta pelaku dan waktunya.
- `request_number_sequences`: penghitung per jenis, departemen, dan bulan. Barisnya dikunci saat submit supaya nomor tidak kembar. Urutan mulai lagi dari 0001 tiap bulan.
- `external_bookings`, `overtime_requests`, `overtime_employees`: tabel baru.
- `bookings.status`: tambah `rejected`; `pending` yang sudah ada dipakai untuk menunggu approval.
- `voucher_requests`: tambah `external_booking_id` dan status `on_hold` (menunggu approval booking).

Eksternal memakai tabel sendiri karena `bookings.room_id` wajib, dan kalender, laporan, serta cek bentrok menganggap ruangan selalu ada.

### Aturan

- `ApprovalService` dipakai ketiga jenis. Urutan tahap ditentukan per jenis.
- Submit Eksternal menyimpan booking, approval, dan voucher dalam satu transaksi.
- Cek bentrok ruangan mengabaikan `rejected` selain `cancelled`, di `BookingController` dan `BookingAvailabilityController`.
- Head hanya bisa melihat dan memproses pengajuan yang ditujukan kepadanya, saat gilirannya.
- Booking yang jadwalnya sudah lewat tidak bisa disetujui, hanya ditolak.
- Voucher `on_hold` ikut dihitung terpakai, tetapi belum bisa divalidasi.
- Voucher Eksternal tidak bisa dibatalkan user secara terpisah; yang dibatalkan adalah booking-nya. Setelah voucher On Progress, pembatalan lewat Admin.

### Halaman

- **User**: pilih Internal/Eksternal, form Eksternal 3 langkah, Lembur Saya, detail dengan riwayat approval dan tombol PDF.
- **Persetujuan Saya**: tampil untuk user yang pernah dipilih sebagai Head.
- **Admin**: antrean approval ketiga jenis, daftar Booking Eksternal dan Lembur.
- Kalender, dashboard, dan laporan booking menampilkan status Menunggu dan Ditolak. Booking Eksternal muncul di kalender dengan penanda.

### PDF

- Paket baru: `barryvdh/laravel-dompdf`.
- Satu layout bersama untuk header dan footer, sehingga format klien cukup diganti di satu tempat.
- Isi: nomor request, detail, status, serta nama dan waktu tiap approval. Dokumen yang belum final diberi tanda **BELUM DISETUJUI**.
- Hanya bisa di-download pengaju, Head yang dipilih, dan Admin.

## Tahapan

1. **Fondasi** (selesai): tabel approval, nomor request, `ApprovalService`, audit trail, tes. Tabel Eksternal dan Lembur dibuat di tahapnya masing-masing.
2. **Internal**: pilih Head, antrean Admin dan Head, status baru di semua halaman booking.
3. **Eksternal**: form 3 langkah, voucher `on_hold`, pembatalan, laporan voucher.
4. **Lembur**: form, daftar, approval.
5. **PDF**: template sementara untuk ketiga jenis.
6. **Penutup**: panduan pemakaian, checklist UAT, seluruh tes dijalankan.

Push ke `development` otomatis ter-deploy, jadi push dilakukan per tahap yang sudah lolos tes. Mulai tahap 2, booking baru tidak lagi langsung terkonfirmasi.

## Dibutuhkan dari klien

- Logo, header, dan footer PDF
- Persetujuan field form Lembur
