# Website Bioskop Terintegrasi (BioskopOnline)

## Overview
Aplikasi web yang menyediakan layanan lengkap bagi pemirsa dan pemilik bioskop, termasuk penjualan tiket, penayangan jadwal film, ulasan film, dan sistem pembayaran online. Dengan antarmuka pengguna yang intuitif dan backend yang kuat, platform ini bertujuan untuk meningkatkan kepuasan pelanggan dan memudahkan manajemen bioskop.

## Tujuan & Metrik Sukses
1. **Tingkat Konversi Penjualan** – 30% dari pengunjung situs menghasilkan pembelian tiket dalam 3 bulan pertama.
2. **Pengalaman Pengguna (Time to Purchase)** – 80% transaksi selesai dalam kurang dari 60 detik sejak memulai proses pembelian.
3. **Ketersediaan Layanan** – 99,5% uptime untuk halaman utama dan sistem pembayaran dalam 6 bulan pertama.

*Asumsi: Target konversi dan waktu transaksi didasarkan pada industri ticketing online.*

## Target Pengguna & Persona
### Persona 1 – “Pemirsa Santai”
- **Peran**: Pengguna individual yang mencari film terbaru, memesan tiket secara online.
- **Kebutuhan Utama**: Menemukan film favorit, melihat jadwal, dan membeli tiket dengan cepat.
- **Pain Point**: Proses checkout yang rumit, kurangnya informasi detail film.

### Persona 2 – “Manajer Bioskop”
- **Peran**: Pihak pengelola bioskop yang mengelola jadwal, film, dan laporan penjualan.
- **Kebutuhan Utama**: Mengatur jadwal film, melihat laporan penjualan, mengelola data film.
- **Pain Point**: Dashboard yang tidak terintegrasi, sulit memonitor penjualan real-time.

*Asumsi: Pada MVP hanya ada satu peran admin yang dapat mengelola semua bioskop (belum ada pembagian admin per cabang).*

## Tech Stack
| Lapisan | Teknologi | Keterangan |
|---------|-----------|------------|
| Frontend | React 19 + Vite | SPA untuk pemirsa dan dashboard admin (route `/admin`). |
| Routing & Data Fetching | React Router, Axios, TanStack Query | Caching data API, loading/error state. |
| UI & Styling | Tailwind CSS | Responsif, open-source. |
| Grafik Laporan | Recharts | Grafik penjualan di dashboard admin. |
| Backend | Laravel 12+ (PHP 8.2+) | REST API (JSON). |
| Otentikasi | Laravel Sanctum | Token API + middleware role (`user`, `admin`). |
| Database | MySQL 8.0+ | Diakses melalui Eloquent ORM, skema via migration. |
| Queue & Scheduler | Laravel Queue (driver database/Redis) + Task Scheduler | Kirim email, kedaluwarsa booking, reminder jadwal. |
| Email | Laravel Mail (SMTP; Mailtrap saat development) | Email konfirmasi tiket & reminder. |
| Pembayaran | Payment Simulator internal (`PAYMENT_DRIVER=simulator`) | Meniru alur payment gateway (QRIS, Virtual Account, e-wallet, Kartu Kredit) tanpa uang sungguhan. Midtrans Sandbox opsional (`PAYMENT_DRIVER=midtrans`). |
| File Storage | Laravel Storage (lokal / S3) | Poster film. |
| Deployment | Docker, CI/CD GitHub Actions | Deploy ke cloud (AWS/GCP). |

## Scope
### In Scope (MVP)
- Halaman depan berisi daftar film dan jadwal.
- Sistem pencarian dan filter film.
- Pembelian tiket (booking) dengan pemilihan kursi dan **pembayaran online tersimulasi** (QRIS/Virtual Account/e-wallet/Kartu Kredit).
- E-ticket berisi kode booking dan QR code, serta riwayat tiket pengguna.
- Penayangan review film dan rating.
- Dashboard admin (CRUD bioskop, studio & kursi, film, jadwal, moderasi review, laporan penjualan).
- Otentikasi pengguna (login/register) dan admin.

### Out of Scope
- Integrasi sistem loyalty program.
- Layanan streaming online atau DRM.
- Sistem rekomendasi berbasis machine learning.
- Multi‑platform (native mobile apps) di luar web responsif.
- Pembatalan tiket & refund oleh pengguna.
- Check-in/scan QR tiket di lokasi bioskop.
- Penjualan makanan & minuman (F&B).
- Transaksi dengan uang sungguhan (integrasi payment gateway mode Production).

