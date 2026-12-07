<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

class Schedule extends Model
{
    /** Jeda bersih-bersih studio antar jadwal (menit). */
    public const CLEANING_BUFFER_MINUTES = 15;

    protected $fillable = ['film_id', 'studio_id', 'start_time', 'end_time', 'price'];

    protected $hidden = ['created_at', 'updated_at'];

    protected function casts(): array
    {
        return [
            'start_time' => 'datetime',
            'end_time' => 'datetime',
            'price' => 'float',
        ];
    }

    public function film(): BelongsTo
    {
        return $this->belongsTo(Film::class)->withTrashed();
    }

    public function studio(): BelongsTo
    {
        return $this->belongsTo(Studio::class);
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    public function bookingSeats(): HasMany
    {
        return $this->hasMany(BookingSeat::class);
    }

    public function scopeUpcoming(Builder $query): Builder
    {
        return $query->where('start_time', '>', now());
    }

    /**
     * Cari jadwal lain di studio yang sama yang bentrok dengan rentang waktu ini
     * (memperhitungkan jeda bersih-bersih).
     */
    public static function findConflict(int $studioId, Carbon $start, Carbon $end, ?int $ignoreId = null): ?self
    {
        $buffer = self::CLEANING_BUFFER_MINUTES;

        return self::query()
            ->with('film:id,title')
            ->where('studio_id', $studioId)
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->where('start_time', '<', $end->copy()->addMinutes($buffer))
            ->where('end_time', '>', $start->copy()->subMinutes($buffer))
            ->first();
    }

    public function hasPaidBookings(): bool
    {
        return $this->bookings()->where('status', Booking::STATUS_PAID)->exists();
    }
}
