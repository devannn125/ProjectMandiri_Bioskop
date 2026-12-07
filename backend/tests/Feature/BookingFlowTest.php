<?php

namespace Tests\Feature;

use App\Mail\TicketPaidMail;
use App\Models\Booking;
use App\Models\Cinema;
use App\Models\Film;
use App\Models\Schedule;
use App\Models\Studio;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BookingFlowTest extends TestCase
{
    use RefreshDatabase;

    private Schedule $schedule;

    protected function setUp(): void
    {
        parent::setUp();

        $cinema = Cinema::create(['name' => 'Bioskop Uji', 'city' => 'Yogyakarta', 'address' => 'Jl. Uji 1']);
        $studio = Studio::create(['cinema_id' => $cinema->id, 'name' => 'Studio 1']);
        $studio->generateSeats(2, 5); // A1–A5, B1–B5

        $film = Film::create([
            'title' => 'Film Uji', 'slug' => 'film-uji', 'synopsis' => 'Sinopsis', 'duration_minutes' => 100,
            'age_rating' => 'SU', 'release_date' => today(), 'status' => 'now_showing',
        ]);

        $this->schedule = Schedule::create([
            'film_id' => $film->id, 'studio_id' => $studio->id, 'price' => 40000,
            'start_time' => now()->addDay()->setTime(19, 0), 'end_time' => now()->addDay()->setTime(20, 40),
        ]);
    }

    private function seatIds(int $count): array
    {
        return $this->schedule->studio->seats()->limit($count)->pluck('id')->all();
    }

    public function test_user_can_book_seats_and_pay_with_simulator(): void
    {
        Mail::fake();
        Sanctum::actingAs($user = User::factory()->create());

        $res = $this->postJson('/api/bookings', ['schedule_id' => $this->schedule->id, 'seat_ids' => $this->seatIds(2)])
            ->assertCreated()
            ->assertJsonPath('status', 'pending')
            ->assertJsonPath('total_price', 80000);

        $code = $res->json('booking_code');

        // Kursi langsung terkunci
        $seats = $this->getJson("/api/schedules/{$this->schedule->id}/seats")->json('seats');
        $this->assertSame(['locked', 'locked'], array_column(array_slice($seats, 0, 2), 'status'));

        // Harus memilih metode dulu
        $this->postJson("/api/payments/{$code}/simulate", ['result' => 'success'])->assertUnprocessable();

        $this->postJson("/api/payments/{$code}/method", ['payment_type' => 'virtual_account'])
            ->assertOk()
            ->assertJsonPath('payment_type', 'virtual_account');

        $this->postJson("/api/payments/{$code}/simulate", ['result' => 'success'])
            ->assertOk()
            ->assertJsonPath('booking.status', 'paid');

        $seats = $this->getJson("/api/schedules/{$this->schedule->id}/seats")->json('seats');
        $this->assertSame(['booked', 'booked'], array_column(array_slice($seats, 0, 2), 'status'));

        Mail::assertQueued(TicketPaidMail::class, fn ($mail) => $mail->hasTo($user->email));
    }

    public function test_same_seat_cannot_be_booked_twice(): void
    {
        $seats = $this->seatIds(1);

        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/bookings', ['schedule_id' => $this->schedule->id, 'seat_ids' => $seats])->assertCreated();

        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/bookings', ['schedule_id' => $this->schedule->id, 'seat_ids' => $seats])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('seat_ids');

        $this->assertSame(1, Booking::count());
    }

    public function test_failed_payment_can_be_retried(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $code = $this->postJson('/api/bookings', ['schedule_id' => $this->schedule->id, 'seat_ids' => $this->seatIds(1)])->json('booking_code');

        $this->postJson("/api/payments/{$code}/method", ['payment_type' => 'qris']);
        $this->postJson("/api/payments/{$code}/simulate", ['result' => 'failed'])->assertJsonPath('booking.status', 'pending');

        // Percobaan baru dibuat otomatis, pilih metode lagi lalu bayar
        $this->postJson("/api/payments/{$code}/method", ['payment_type' => 'ewallet']);
        $this->postJson("/api/payments/{$code}/simulate", ['result' => 'success'])->assertJsonPath('booking.status', 'paid');

        $this->assertSame(2, Booking::first()->payments()->count());
    }

    public function test_expired_booking_releases_seats_and_cannot_be_paid(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $code = $this->postJson('/api/bookings', ['schedule_id' => $this->schedule->id, 'seat_ids' => $this->seatIds(1)])->json('booking_code');
        $this->postJson("/api/payments/{$code}/method", ['payment_type' => 'qris']);

        $this->travel(11)->minutes();
        $this->artisan('bookings:expire')->assertSuccessful();

        $this->assertSame('expired', Booking::first()->status);
        $this->assertSame('available', $this->getJson("/api/schedules/{$this->schedule->id}/seats")->json('seats.0.status'));
        $this->postJson("/api/payments/{$code}/simulate", ['result' => 'success'])->assertUnprocessable();
    }

    public function test_user_cannot_access_other_users_booking(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $code = $this->postJson('/api/bookings', ['schedule_id' => $this->schedule->id, 'seat_ids' => $this->seatIds(1)])->json('booking_code');

        Sanctum::actingAs(User::factory()->create());
        $this->getJson("/api/bookings/{$code}")->assertNotFound();
        $this->postJson("/api/payments/{$code}/simulate", ['result' => 'success'])->assertNotFound();
    }

    public function test_review_requires_watching_the_film(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/films/film-uji/reviews', ['rating' => 5, 'content' => 'Film yang sangat bagus dan menghibur sekali.'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('content');
    }

    public function test_admin_routes_are_forbidden_for_regular_users(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/admin/dashboard')->assertForbidden();
    }

    public function test_admin_cannot_create_overlapping_schedule(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $start = $this->schedule->start_time->copy()->addMinutes(110); // selesai 20:40 + jeda 15 menit → bentrok
        $this->postJson('/api/admin/schedules', [
            'film_id' => $this->schedule->film_id,
            'studio_id' => $this->schedule->studio_id,
            'start_time' => $start->format('Y-m-d H:i'),
            'price' => 40000,
        ])->assertUnprocessable()->assertJsonValidationErrors('start_time');

        $this->postJson('/api/admin/schedules', [
            'film_id' => $this->schedule->film_id,
            'studio_id' => $this->schedule->studio_id,
            'start_time' => $start->addMinutes(10)->format('Y-m-d H:i'), // 21:00 → aman
            'price' => 40000,
        ])->assertCreated();
    }
}
