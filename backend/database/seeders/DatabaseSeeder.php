<?php

namespace Database\Seeders;

use App\Models\Booking;
use App\Models\Cinema;
use App\Models\Film;
use App\Models\Genre;
use App\Models\Review;
use App\Models\Schedule;
use App\Models\Studio;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Data contoh untuk development. Semua film, bioskop, dan pengguna bersifat fiktif.
 *
 * Akun demo:
 *   admin@bioskop.test / password  (admin)
 *   user@bioskop.test  / password  (pemirsa)
 */
class DatabaseSeeder extends Seeder
{
    private const SLOTS = ['10:00', '12:30', '15:00', '17:30', '20:00'];

    public function run(): void
    {
        mt_srand(42);

        $admin = User::create(['name' => 'Admin Bioskop', 'email' => 'admin@bioskop.test', 'password' => 'password', 'role' => 'admin', 'phone' => '081200000001']);
        $demo = User::create(['name' => 'Rina Pemirsa', 'email' => 'user@bioskop.test', 'password' => 'password', 'role' => 'user', 'phone' => '081200000002']);
        $customers = User::factory(30)->create()->push($demo);

        $genres = $this->seedGenres();
        $films = $this->seedFilms($genres);
        $studios = $this->seedCinemas();
        $this->seedSchedules($films->where('status', 'now_showing')->values(), $studios);
        $this->seedBookings($customers, $demo);
        $this->seedReviews();

        $this->command?->info('Selesai. Login admin: admin@bioskop.test / password, pemirsa: user@bioskop.test / password');
    }

    private function seedGenres(): Collection
    {
        return collect(['Aksi', 'Animasi', 'Drama', 'Fiksi Ilmiah', 'Horor', 'Keluarga', 'Komedi', 'Petualangan', 'Romantis', 'Thriller'])
            ->mapWithKeys(fn ($name) => [$name => Genre::create(['name' => $name])]);
    }