## Requirements
### Fungsional
| No | Kebutuhan |
|----|-----------|
| 1 | Registrasi / Login pengguna dan admin. |
| 2 | Pencarian film berdasarkan judul, genre, rating. |
| 3 | Menampilkan jadwal film per hari dan per bioskop. |
| 4 | Pemesanan tiket (pilih film, jadwal, kursi) dengan penguncian kursi sementara. |
| 5 | Pembayaran tersimulasi melalui Payment Simulator internal (pilih metode, bayar/gagal, kedaluwarsa), dirancang agar dapat diganti payment gateway sungguhan. |
| 6 | Penayangan review film dan sistem rating. |
| 7 | Dashboard admin: CRUD bioskop, studio, kursi, film, jadwal, moderasi review, laporan. |
| 8 | Email konfirmasi tiket & notifikasi (reminder) jadwal tayang. |
| 9 | Riwayat pemesanan dan e-ticket (kode booking + QR code) untuk pengguna. |
| 10 | Log aktivitas admin. |

### Non‑Fungsional
| No | Aspek | Spesifikasi |
|----|-------|-------------|
| 1 | Keamanan | TLS 1.3, hashing password (bcrypt, bawaan Laravel), validasi input via Form Request, rate limiting login & API, mitigasi OWASP Top‑10. Simulator pembayaran tidak meminta/menyimpan data kartu asli dan hanya dapat dipanggil oleh pemilik booking. |
| 2 | Performa | Waktu respons halaman utama < 2 detik, waktu checkout < 60 detik, hasil pencarian < 3 detik. |
| 3 | Ketersediaan | 99,5% uptime, backup database MySQL harian. |
| 4 | Skalabilitas | Aplikasi dikemas dengan Docker, backend stateless sehingga dapat di-scale horizontal; Kubernetes opsional setelah MVP. |
| 5 | Kompatibilitas | Responsif (desktop, tablet, mobile), minimum lebar layar 360 px. |
| 6 | Aksesibilitas | Mematuhi WCAG 2.1 Level AA. |

*Asumsi: Infrastruktur cloud (AWS/GCP) tersedia.*

## Core Features
### 1. Search & Browse Film
- **Deskripsi**: Pengguna dapat mencari film berdasarkan judul, genre, atau rating.
- **User story**: Sebagai pemirsa, saya ingin mencari film favorit saya sehingga saya dapat menonton film tersebut.
- **Acceptance criteria**:
  1. Hasil pencarian relevan dan tertampilkan dalam 3 detik.
  2. Fitur filter (genre, rating rata-rata, rating usia) dapat digabungkan.
  3. Klik film menampilkan detail (sinopsis, durasi, genre, rating usia, rating rata-rata, trailer, jadwal).
  4. Film dibagi menjadi "Sedang Tayang" dan "Segera Tayang".

### 2. Ticket Booking & Checkout
- **Deskripsi**: Pemirsa memilih film, jadwal, dan kursi, lalu memproses pembayaran.
- **User story**: Sebagai pemirsa, saya ingin membeli tiket secara online supaya saya tidak harus antri di bioskop.
- **Acceptance criteria**:
  1. Denah kursi menampilkan status real-time (tersedia/terkunci/terisi).
  2. Pengguna dapat memilih 1–6 kursi dalam satu pemesanan.
  3. Kursi yang dipilih dikunci selama 10 menit; jika belum dibayar, booking otomatis berstatus `expired` dan kursi dilepas.
  4. Dua pengguna tidak bisa memesan kursi yang sama pada jadwal yang sama (dijamin oleh unique constraint di database).
  5. Checkout selesai dalam 60 detik.
  6. Pengguna memilih metode pembayaran (QRIS, Virtual Account, e-wallet, Kartu Kredit) di halaman Payment Simulator.
  7. Halaman simulator menampilkan instruksi tiruan sesuai metode (QR dummy, nomor VA dummy, dll.), sisa waktu pembayaran, serta tombol **"Bayar Sekarang"** dan **"Simulasikan Gagal"**.
  8. Pembayaran sukses → booking menjadi `paid`; gagal → pengguna dapat mencoba lagi selama booking belum kedaluwarsa.
  9. Email konfirmasi berisi e-ticket dikirim setelah pembayaran berhasil.

### 3. Review & Rating
- **Deskripsi**: Pengguna dapat menulis review dan memberi rating film.
- **User story**: Sebagai pemirsa, saya ingin menilai film supaya pemirsa lain dapat menjadikannya referensi.
- **Acceptance criteria**:
  1. Review minimal 20 karakter, maksimum 500 karakter.
  2. Rating berupa satu angka bulat 1‑5.
  3. Hanya pengguna yang memiliki tiket berstatus `paid` untuk film tersebut dan jadwalnya sudah lewat yang dapat menulis review.
  4. Satu pengguna hanya dapat menulis satu review per film (dapat diedit/dihapus).
  5. Review disimpan di database dan tampil di halaman film; rating rata-rata film diperbarui.

