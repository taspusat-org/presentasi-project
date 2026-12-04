# Presentasi Hub (Next.js)

Portal modern berbasis **Next.js (App Router)** dan **Tailwind CSS** untuk menampilkan file presentasi `.html` dalam tampilan kartu (card) modern dengan pratinjau langsung (*live preview*), mode layar penuh, cetak/PDF, serta siap deploy ke **Vercel**.

## Fitur Utama
- **Auto-Discovery File HTML**: Semua file `.html` di folder root maupun `public/presentations/` otomatis disinkronkan saat `npm run dev` / `npm run build` dan langsung muncul sebagai kartu.
- **Tampilan Kartu Modern**: Desain glassmorphism & bento, pratinjau HTML langsung (*live scaled preview*), badge format & jumlah slide, pencarian (`/`), filter format, mode Grid/List, serta tema Gelap/Terang.
- **Interactive Viewer (`/presentasi/[slug]`)**: Mode layar penuh (*fullscreen*), pindah presentasi cepat lewat dropdown, tombol **Cetak / Simpan PDF**, salin tautan, dan mode fokus (*hide toolbar*).
- **Siap Deploy Vercel**: Semua halaman presentasi di-generate secara statis (`generateStaticParams`) dan file HTML disajikan langsung dari CDN `public/presentations/`.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

## Menambah Presentasi HTML Baru

Cukup taruh file `.html` baru di:
- Folder root proyek (`*.html`), **atau**
- Folder `public/presentations/`

Saat dijalankan lokal (`npm run dev`) atau di-build di Vercel (`npm run build`), skrip `scripts/sync-presentations.mjs` otomatis menyalin file baru dan menampilkan kartunya di halaman utama.

## Deploy ke Vercel & Proteksi Token

1. Push proyek ini ke repository GitHub / GitLab / Bitbucket.
2. Buka [vercel.com/new](https://vercel.com/new) dan import repository tersebut.
3. **(Opsional — Batasi Akses & Expired Token)** Masuk ke **Settings → Environment Variables** di Vercel, lalu tambahkan:
   - **Token dengan tanggal expired (WIB):** `ACCESS_TOKEN` = `tas-rahasia@2026-12-31` *(berlaku sampai 31 Des 2026 23:59 WIB)* atau spesifik jam `tas-rahasia@2026-12-31T18:00`.
   - **Banyak token dengan expired berbeda:** `ACCESS_TOKENS` = `klien-a@2026-12-10,direksi@2026-12-31T18:00,internal-abadi`
   - **Durasi sesi browser (opsional):** `ACCESS_SESSION_HOURS` = `24` *(default 7 hari; otomatis terpotong jika tanggal expired token lebih dekat)*
   - *(Saat login/bagikan magic link, cukup gunakan bagian token sebelum `@`, misal `klien-a`.)*
4. Biarkan pengaturan default Next.js (`Build Command: npm run build`, `Output Directory: .next`), lalu klik **Deploy** / **Redeploy**.

### Cara Membagikan Akses ke Orang Tertentu
- **Via Halaman Token (`/akses`)**: Berikan link web dan kode token-nya; setelah login, sesi tersimpan aman di cookie HTTP-only selama 7 hari.
- **Via Magic Link**: Tambahkan `?token=KODE_RAHASIA` di akhir URL (contoh: `https://nama-web.vercel.app/?token=token-direksi` atau langsung ke presentasi `https://nama-web.vercel.app/presentasi/alur-tas-emkl?token=token-direksi`). Token otomatis divalidasi, disimpan ke cookie, dan dibersihkan dari URL.
- **Mencabut Akses**: Ubah atau hapus token di Environment Variables Vercel lalu **Redeploy** — seluruh sesi lama otomatis langsung tidak berlaku.