    private function seedFilms(Collection $genres): Collection
    {
        $films = [
            ['Langit Jingga', ['Drama', 'Keluarga'], 118, '13+', 'now_showing', -20, ['#f97316', '#7c2d12'],
                'Sepeninggal ayahnya, Laras pulang ke kampung halaman di pesisir selatan untuk mengurus warung kopi keluarga yang hampir bangkrut. Di antara utang, kenangan, dan adik yang menjauh, ia belajar bahwa rumah bukan sekadar tempat, melainkan orang-orang yang menunggu.'],
            ['Operasi Garuda Hitam', ['Aksi', 'Thriller'], 126, '17+', 'now_showing', -12, ['#334155', '#020617'],
                'Seorang mantan anggota pasukan khusus dipanggil kembali untuk satu misi terakhir: menyelamatkan sandera di sebuah kapal kargo di Selat Malaka sebelum fajar. Masalahnya, orang yang memberinya perintah mungkin justru dalang di balik penculikan itu.'],
            ['Rumah di Lereng Bukit', ['Horor'], 102, '17+', 'now_showing', -9, ['#14532d', '#022c22'],
                'Sebuah keluarga pindah ke rumah tua peninggalan Belanda di lereng bukit yang sepi. Setiap malam Jumat, suara gamelan terdengar dari ruang bawah tanah yang terkunci rapat — padahal tidak ada seorang pun yang tahu di mana kuncinya.'],
            ['Kancil dan Kota Besar', ['Animasi', 'Keluarga', 'Komedi'], 95, 'SU', 'now_showing', -15, ['#84cc16', '#0e7490'],
                'Kancil yang cerdik tersesat ke kota metropolitan setelah menumpang truk sayur. Bersama seekor kucing jalanan dan burung gereja yang cerewet, ia harus menemukan jalan pulang sebelum hutannya digusur menjadi pusat perbelanjaan.'],
            ['Kode Biner', ['Fiksi Ilmiah', 'Thriller'], 132, '13+', 'now_showing', -5, ['#6366f1', '#1e1b4b'],
                'Tahun 2049, seorang programmer muda di Jakarta menemukan pesan tersembunyi di dalam kode kecerdasan buatan milik pemerintah. Pesan itu ditulis oleh dirinya sendiri — sepuluh tahun dari masa depan.'],
            ['Senja di Stasiun Tugu', ['Romantis', 'Drama'], 110, '13+', 'now_showing', -25, ['#ec4899', '#581c87'],
                'Dua orang asing yang selalu naik kereta terakhir dari Yogyakarta mulai bertukar cerita setiap Jumat sore. Tanpa pernah menanyakan nama, mereka saling jatuh cinta — sampai suatu hari salah satu dari mereka tidak muncul.'],
            ['Kos-Kosan Ceria', ['Komedi'], 98, '13+', 'now_showing', -3, ['#facc15', '#c2410c'],
                'Enam mahasiswa perantauan dengan sifat bertolak belakang harus bersatu ketika ibu kos mereka mengumumkan kos akan dijual. Rencana-rencana nekat untuk menggagalkan penjualan justru membawa kekacauan yang semakin besar.'],
            ['Samudra Terakhir', ['Petualangan', 'Fiksi Ilmiah'], 140, '13+', 'coming_soon', 14, ['#0ea5e9', '#082f49'],
                'Ketika permukaan laut naik dan daratan tinggal sedikit, seorang nelayan muda dan robot penyelam tuanya berlayar mencari pulau legendaris yang konon tak pernah tenggelam.'],
            ['Pendekar Gunung Lawu', ['Aksi', 'Petualangan'], 121, '17+', 'coming_soon', 28, ['#b91c1c', '#1c1917'],
                'Di masa akhir kerajaan Majapahit, seorang pendekar perempuan turun gunung untuk membalas dendam atas kehancuran padepokannya, dan menemukan bahwa musuh sebenarnya berada di dalam istana.'],
        ];

        Storage::disk('public')->makeDirectory('posters');

        return collect($films)->map(function ($f) use ($genres) {
            [$title, $genreNames, $duration, $age, $status, $releaseOffset, $colors, $synopsis] = $f;
            $slug = Str::slug($title);
            $path = "posters/{$slug}.svg";
            Storage::disk('public')->put($path, $this->posterSvg($title, implode(' • ', $genreNames), $colors));

            $film = Film::create([
                'title' => $title,
                'slug' => $slug,
                'synopsis' => $synopsis,
                'duration_minutes' => $duration,
                'age_rating' => $age,
                'release_date' => today()->addDays($releaseOffset),
                'poster_path' => $path,
                'trailer_url' => null,
                'status' => $status,
            ]);
            $film->genres()->sync($genres->only($genreNames)->pluck('id'));

            return $film;
        });
    }

    private function seedCinemas(): Collection
    {
        $cinemas = [
            ['BioskopOnline Malioboro', 'Yogyakarta', 'Jl. Malioboro No. 52, Gedong Tengen'],
            ['BioskopOnline Kemang', 'Jakarta Selatan', 'Jl. Kemang Raya No. 18, Mampang Prapatan'],
            ['BioskopOnline Dago', 'Bandung', 'Jl. Ir. H. Juanda No. 120, Coblong'],
        ];

        $studios = collect();
        foreach ($cinemas as [$name, $city, $address]) {
            $cinema = Cinema::create(compact('name', 'city', 'address'));
            foreach (['Studio 1' => [8, 10], 'Studio 2' => [7, 12]] as $studioName => [$rows, $perRow]) {
                $studio = Studio::create(['cinema_id' => $cinema->id, 'name' => $studioName]);
                $studio->generateSeats($rows, $perRow);
                $studios->push($studio->load('seats'));
            }
        }

        return $studios;
    }

    /** Jadwal 14 hari ke belakang s/d 6 hari ke depan, 5 slot per studio per hari. */
    private function seedSchedules(Collection $films, Collection $studios): void
    {
        $rows = [];
        for ($day = -14; $day <= 6; $day++) {
            $date = today()->addDays($day);
            $price = $date->isWeekend() ? 50000 : 40000;

            foreach ($studios as $s => $studio) {
                foreach (self::SLOTS as $k => $time) {
                    $film = $films[($s * 2 + $k + $day + 14) % $films->count()];
                    $start = Carbon::parse($date->toDateString().' '.$time);
                    $rows[] = [
                        'film_id' => $film->id,
                        'studio_id' => $studio->id,
                        'start_time' => $start,
                        'end_time' => $start->copy()->addMinutes($film->duration_minutes),
                        'price' => $price + ($time === '20:00' ? 5000 : 0),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ];
                }
            }
        }

        foreach (array_chunk($rows, 200) as $chunk) {
            Schedule::insert($chunk);
        }
    }

