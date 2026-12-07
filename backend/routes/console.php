<?php

use App\Services\BookingService;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('bookings:expire', function (BookingService $bookings) {
    $count = $bookings->expireStale();
    $this->info("{$count} booking kedaluwarsa, kursinya sudah dilepas.");
})->purpose('Ubah booking pending yang lewat batas waktu menjadi expired dan lepaskan kursinya');

// Jalankan dengan: php artisan schedule:work
Schedule::command('bookings:expire')->everyMinute();