### 4. Admin Dashboard – Film Management
- **Deskripsi**: Admin dapat menambah, edit, hapus film serta mengatur metadata.
- **User story**: Sebagai manajer bioskop, saya ingin menambah film baru ke sistem.
- **Acceptance criteria**:
  1. CRUD film berfungsi tanpa error.
  2. Validasi form (judul unik, durasi > 0, poster berformat JPG/PNG maks. 2 MB).
  3. Film yang sudah memiliki jadwal tidak dapat dihapus permanen (soft delete).
  4. Log aktivitas admin tercatat.

### 5. Admin Dashboard – Schedule Management
- **Deskripsi**: Admin dapat mengatur jadwal tayang film di setiap studio bioskop.
- **User story**: Sebagai manajer bioskop, saya ingin mengatur jadwal tayang agar tidak overlap.
- **Acceptance criteria**:
  1. Jadwal tidak boleh overlap di studio yang sama (termasuk jeda bersih-bersih 15 menit).
  2. `end_time` dihitung otomatis dari `start_time` + durasi film.
  3. Perubahan jadwal otomatis memperbarui data pemesanan yang belum dibayar (dibatalkan dan kursi dilepas).
  4. Jadwal yang sudah memiliki tiket berstatus `paid` tidak dapat dihapus.
  5. Tanggal dan jam dapat dipilih lewat picker.

### 6. Reporting & Analytics
- **Deskripsi**: Admin dapat melihat laporan penjualan, tiket terjual per film, dll.
- **User story**: Sebagai manajer bioskop, saya ingin melihat data penjualan harian untuk analisis.
- **Acceptance criteria**:
  1. Laporan dapat diexport ke CSV.
  2. Grafik penjualan diperbarui otomatis (polling setiap 60 detik).
  3. Filter laporan (tanggal, film, bioskop) berfungsi.
  4. Ringkasan: total pendapatan, jumlah tiket terjual, tingkat okupansi per jadwal.

### 7. Otentikasi & Profil Pengguna
- **Deskripsi**: Pengguna dapat mendaftar, login, logout, mengelola profil, dan mereset password.
- **User story**: Sebagai pemirsa, saya ingin memiliki akun supaya riwayat tiket saya tersimpan.
- **Acceptance criteria**:
  1. Email unik dan wajib diverifikasi sebelum dapat membeli tiket.
  2. Password minimal 8 karakter.
  3. Login dibatasi 5 percobaan per menit (rate limiting).
  4. Halaman admin hanya dapat diakses oleh pengguna dengan role `admin`.

### 8. Riwayat Pemesanan & E-Ticket
- **Deskripsi**: Pengguna dapat melihat daftar pemesanan dan membuka e-ticket.
- **User story**: Sebagai pemirsa, saya ingin melihat tiket saya kapan saja supaya bisa ditunjukkan di bioskop.
- **Acceptance criteria**:
  1. Riwayat menampilkan status booking (`pending`, `paid`, `expired`, `cancelled`).
  2. E-ticket menampilkan kode booking, QR code, film, bioskop, studio, jadwal, dan kursi.
  3. Booking `pending` dapat dilanjutkan pembayarannya selama belum kedaluwarsa.

### 9. Admin Dashboard – Bioskop, Studio & Kursi
- **Deskripsi**: Admin dapat mengelola data cabang bioskop, studio di dalamnya, dan denah kursi.
- **User story**: Sebagai manajer bioskop, saya ingin mendaftarkan studio beserta denah kursinya supaya jadwal dan pemesanan kursi bisa dibuat.
- **Acceptance criteria**:
  1. CRUD bioskop dan studio berfungsi tanpa error.
  2. Denah kursi dapat dibuat otomatis dari jumlah baris dan kolom (contoh: baris A–J, kursi 1–12).
  3. Kombinasi baris + nomor kursi unik di setiap studio.

## Use Case
### UC-1: Pembelian Tiket
**Aktor:** Pemirsa  
**Precondition:** Pengguna sudah login dengan email terverifikasi.  
**Main Flow:**
1. Pengguna memilih film dan jadwal.  
2. Sistem menampilkan denah kursi beserta statusnya.  
3. Pengguna memilih kursi yang tersedia (maks. 6) dan menekan "Checkout".  
4. Sistem membuat booking berstatus `pending`, mengunci kursi selama 10 menit, membuat data pembayaran `pending`, lalu mengarahkan pengguna ke halaman Payment Simulator.  
5. Pengguna memilih metode pembayaran dan menekan “Bayar Sekarang”.  
6. Backend memproses hasil simulasi (melalui handler yang sama dengan yang nantinya dipakai webhook gateway asli) dan mengubah pembayaran menjadi `success` serta booking menjadi `paid`.  
7. Sistem mengenerate e-ticket dan mengirim email konfirmasi melalui queue.  
**Alternate Flow:**  
- 3a. Kursi sudah diambil pengguna lain → sistem menampilkan pesan dan memperbarui denah.  
- 5a. Pengguna menekan “Simulasikan Gagal” → pembayaran berstatus `failed`, sistem menampilkan pesan error, dan pengguna dapat mencoba lagi selama booking belum kedaluwarsa.  
- 5b. Batas waktu 10 menit habis → booking menjadi `expired` dan kursi dilepas.  
**Postcondition:** Tiket terdaftar, status kursi menjadi terisi, email konfirmasi terkirim.  

