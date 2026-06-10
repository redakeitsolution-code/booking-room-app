# Cara Membaca Dokumentasi Proyek

Semua panduan ada di folder [`docs/`](../README.md) dalam format **Markdown** (`.md`). File Markdown bisa dibaca sebagai teks biasa, tetapi lebih nyaman dengan **preview** yang merender heading, tabel, dan tautan.

---

## Platform yang direkomendasikan

### 1. Cursor / VS Code (paling praktis di komputer Anda)

1. Buka folder proyek di Cursor atau VS Code.
2. Buka file `.md` (misalnya `docs/guides/events-user-testing.md`).
3. Buka preview:
   - **Ctrl+Shift+V** (Windows/Linux) atau **Cmd+Shift+V** (macOS), atau
   - Klik ikon preview di kanan atas editor, atau
   - Command Palette → *Markdown: Open Preview*

**Kelebihan:** tidak perlu install tambahan; tautan antar file bisa diklik jika preview mendukung.

### 2. GitHub / GitLab (setelah push ke remote)

Unggah repo ke GitHub atau GitLab. File di folder `docs/` otomatis dirender sebagai halaman HTML saat dibuka di browser (contoh: `github.com/.../blob/main/docs/guides/events-user-testing.md`).

**Kelebihan:** mudah dibagikan ke tester tanpa IDE; riwayat versi jelas.

### 3. Browser + ekstensi Markdown

- Ekstensi seperti *Markdown Viewer* (Chrome/Firefox) untuk membuka file `.md` lokal.
- Atau drag-drop file ke layanan online (hindari dokumen rahasia).

### 4. Notion / Google Docs (impor)

- **Notion:** Import → Markdown → pilih file `.md`.
- **Google Docs:** tidak impor MD langsung; salin dari preview VS Code atau konversi ke DOCX dulu.

**Kelebihan:** tester non-teknis terbiasa dengan Notion/Docs.

### 5. Situs dokumentasi statis (opsional, untuk tim besar)

Jika nanti ingin situs docs terpusat, pertimbangkan:

| Tool | Catatan |
|------|---------|
| [MkDocs](https://www.mkdocs.org/) + Material theme | Cepat, config `mkdocs.yml`, deploy ke GitHub Pages |
| [Docusaurus](https://docusaurus.io/) | Lebih kaya fitur, cocok produk besar |
| [VitePress](https://vitepress.dev/) | Ringan, cocok proyek front-end |

Proyek ini **belum** menyertakan situs docs terpisah; saat ini cukup baca dari folder `docs/` atau GitHub.

---

## Dokumen Events untuk pengujian

| Peran | File |
|-------|------|
| Tester / user | [events-user-testing.md](events-user-testing.md) |
| QA / UAT formal | [../testing/uat-events-user.md](../testing/uat-events-user.md) |
| Developer / roadmap | [../plans/events-enhancement-roadmap.md](../plans/events-enhancement-roadmap.md) |

---

## Mencetak atau PDF

1. Buka preview Markdown di VS Code/Cursor.
2. **Cetak** (Ctrl+P) → *Save as PDF*, atau
3. Gunakan [Pandoc](https://pandoc.org/):  
   `pandoc docs/guides/events-user-testing.md -o events-user-testing.pdf`

---

## Indeks semua dokumen

Lihat [README.md](../README.md) di folder `docs/`.