    /** Transaksi lunas untuk jadwal yang sudah lewat (data laporan) dan beberapa jadwal mendatang. */
    private function seedBookings(Collection $customers, User $demo): void
    {
        $seatsByStudio = DB::table('seats')->get()->groupBy('studio_id');
        $types = ['qris', 'virtual_account', 'ewallet', 'credit_card'];

        $schedules = Schedule::where('start_time', '<', now()->addDays(2))->orderBy('start_time')->get();

        foreach ($schedules as $schedule) {
            $isPast = $schedule->start_time->isPast();
            $occupancy = $isPast ? mt_rand(8, 55) / 100 : mt_rand(0, 25) / 100;
            $available = $seatsByStudio[$schedule->studio_id]->shuffle()->values();
            $target = (int) round($available->count() * $occupancy);

            $taken = 0;
            while ($taken < $target) {
                $n = min(mt_rand(1, 4), $target - $taken);
                $seats = $available->slice($taken, $n);
                $taken += $n;

                $user = $customers->random();
                $paidAt = $schedule->start_time->copy()->subMinutes(mt_rand(30, 60 * 24 * 3));
                if ($paidAt->isFuture()) {
                    $paidAt = now()->subMinutes(mt_rand(5, 600));
                }

                $this->insertPaidBooking($user->id, $schedule, $seats, $paidAt, $types[array_rand($types)]);
            }
        }

        // Riwayat untuk akun demo: 2 film sudah ditonton + 1 tiket mendatang
        foreach (['langit-jingga', 'kode-biner'] as $slug) {
            $schedule = Schedule::whereHas('film', fn ($q) => $q->where('slug', $slug))
                ->where('start_time', '<', now()->subDay())->latest('start_time')->first();
            $this->insertDemoBooking($demo, $schedule, $seatsByStudio, $types);
        }
        $upcoming = Schedule::whereHas('film', fn ($q) => $q->where('slug', 'operasi-garuda-hitam'))
            ->where('start_time', '>', now()->addDay())->orderBy('start_time')->first();
        $this->insertDemoBooking($demo, $upcoming, $seatsByStudio, $types);
    }

    private function insertDemoBooking(User $demo, ?Schedule $schedule, Collection $seatsByStudio, array $types): void
    {
        if (! $schedule) {
            return;
        }

        $takenIds = DB::table('booking_seats')->where('schedule_id', $schedule->id)->pluck('seat_id')->all();
        $seats = $seatsByStudio[$schedule->studio_id]->whereNotIn('id', $takenIds)->sortByDesc('row_label')->take(2);
        $paidAt = min($schedule->start_time->copy()->subHours(5), now()->subMinutes(10));

        $this->insertPaidBooking($demo->id, $schedule, $seats, Carbon::parse($paidAt), $types[0]);
    }

    private function insertPaidBooking(int $userId, Schedule $schedule, Collection $seats, Carbon $paidAt, string $type): void
    {
        $code = 'BKS-'.strtoupper(Str::random(8));
        $total = $schedule->price * $seats->count();
        $labels = $seats->sortBy(['row_label', 'seat_number'])->map(fn ($s) => $s->row_label.$s->seat_number)->implode(', ');

        $bookingId = DB::table('bookings')->insertGetId([
            'booking_code' => $code,
            'user_id' => $userId,
            'schedule_id' => $schedule->id,
            'seat_count' => $seats->count(),
            'seat_labels' => $labels,
            'total_price' => $total,
            'status' => Booking::STATUS_PAID,
            'expires_at' => $paidAt->copy()->addMinutes(5),
            'paid_at' => $paidAt,
            'created_at' => $paidAt->copy()->subMinutes(2),
            'updated_at' => $paidAt,
        ]);

        DB::table('booking_seats')->insert($seats->map(fn ($s) => [
            'booking_id' => $bookingId,
            'schedule_id' => $schedule->id,
            'seat_id' => $s->id,
            'price' => $schedule->price,
        ])->values()->all());

        DB::table('payments')->insert([
            'booking_id' => $bookingId,
            'driver' => 'simulator',
            'gateway_order_id' => 'SIM-'.$code.'-'.strtoupper(Str::random(4)),
            'transaction_id' => (string) Str::uuid(),
            'payment_type' => $type,
            'va_number' => $type === 'virtual_account' ? '8808'.mt_rand(100000000000, 999999999999) : null,
            'amount' => $total,
            'status' => 'success',
            'paid_at' => $paidAt,
            'created_at' => $paidAt->copy()->subMinutes(2),
            'updated_at' => $paidAt,
        ]);
    }

