# Sistem Villa Taman Kelinci

Web app statis (tanpa build step, tanpa framework, tanpa CDN) untuk operasional
harian Villa Taman Kelinci — reservasi, keuangan, leads, kalender, dan dashboard
monitoring. Di-host gratis di GitHub Pages.

- **URL live:** https://danidwidarmawan.github.io/sistem-villa-taman-kelinci/
- **Repo kode (publik):** `danidwidarmawan/sistem-villa-taman-kelinci`
- **Repo data (privat):** `danidwidarmawan/sistem-villa-taman-kelinci-data`
  (berisi `data.json` — JANGAN PERNAH dipublikasikan: berisi nama tamu,
  nomor WhatsApp, dan data keuangan.)

## Cara kerja

Aplikasi ini statis, jadi data disimpan sebagai file `data.json` di repo
privat terpisah dan disinkronkan lewat GitHub REST API dari browser:

- **Buka:** tampilkan cache lokal dulu (cepat, bisa offline), lalu sinkron di
  latar belakang.
- **Simpan:** simpan lokal dulu, lalu dorong ke GitHub (PUT contents API
  dengan `sha` terakhir). Gagal jaringan tidak pernah menghilangkan edit —
  perubahan ditandai "belum tersinkron" dan bisa dicoba lagi.
- **Konflik (409):** aplikasi TIDAK menimpa. Versi terbaru diambil, pengguna
  memilih: muat ulang versi terbaru (edit lokal dicadangkan), timpa dengan
  versi sendiri, atau tunda.

## Cara membuat token (sekali saja)

1. Buka https://github.com/settings/personal-access-tokens
   lalu klik **Generate new token**.
2. Pada **Repository access**, pilih **Only select repositories** lalu pilih
   repo `sistem-villa-taman-kelinci-data` saja.
3. Pada **Permissions → Repository permissions → Contents**, pilih
   **Read and write**, lalu generate dan salin tokennya.
4. Tempel token di layar setup aplikasi (atau Pengaturan → Koneksi).

Token hanya disimpan di `localStorage` browser perangkat itu dan tidak pernah
dikirim ke mana pun selain `api.github.com`. Jangan membagikan token atau
menulisnya ke file/repo mana pun.

Tanpa token, aplikasi tetap bisa dibuka dalam **mode demo** (data master saja,
perubahan tidak tersimpan) atau **offline** dari data tersimpan di perangkat.

## Fitur Tahap 1

- **Dashboard:** KPI bulanan (booking check-in, malam terisi, okupansi, leads,
  uang masuk/keluar terverifikasi, arus kas bersih, sisa tagihan), grafik
  monitoring 6 bulan terakhir (arus kas, okupansi, nilai booking per sumber,
  donut komposisi pemasukan — SVG murni, tanpa library), kalender mini,
  kinerja sumber lead, daftar perlu tindakan, check-in berikutnya, transaksi
  terakhir, biaya tetap & titik impas.
- **Reservasi:** tambah/ubah/hapus, hitung otomatis (malam, total, terbayar
  dari transaksi terverifikasi, sisa, status bayar), saran tarif
  peak/weekend/weekday, peringatan bentrok tanggal & kapasitas, info DP 50%
  dan jatuh tempo H-3. Biaya tambahan dirinci otomatis: extra bed
  Rp50.000/bed **per menginap** (sekali bayar, bukan per malam — keputusan
  pemilik 2026-11-13) + kamar VIP Rp850.000/kamar/malam; nilai ini diisi
  otomatis ke kolom biaya tambahan saat reservasi baru dibuat, tetap bisa
  diubah manual. Porsi extra bed tampil di daftar & form agar mudah dicatat
  sebagai transaksi "Pendapatan Extra Bed" terpisah (Rekening Katering).
  Form juga memperingatkan **bentrok turnover**: check-in di hari check-out
  booking lain (atau sebaliknya) dengan early check-in di pihak yang datang
  = bentrok keras (butuh centang konfirmasi "Saya yakin…" untuk menyimpan,
  seperti bentrok tanggal); tanpa early check-in = peringatan ringan
  (housekeeping hanya punya 12.00–14.00).
- **Keuangan:** transaksi masuk/keluar, kategori, status verifikasi,
  ringkasan per bulan, grafik pemasukan & pengeluaran per kategori,
  ekspor CSV.