### UC-2: Manajemen Film oleh Admin
**Aktor:** Admin  
**Precondition:** Admin sudah login.  
**Main Flow:**
1. Admin masuk ke dashboard “Film Management”.  
2. Admin memilih “Tambah Film”.  
3. Admin mengisi data film (judul, genre, sinopsis, rating usia, durasi, tanggal rilis, trailer).  
4. Admin mengupload poster.  
5. Admin menyimpan data.  
6. Sistem menampilkan film baru di list dan mencatat log aktivitas.  
**Alternate Flow:**  
- Jika data tidak valid, sistem menampilkan pesan error dan menolak simpan.  
**Postcondition:** Film baru tersedia untuk publik dan bisa dijadwalkan.  

### UC-3: Menulis Review Film
**Aktor:** Pemirsa  
**Precondition:** Pengguna sudah login dan memiliki tiket `paid` untuk film tersebut yang jadwalnya sudah lewat.  
**Main Flow:**
1. Pengguna membuka halaman detail film.  
2. Pengguna memilih “Tulis Review”.  
3. Pengguna memberi rating 1–5 dan menulis review (20–500 karakter).  
4. Sistem memvalidasi dan menyimpan review.  
5. Sistem menampilkan review di halaman film dan memperbarui rating rata-rata.  
**Alternate Flow:**  
- Pengguna belum menonton film → tombol “Tulis Review” tidak tersedia.  
- Pengguna sudah pernah mereview → sistem membuka form edit review.  
- Data tidak valid → sistem menampilkan pesan error.  
**Postcondition:** Review tersimpan dan tampil di halaman film.  

### UC-4: Manajemen Jadwal oleh Admin
**Aktor:** Admin  
**Precondition:** Admin sudah login; film dan studio sudah terdaftar.  
**Main Flow:**
1. Admin membuka menu “Schedule Management”.  
2. Admin memilih “Tambah Jadwal”.  
3. Admin memilih film, bioskop, studio, tanggal & jam mulai, serta harga tiket.  
4. Sistem menghitung `end_time` dan memeriksa bentrok dengan jadwal lain di studio yang sama.  
5. Sistem menyimpan jadwal dan mencatat log aktivitas.  
**Alternate Flow:**  
- Jadwal bentrok → sistem menampilkan jadwal yang bentrok dan menolak simpan.  
- Admin mengubah jadwal yang memiliki booking `pending` → booking tersebut dibatalkan dan kursi dilepas.  
- Admin menghapus jadwal yang memiliki tiket `paid` → sistem menolak.  
**Postcondition:** Jadwal baru tampil di halaman publik dan dapat dipesan.  

### UC-5: Melihat Laporan Penjualan
**Aktor:** Admin  
**Precondition:** Admin sudah login.  
**Main Flow:**
1. Admin membuka menu “Laporan”.  
2. Admin memilih filter (rentang tanggal, film, bioskop).  
3. Sistem menampilkan ringkasan pendapatan, tiket terjual, okupansi, dan grafik penjualan.  
4. Admin memilih “Export CSV”.  
5. Sistem mengunduh file CSV sesuai filter.  
**Alternate Flow:**  
- Tidak ada data pada filter → sistem menampilkan pesan “Tidak ada data”.  
**Postcondition:** Admin memperoleh data penjualan.  

### UC-6: Registrasi & Login
**Aktor:** Pemirsa, Admin  
**Precondition:** –  
**Main Flow:**
1. Pengguna membuka halaman register dan mengisi nama, email, password.  
2. Sistem menyimpan akun dengan role `user` dan mengirim email verifikasi.  
3. Pengguna mengklik link verifikasi.  
4. Pengguna login dengan email & password; sistem mengembalikan token Sanctum.  
**Alternate Flow:**  
- Email sudah terdaftar → sistem menampilkan pesan error.  
- Login gagal 5 kali dalam 1 menit → sistem memblokir sementara.  
- Lupa password → pengguna meminta link reset via email.  
**Postcondition:** Pengguna terautentikasi dan diarahkan sesuai role (beranda atau dashboard admin).  

