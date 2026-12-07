<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Booking extends Model
{
    public const STATUS_PENDING = 'pending';

    public const STATUS_PAID = 'paid';

    public const STATUS_EXPIRED = 'expired';

    public const STATUS_CANCELLED = 'cancelled';

    protected $fillable = [
        'booking_code', 'user_id', 'schedule_id', 'seat_count', 'seat_labels',
        'total_price', 'status', 'expires_at', 'paid_at',
    ];

    protected $hidden = ['updated_at', 'user_id', 'schedule_id'];

    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
            'paid_at' => 'datetime',
            'total_price' => 'float',
            'seat_count' => 'integer',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'booking_code';
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(Schedule::class);
    }

    public function bookingSeats(): HasMany
    {
        return $this->hasMany(BookingSeat::class);
    }

    public function seats(): BelongsToMany
    {
        return $this->belongsToMany(Seat::class, 'booking_seats')
            ->orderBy('row_label')->orderBy('seat_number');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    /** Percobaan pembayaran terakhir. */
    public function payment(): HasOne
    {
        return $this->hasOne(Payment::class)->latestOfMany();
    }

    public function isPending(): bool
    {
        return $this->status === self::STATUS_PENDING;
    }

    public function isPayable(): bool
    {
        return $this->isPending() && $this->expires_at->isFuture();
    }

    /** Relasi standar yang dimuat untuk ditampilkan di frontend. */
    public static function displayRelations(): array
    {
        return ['schedule.film.genres', 'schedule.studio.cinema', 'seats', 'payment'];
    }
}