    private function seedReviews(): void
    {
        $texts = [
            5 => ['Luar biasa! Ceritanya rapi, aktingnya meyakinkan, dan musiknya bikin merinding. Wajib ditonton di bioskop.',
                'Salah satu film lokal terbaik tahun ini. Saya sampai menonton dua kali dan tetap menikmati setiap adegannya.'],
            4 => ['Filmnya bagus dan menghibur, hanya saja bagian tengahnya agak lambat. Overall tetap layak ditonton.',
                'Sinematografinya cantik sekali dan para pemainnya bermain natural. Endingnya sedikit mudah ditebak.'],
            3 => ['Cukup menghibur untuk mengisi akhir pekan, tetapi ceritanya kurang mendalam dan beberapa dialog terasa kaku.'],
            2 => ['Premisnya menarik, sayang eksekusinya kurang maksimal. Durasinya juga terasa terlalu panjang untuk cerita sesederhana ini.'],
        ];

        $watched = DB::table('bookings as b')
            ->join('schedules as s', 's.id', '=', 'b.schedule_id')
            ->where('b.status', 'paid')->where('s.start_time', '<', now())
            ->where('b.user_id', '!=', User::where('email', 'user@bioskop.test')->value('id'))
            ->select('b.user_id', 's.film_id')->distinct()->get()
            ->groupBy('film_id');

        foreach ($watched as $filmId => $pairs) {
            foreach ($pairs->shuffle()->take(mt_rand(3, 6)) as $pair) {
                $rating = [5, 5, 4, 4, 4, 3, 2][mt_rand(0, 6)];
                $options = $texts[$rating];
                Review::forceCreate([
                    'user_id' => $pair->user_id,
                    'film_id' => $filmId,
                    'rating' => $rating,
                    'content' => $options[array_rand($options)],
                    'created_at' => now()->subDays(mt_rand(0, 10))->subMinutes(mt_rand(0, 600)),
                ]);
            }
        }
    }

    /** Poster sederhana berbentuk SVG: gradien warna + judul. */
    private function posterSvg(string $title, string $genres, array $colors): string
    {
        [$from, $to] = $colors;
        $lines = explode("\n", wordwrap(mb_strtoupper($title), 11, "\n", true));
        $startY = 330 - (count($lines) - 1) * 23;
        $titleSvg = collect($lines)->map(fn ($line, $i) => sprintf(
            '<text x="40" y="%d" font-family="Helvetica, Arial, sans-serif" font-size="38" font-weight="800" fill="#fff" letter-spacing="1">%s</text>',
            $startY + $i * 46, e($line)
        ))->implode('');

        return <<<SVG
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{$from}"/>
      <stop offset="1" stop-color="{$to}"/>
    </linearGradient>
    <radialGradient id="r" cx="0.8" cy="0.15" r="0.7">
      <stop offset="0" stop-color="#fff" stop-opacity="0.35"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="400" height="600" fill="url(#g)"/>
  <rect width="400" height="600" fill="url(#r)"/>
  <circle cx="320" cy="110" r="70" fill="#fff" fill-opacity="0.12"/>
  <circle cx="320" cy="110" r="40" fill="#fff" fill-opacity="0.12"/>
  <rect x="40" y="200" width="48" height="4" fill="#fff" fill-opacity="0.8"/>
  {$titleSvg}
  <text x="40" y="530" font-family="Helvetica, Arial, sans-serif" font-size="16" fill="#fff" fill-opacity="0.85" letter-spacing="2">{$genres}</text>
  <text x="40" y="560" font-family="Helvetica, Arial, sans-serif" font-size="12" fill="#fff" fill-opacity="0.6" letter-spacing="3">BIOSKOPONLINE ORIGINAL</text>
</svg>
SVG;
    }
}