### UC-7: Manajemen Bioskop, Studio & Kursi
**Aktor:** Admin  
**Precondition:** Admin sudah login.  
**Main Flow:**
1. Admin menambah bioskop (nama, kota, alamat).  
2. Admin menambah studio pada bioskop tersebut.  
3. Admin mengisi jumlah baris dan kursi per baris.  
4. Sistem membuat denah kursi otomatis.  
**Alternate Flow:**  
- Studio yang sudah memiliki jadwal tidak dapat dihapus.  
**Postcondition:** Studio siap digunakan untuk penjadwalan.  

```mermaid
graph LR
    Pengguna([Pemirsa]) --> UC6(("Registrasi & Login"))
    Pengguna --> UC1(("Pembelian Tiket"))
    Pengguna --> UC3(("Review Film"))
    Pengguna --> UC8(("Riwayat & E-Ticket"))
    Admin([Manajer Bioskop]) --> UC6
    Admin --> UC2(("Manajemen Film"))
    Admin --> UC4(("Manajemen Jadwal"))
    Admin --> UC5(("Laporan Penjualan"))
    Admin --> UC7(("Manajemen Bioskop & Studio"))
    UC1 -.-> Simulator([Payment Simulator])
```

## User Flow
### Pemirsa
1. **Landing** → Pilih “Browse Film”.
2. **Browse** → Filter/klik film → Detail film.
3. **Detail** → Pilih “Beli Tiket” → Pilih bioskop & jadwal → Pilih kursi → Checkout (login jika belum).
4. **Checkout** → Halaman Payment Simulator → Pilih metode pembayaran → “Bayar Sekarang” → Halaman sukses + email konfirmasi.
5. **Tiket Saya** → Buka e-ticket (kode booking + QR code).
6. **Review** → Setelah menonton, kembali ke film → Tulis review & rating.

### Admin
1. **Login** → Dashboard (ringkasan penjualan hari ini).
2. **Master Data** → Kelola bioskop, studio & kursi, genre.
3. **Film** → Tambah/edit film → Upload poster.
4. **Jadwal** → Tambah jadwal per studio → Sistem cek bentrok.
5. **Laporan** → Filter → Lihat grafik → Export CSV.

## Architecture
```mermaid
graph LR
    U["Pengguna (Browser)"] -->|HTTPS| FE["Frontend - React (Vite)"]
    FE -->|"REST API JSON + token Sanctum"| BE["Backend - Laravel"]
    BE -->|"Eloquent ORM"| DB[("MySQL 8")]
    BE -->|"PaymentGateway interface"| PS["Payment Simulator (internal)"]
    FE -->|"halaman simulasi bayar"| PS
    PS -->|"notifikasi hasil bayar"| BE
    BE -->|"dispatch job"| Q["Queue Worker"]
    Q -->|"kirim email"| MAIL["Email Service (SMTP)"]
    SCH["Laravel Scheduler"] -->|"expire booking, reminder"| BE
    BE -->|"simpan poster"| ST["File Storage (lokal/S3)"]
```

### Alur Pembayaran
```mermaid
sequenceDiagram
    participant FE as React
    participant BE as Laravel API
    participant DB as MySQL
    participant Q as Queue Worker
    FE->>BE: POST /api/bookings (schedule_id, seat_ids)
    BE->>DB: insert booking (pending) + booking_seats + payment (pending) dalam 1 transaksi
    BE-->>FE: booking_code + payment_url (/payment/{booking_code})
    FE->>FE: tampilkan halaman Payment Simulator + countdown
    FE->>BE: POST /api/payments/{booking_code}/simulate {method, result: success}
    BE->>BE: PaymentService::handleNotification()
    BE->>DB: update payment (success) & booking (paid)
    BE->>Q: dispatch SendTicketEmail
    BE-->>FE: status paid → redirect ke e-ticket
    Q-->>FE: email e-ticket ke pengguna
```

### Desain Pembayaran (Simulasi)
Karena proyek ini tidak menggunakan payment gateway sungguhan, pembayaran disimulasikan, tetapi strukturnya dibuat **sama seperti integrasi gateway asli** sehingga mudah diganti di kemudian hari.

- **Interface `PaymentGateway`** di Laravel dengan method `createTransaction(Booking)` dan `parseNotification(Request)`.
  - `SimulatorGateway` (default): membuat `gateway_order_id` sendiri, mengembalikan URL halaman simulasi.
  - `MidtransGateway` (opsional): memakai Midtrans **Sandbox** (gratis, tanpa uang sungguhan) jika ingin mencoba gateway asli.