- **Leads:** tambah/ubah/hapus, status & alasan kalah, badge follow-up
  terlewat, tombol "Jadikan reservasi".
- **Kalender:** tampilan bulan (terisi/kosong, peak, weekend, kapasitas),
  detail per hari, daftar reservasi bulan ini. Malam yang **terblokir**
  (besoknya ada booking dengan early check-in — tidak bisa dijual) tampil
  arsir abu-abu dengan label "Terblokir" dan alasannya di legenda/detail.
- **Pengaturan:** tarif, periode peak, harga katering, kebijakan DP,
  definisi weekend, koneksi GitHub, ekspor/impor JSON, reset ke data master,
  kamar & menu katering (baca-saja), template WhatsApp (salin teks).
  Template WA baru dari `seed.json` (mis. WA-16) otomatis ditambahkan ke
  data lama saat dimuat — hanya menambah, tidak menimpa template yang ada.

## Fitur Fase 2

- **Dua rekening terpisah dalam satu website:** pembayaran katering &
  extra bed masuk Rekening Katering & Extra Bed, pembayaran villa masuk
  Rekening Villa. Setiap transaksi ditandai rekeningnya (terisi otomatis
  dari kategori, bisa diubah); **tab Rekening** menampilkan saldo per
  rekening + total gabungan, ringkasan bulan berjalan, dan transaksi
  terakhir per rekening (dengan tautan ke Keuangan yang mengatur filter
  rekeningnya), Keuangan punya filter + subtotal per rekening, label
  rekening bisa diubah di Pengaturan. Biaya katering dipisah dua kategori: **Honor Juru
  Masak** (Irma/Nyai, dari Rekening Villa) dan **Belanja Bahan Katering**
  (dari Rekening Katering & Extra Bed).
