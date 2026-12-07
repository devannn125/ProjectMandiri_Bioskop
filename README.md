# BioskopOnline

Website pemesanan tiket bioskop: cari film, pilih kursi secara real-time, bayar (simulasi), dan dapatkan e-ticket. Dilengkapi dashboard admin untuk mengelola film, jadwal, bioskop, dan laporan penjualan.

Dokumen kebutuhan (PRD): [bioskop.md](bioskop.md)

| Bagian | Teknologi |
|--------|-----------|
| Backend | Laravel 12 (PHP 8.2), Sanctum, MySQL/MariaDB |
| Frontend | React 19 + Vite + TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, Recharts |
| Pembayaran | Payment Simulator internal (tanpa uang sungguhan) |

## Struktur

```
ProjectMandiri_Bioskop/
├── backend/    # REST API Laravel
├── frontend/   # React SPA (halaman pemirsa + /admin)
└── bioskop.md  # PRD
```

## Menjalankan di komputer lokal

Prasyarat: PHP 8.2+, Composer, Node.js 20+, MySQL/MariaDB (misalnya dari XAMPP).

### 1. Database
Jalankan MySQL (XAMPP Control Panel → Start MySQL), lalu buat database:

```sql
CREATE DATABASE bioskop_online CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend (terminal 1)

```bash
cd backend
composer install
cp .env.example .env          # sesuaikan DB_USERNAME / DB_PASSWORD bila perlu
php artisan key:generate
php artisan storage:link
php artisan migrate --seed    # membuat tabel + data contoh
php artisan serve             # http://127.0.0.1:8000
```

Opsional (terminal terpisah) — menjalankan scheduler yang mengakhiri booking kedaluwarsa setiap menit:

```bash
php artisan schedule:work
```

> Tanpa scheduler pun aplikasi tetap aman: booking kedaluwarsa juga dibersihkan otomatis setiap kali denah kursi/booking dibuka.

### 3. Frontend (terminal 2)

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

Vite meneruskan request `/api` dan `/storage` ke `http://127.0.0.1:8000`, jadi tidak perlu konfigurasi CORS.

### Akun demo

| Peran | Email | Password |
|-------|-------|----------|
| Admin | `admin@bioskop.test` | `password` |
| Pemirsa | `user@bioskop.test` | `password` |

Akun pemirsa demo sudah punya riwayat menonton sehingga bisa langsung mencoba fitur review.

## Catatan

- **Pembayaran simulasi**: pilih metode (QRIS / Virtual Account / E-Wallet / Kartu Kredit), lalu tekan **Bayar Sekarang** atau **Simulasikan Gagal**. Logika ada di `backend/app/Services/Payments` dan dapat diganti payment gateway asli melalui interface `PaymentGateway`.
- **Email** (e-ticket, reset password) tidak benar-benar dikirim: `MAIL_MAILER=log` menuliskannya ke `backend/storage/logs/laravel.log`.
- **Data contoh**: film memakai judul asli (Agak Laen, Dune, Jumbo, dll.). Bioskop, pengguna, transaksi, dan review bersifat fiktif. Reset kapan saja dengan `php artisan migrate:fresh --seed`.
- **Poster film** adalah milik pemegang hak cipta masing-masing dan **tidak disimpan di repository**. Saat `migrate --seed`, seeder mengunduhnya dari Wikipedia ke `storage/app/public/posters` (perlu koneksi internet). Jika gagal diunduh, otomatis dipakai poster SVG sederhana.

## Pengujian

```bash
# Buat database khusus test terlebih dahulu
# CREATE DATABASE bioskop_online_test;
cd backend
php artisan test
```

Test mencakup alur booking + pembayaran, anti-overbooking, pembayaran gagal & ulang, booking kedaluwarsa, hak akses, aturan review, dan jadwal bentrok.