- **Pemilihan driver** lewat `.env`: `PAYMENT_DRIVER=simulator` atau `PAYMENT_DRIVER=midtrans`.
- **`PaymentService::handleNotification()`** adalah satu-satunya tempat yang mengubah status pembayaran & booking. Endpoint simulasi dan (nanti) webhook gateway sama-sama memanggil method ini, sehingga logika kursi, e-ticket, dan email tidak perlu diubah.
- **Metode pembayaran yang disimulasikan**:

| Metode | Tampilan di simulator |
|--------|-----------------------|
| QRIS | Gambar QR dummy berisi `gateway_order_id`. |
| Virtual Account | Nomor VA dummy (mis. `8808` + 12 digit acak) + pilihan bank. |
| E-wallet | Pilihan GoPay/OVO/DANA tiruan. |
| Kartu Kredit | Hanya tombol bayar; **tidak ada input nomor kartu asli**. |

- **Hasil simulasi**: `success`, `failed`, atau `expired` (otomatis oleh scheduler setelah 10 menit).
- Halaman simulator diberi label jelas **"MODE SIMULASI – tidak ada uang yang ditransfer"**.
- Endpoint simulasi hanya aktif jika `PAYMENT_DRIVER=simulator`, wajib login, dan hanya untuk pemilik booking.

### Struktur Proyek
```
ProjectMandiri_Bioskop/
├── backend/     # Laravel (REST API, migration, queue, scheduler)
├── frontend/    # React + Vite (halaman pemirsa & dashboard admin)
├── docker-compose.yml
└── bioskop.md
```

## API Endpoints
Semua endpoint diawali `/api`. Response berformat JSON.

### Publik
| Method | Endpoint | Keterangan |
|--------|----------|------------|
| POST | `/auth/register` | Registrasi pengguna. |
| POST | `/auth/login` | Login, mengembalikan token Sanctum. |
| POST | `/auth/forgot-password` | Kirim link reset password. |
| POST | `/auth/reset-password` | Reset password. |
| GET | `/films` | Daftar film (`?search=&genre=&min_rating=&status=`). |
| GET | `/films/{slug}` | Detail film. |
| GET | `/films/{slug}/schedules` | Jadwal film (`?date=&cinema_id=`). |
| GET | `/films/{slug}/reviews` | Daftar review film. |
| GET | `/genres` | Daftar genre. |
| GET | `/cinemas` | Daftar bioskop. |
| GET | `/schedules/{id}/seats` | Denah kursi beserta status. |

### Pengguna (login)
| Method | Endpoint | Keterangan |
|--------|----------|------------|
| POST | `/auth/logout` | Logout. |
| GET / PUT | `/me` | Lihat / ubah profil. |
| POST | `/bookings` | Buat booking & kunci kursi, mengembalikan `payment_url`. |
| GET | `/payments/{code}` | Detail pembayaran (metode, nominal, sisa waktu, status). |
| POST | `/payments/{code}/method` | Pilih metode pembayaran (`payment_type`); untuk VA dibuatkan nomor VA dummy. |
| POST | `/payments/{code}/simulate` | Simulasi hasil bayar (`result`: `success`/`failed`). Hanya aktif jika `PAYMENT_DRIVER=simulator`. |
| GET | `/bookings` | Riwayat pemesanan. |
| GET | `/bookings/{code}` | Detail booking / e-ticket. |
| POST | `/bookings/{code}/cancel` | Batalkan booking `pending`. |
| POST | `/films/{slug}/reviews` | Tulis review. |
| PUT / DELETE | `/reviews/{id}` | Ubah / hapus review sendiri. |

### Admin (role `admin`, prefix `/admin`)
| Method | Endpoint | Keterangan |
|--------|----------|------------|
| GET/POST/PUT/DELETE | `/admin/cinemas` | CRUD bioskop. |
| GET/POST/PUT/DELETE | `/admin/studios` | CRUD studio (+ generate kursi). |
| GET/POST/PUT/DELETE | `/admin/genres` | CRUD genre. |
| GET/POST/PUT/DELETE | `/admin/films` | CRUD film + upload poster. |
| GET/POST/PUT/DELETE | `/admin/schedules` | CRUD jadwal (cek bentrok). |
| GET/DELETE | `/admin/reviews` | Moderasi review. |
| GET | `/admin/bookings` | Daftar semua pemesanan. |
| GET | `/admin/reports/sales` | Laporan penjualan (`?from=&to=&film_id=&cinema_id=`). |
| GET | `/admin/reports/sales/export` | Export CSV. |
| GET | `/admin/activity-logs` | Log aktivitas admin. |

## Database Schema
Database: **MySQL 8.0+**, engine InnoDB, charset `utf8mb4`. Nama tabel dan kolom mengikuti konvensi Laravel (snake_case, nama tabel jamak). Tabel bawaan Laravel (`password_reset_tokens`, `personal_access_tokens`, `jobs`, `failed_jobs`, `cache`) tidak digambarkan.