- **Pandangan 30 hari ke depan (Dashboard):** malam terisi vs kosong,
  daftar weekend yang belum terisi, dan booking yang sudah masuk. Malam
  **terblokir** dipisahkan dari malam kosong di ringkasan ("X terisi •
  Y terblokir • Z kosong") dan di daftar weekend — malam terblokir adalah
  malam yang tidak bisa dijual karena keesokan harinya ada booking dengan
  early check-in (kasus umum: Jumat terblokir bila Sabtu terbooking early
  check-in 07.00, karena tamu Jumat baru check-out 12.00). Malam terblokir
  BUKAN malam terisi: tidak masuk hitungan okupansi, pendapatan, atau
  target. Definisi HARGA weekend (Jumat & Sabtu) tidak berubah — yang
  berubah hanya ketersediaan.
- **Target bulanan vs realisasi (Dashboard + Pengaturan):** target
  pemasukan bulanan (default Rp60.000.000) dan target okupansi (default
  33% ≈ 10 malam/bulan), masing-masing dengan progress bar dan selisih.
  Kosongkan target pemasukan untuk memakai total biaya tetap (= titik
  impas) sebagai pembanding.
- **Operasional:** Housekeeping (tugas "Siapkan villa" H-1 & "Bersihkan
  villa" saat check-out dibuat otomatis dari reservasi + tugas manual;
  tugas "Siapkan villa" menampilkan jam check-in yang disepakati bila ada,
  mis. "Check-in 21 Nov 07.00"),
  Perawatan (log + tombol "Catat sebagai pengeluaran"), Inventaris,
  Pesanan Katering (per booking, harga parsial 1x/2x/lengkap otomatis,
  info honor juru masak per event).

## Tab Rekening & tampilan dashboard baru (v1.3.0-rekening)

- **Tab Rekening** (di samping Keuangan): kartu per rekening — saldo
  (hanya transaksi Terverifikasi, perhitungan sama dengan kartu Saldo lama),
  total masuk/keluar semua waktu, ringkasan bulan berjalan (masuk/keluar/
  bersih), jumlah transaksi, dan 10 transaksi terakhir per rekening (klik
  baris untuk mengubah transaksi). Tombol "Lihat di Keuangan" di tiap kartu
  membuka Keuangan dengan filter rekening itu. Kartu saldo tidak lagi ada
  di Dashboard.
- **Layout dashboard baru:** kolom utama (~2/3: KPI hero, strip pendukung,
  grafik arus kas besar, donut + tren okupansi berdampingan, target,
  kinerja sumber lead) + rel kanan (~1/3: kalender mini, Perlu tindakan,
  outlook 30 hari). Di HP, isi rel turun ke bawah kolom utama. Semua
  komponen lama tetap ada — hanya susunannya berubah.
- **Palet multi-warna (tidak monoton):** tiap kartu KPI hero punya aksen
  sendiri (Uang Masuk tosca, Okupansi biru, Booking Check-in ungu, Sisa
  Tagihan amber); grafik: arus kas tosca/merah lembut, okupansi biru,
  donut tiap kategori beda warna, nilai booking per sumber beda warna per
  sumber; hari terisi di kalender (mini & penuh) menjadi tosca, terblokir
  tetap abu-abu, peak tetap oranye. Sidebar tetap navy, oranye tetap aksen
  merek (tombol utama, logo). Perubahan palet grafik ikut berlaku di
  halaman Keuangan karena paletnya dipakai bersama.

## Struktur file

| File | Isi |
| --- | --- |
| `index.html` | Struktur + shell SPA (navigasi hash `#/dashboard` dst) |
| `styles.css` | Seluruh styling (mobile-first, palet multi-warna tosca/biru/ungu/amber + oranye sebagai aksen merek) |
| `logic.js` | Logika hitung murni (tanpa DOM) — bisa diuji di Node |
| `charts.js` | Grafik SVG murni (arus kas, okupansi, batang horizontal) |
| `app.js` | UI + sinkronisasi GitHub API |
| `villa-logo.png` | Logo resmi Villa Taman Kelinci (dari pemilik) |
| `seed.json` | Data master (tarif, kamar, katering, template WA) — tanpa transaksi |
| `.nojekyll` | Agar GitHub Pages menyajikan file apa adanya |

## Pengembangan lokal

Tidak ada build step. Jalankan server statis apa pun dari direktori ini, misal:

```sh
python3 -m http.server 8000
```

lalu buka http://localhost:8000/.

Cek sintaks:

```sh
node --check logic.js && node --check charts.js && node --check app.js
```

## Tahap berikutnya (belum dikerjakan)

Pemasaran, Tamu & Ulasan, kalkulator Paket Segmen & Paket Peak,
Analisis Promo, edit kamar/menu katering, dan modul Template WA.
Struktur data untuk modul-modul itu sudah disiapkan di `data.json`
(`tasks`, `maintenance`, `inventory`, `marketing`, `guests`) — saat ini
masih kosong. Catatan: modul Operasional Fase 2 memakai koleksi baru
`housekeepingDone`, `housekeepingTasks`, `maintenanceLogs`,
`inventoryItems` (koleksi lama `tasks`/`maintenance`/`inventory` tidak
dipakai dan dibiarkan kosong demi kompatibilitas data lama).

## Harga & bundle 2027 (v1.53.0)

Mulai malam menginap 1 Januari 2027, saran tarif memakai paket 12 kamar
menurut tier jumlah tamu (15–20, 21–40, 41–60, 61–80 orang) dan hari
(Minggu–Kamis dan Jumat–Sabtu; tarif Jumat sama dengan Sabtu). Tarif dapat diubah di Pengaturan → Tarif 2027.

Form reservasi menghitung bundle villa + catering secara otomatis untuk semua
jenis catering (Hemat 1, Hemat 2, Paket A, Paket B, Paket C): tarif villa
sesuai tanggal dan jumlah tamu + harga catering per pax × jumlah pax.
Pembayaran villa dan catering tetap dicatat ke rekening masing-masing.

Paket Hemat multi-malam: 2 malam weekend Rp10,25jt/Rp15jt/Rp17,5jt/Rp20,75jt; Sabtu+Minggu Rp7,75jt/Rp11jt/Rp13jt/Rp15,75jt; 2 malam weekday Rp5,5jt/Rp7,25jt/Rp8,75jt/Rp10,5jt; 3 malam weekday Rp8jt/Rp10,5jt/Rp12,5jt/Rp15,25jt, masing-masing untuk tier 15–20/21–40/41–60/61–80 orang.

Template WA harga per kapasitas: WA-13 (/harga15), WA-14 (/harga21), WA-15 (/harga41), dan WA-16 (/harga61).

Check-in Minggu sebelum 14.00 memakai tarif weekend untuk malam Minggu; check-in Minggu mulai 14.00 memakai tarif Minggu–Kamis.