```mermaid
erDiagram
    users ||--o{ bookings : membuat
    users ||--o{ reviews : menulis
    users ||--o{ activity_logs : melakukan
    cinemas ||--o{ studios : memiliki
    studios ||--o{ seats : memiliki
    studios ||--o{ schedules : "dipakai untuk"
    films ||--o{ schedules : "tayang pada"
    films ||--o{ reviews : memiliki
    films ||--o{ film_genre : dikategorikan
    genres ||--o{ film_genre : mengelompokkan
    schedules ||--o{ bookings : "dipesan pada"
    schedules ||--o{ booking_seats : "mengunci kursi"
    bookings ||--|{ booking_seats : berisi
    seats ||--o{ booking_seats : "dipesan sebagai"
    bookings ||--o{ payments : "dibayar melalui"

    users {
        bigint id PK
        string name
        string email UK
        timestamp email_verified_at
        string password
        string phone
        enum role "user | admin"
        timestamp created_at
        timestamp updated_at
    }
    cinemas {
        bigint id PK
        string name
        string city
        string address
        timestamp created_at
        timestamp updated_at
    }
    studios {
        bigint id PK
        bigint cinema_id FK
        string name
        int capacity
        timestamp created_at
        timestamp updated_at
    }
    seats {
        bigint id PK
        bigint studio_id FK
        string row_label "A, B, C, ..."
        int seat_number
    }
    films {
        bigint id PK
        string title UK
        string slug UK
        text synopsis
        int duration_minutes
        enum age_rating "SU | 13+ | 17+ | 21+"
        date release_date
        string poster_path
        string trailer_url
        enum status "coming_soon | now_showing | ended"
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }
    genres {
        bigint id PK
        string name UK
    }
    film_genre {
        bigint film_id PK, FK
        bigint genre_id PK, FK
    }
    schedules {
        bigint id PK
        bigint film_id FK
        bigint studio_id FK
        datetime start_time
        datetime end_time
        decimal price
        timestamp created_at
        timestamp updated_at
    }
    bookings {
        bigint id PK
        string booking_code UK
        bigint user_id FK
        bigint schedule_id FK
        int seat_count
        string seat_labels "A1, A2 (riwayat)"
        decimal total_price
        enum status "pending | paid | expired | cancelled"
        datetime expires_at
        datetime paid_at
        timestamp created_at
        timestamp updated_at
    }
    booking_seats {
        bigint id PK
        bigint booking_id FK
        bigint schedule_id FK
        bigint seat_id FK
        decimal price
    }
    payments {
        bigint id PK
        bigint booking_id FK
        string driver "simulator | midtrans"
        string gateway_order_id UK
        string transaction_id
        string payment_type "qris, virtual_account, ewallet, credit_card"
        string va_number "khusus VA (dummy)"
        decimal amount
        enum status "pending | success | failed | expired"
        datetime paid_at
        json raw_response
        timestamp created_at
        timestamp updated_at
    }
    reviews {
        bigint id PK
        bigint user_id FK
        bigint film_id FK
        tinyint rating "1-5"
        text content
        timestamp created_at
        timestamp updated_at
    }
    activity_logs {
        bigint id PK
        bigint user_id FK
        string action "create, update, delete"
        string subject_type "Film, Schedule, ..."
        bigint subject_id
        string description
        json properties
        timestamp created_at
    }
```

### Constraint, Index & Aturan Bisnis
| Tabel | Constraint / Index | Tujuan |
|-------|--------------------|--------|
| `users` | UNIQUE(`email`) | Satu akun per email. |
| `seats` | UNIQUE(`studio_id`, `row_label`, `seat_number`) | Tidak ada kursi ganda di satu studio. |
| `films` | UNIQUE(`title`), UNIQUE(`slug`), soft delete | Judul unik; film yang punya riwayat tidak hilang. |
| `schedules` | INDEX(`studio_id`, `start_time`), INDEX(`film_id`, `start_time`) | Cek bentrok & query jadwal per hari cepat. |
| `bookings` | UNIQUE(`booking_code`), INDEX(`status`, `expires_at`) | Kode e-ticket unik; scheduler mencari booking kedaluwarsa. |
| `booking_seats` | **UNIQUE(`schedule_id`, `seat_id`)** | Mencegah overbooking: satu kursi hanya bisa dipesan sekali per jadwal. |
| `payments` | UNIQUE(`gateway_order_id`) | Notifikasi pembayaran idempoten: pembayaran yang sudah `success` tidak diproses dua kali. |
| `reviews` | UNIQUE(`user_id`, `film_id`), CHECK(`rating` BETWEEN 1 AND 5) | Satu review per pengguna per film. |

**Aturan bisnis yang dijalankan di backend:**
- **Penguncian kursi**: saat booking dibuat, baris `booking_seats` diinsert dalam satu transaksi database. Jika melanggar UNIQUE(`schedule_id`, `seat_id`), transaksi gagal dan pengguna diminta memilih kursi lain.
- **Kedaluwarsa booking**: scheduler berjalan setiap menit, mengubah booking `pending` yang `expires_at` < sekarang menjadi `expired` dan menghapus baris `booking_seats`-nya sehingga kursi kembali tersedia.
- **Status kursi** pada denah: *terisi* jika ada di `booking_seats` dengan booking `paid`, *terkunci* jika booking `pending`, selain itu *tersedia*.
- **Cek bentrok jadwal**: jadwal baru ditolak jika ada jadwal lain di studio yang sama dengan `start_time < end_time_baru + 15 menit` dan `end_time + 15 menit > start_time_baru`.
- **Harga**: `bookings.total_price` = jumlah `booking_seats.price`, yang diambil dari `schedules.price` saat booking dibuat.
- **Rating rata-rata film** dihitung dari `reviews` (`AVG(rating)`), dapat di-cache bila diperlukan.

## Risiko & Dependensi
### Risiko
| No | Risiko | Mitigasi |
|----|--------|----------|
| 1 | Simulasi tidak mencerminkan perilaku gateway asli | Status & alur meniru gateway umum (pending → success/failed/expired); logika dipisah lewat interface `PaymentGateway` sehingga dapat diuji dengan Midtrans Sandbox. |
| 2 | Overbooking kursi | Unique constraint `booking_seats(schedule_id, seat_id)`, penguncian kursi 10 menit, transaksi database. |
| 3 | Endpoint simulasi disalahgunakan (tiket "gratis") | Endpoint hanya aktif saat `PAYMENT_DRIVER=simulator`, wajib login, hanya pemilik booking, booking harus `pending` & belum kedaluwarsa, proses idempoten berdasarkan `gateway_order_id`. |
| 4 | Data breach | Enkripsi data sensitif, tidak ada data kartu yang disimpan, audit keamanan rutin. |
| 5 | Scalability | Backend stateless dalam container Docker, autoscaling, CDN untuk aset frontend. |
| 6 | User churn | Analisis funnel, perbaikan UX berdasarkan feedback. |

### Dependensi
- Pembayaran: tidak ada dependensi eksternal (Payment Simulator internal). Midtrans Sandbox opsional.
- Email service (SMTP; Mailtrap untuk development).
- CDN (CloudFront/Cloudflare).
- Library QR code (mis. `simplesoftwareio/simple-qrcode` di Laravel atau `qrcode.react` di React).
- API rating dan review eksternal (opsional).
- Sistem notifikasi SMS (opsional).

## Design Constraints
- Frontend menggunakan React 19 + Vite, harus responsif dengan target minimum lebar layar 360 px.
- Backend menggunakan Laravel 12+ (PHP 8.2+) dengan arsitektur REST API.
- Database menggunakan MySQL 8.0+; perubahan skema hanya melalui Laravel migration.
- Semua data transaksi harus di-backup harian.
- Penggunaan library UI harus open-source dan bebas lisensi.
- UI harus mematuhi WCAG 2.1 Level AA.
- Deploy ke cloud provider (AWS/GCP) dengan CI/CD otomatis (GitHub Actions).

*Asumsi: Infrastruktur cloud dan layanan pihak ketiga (payment, email) sudah tersedia.*

## Rencana Pengembangan (Milestone)
| Fase | Cakupan | Output |
|------|---------|--------|
| 1. Setup & Fondasi | Inisialisasi Laravel + React, Docker, migration seluruh tabel, seeder data contoh, otentikasi Sanctum. | Register/login berjalan, database siap. |
| 2. Master Data Admin | CRUD bioskop, studio & kursi, genre, film (upload poster), jadwal + cek bentrok, log aktivitas. | Dashboard admin dasar. |
| 3. Halaman Publik | Beranda, pencarian & filter, detail film, jadwal per bioskop, denah kursi. | Pengguna bisa browse film & jadwal. |
| 4. Booking & Pembayaran | Penguncian kursi, interface `PaymentGateway` + Payment Simulator, scheduler kedaluwarsa, e-ticket, email konfirmasi. | Alur beli tiket end-to-end (simulasi). |
| 5. Review & Laporan | Review & rating, laporan penjualan, grafik, export CSV, reminder jadwal. | Semua fitur MVP lengkap. |
| 6. Testing & Deploy | Feature test Laravel (PHPUnit/Pest), uji aksesibilitas, CI/CD, deploy ke cloud. | Aplikasi live. |
| 7. Opsional | Driver `MidtransGateway` dengan Midtrans Sandbox. | Pembayaran via gateway asli (tanpa uang sungguhan). |
