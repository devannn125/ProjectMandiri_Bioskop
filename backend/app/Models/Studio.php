<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Studio extends Model
{
    protected $fillable = ['cinema_id', 'name', 'capacity'];

    protected $hidden = ['created_at', 'updated_at'];

    public function cinema(): BelongsTo
    {
        return $this->belongsTo(Cinema::class);
    }

    public function seats(): HasMany
    {
        return $this->hasMany(Seat::class)->orderBy('row_label')->orderBy('seat_number');
    }

    public function schedules(): HasMany
    {
        return $this->hasMany(Schedule::class);
    }

    /**
     * Buat ulang denah kursi: baris A, B, C, ... masing-masing berisi $perRow kursi.
     */
    public function generateSeats(int $rows, int $perRow): void
    {
        $this->seats()->delete();

        $seats = [];
        for ($r = 0; $r < $rows; $r++) {
            $label = chr(ord('A') + $r);
            for ($n = 1; $n <= $perRow; $n++) {
                $seats[] = ['studio_id' => $this->id, 'row_label' => $label, 'seat_number' => $n];
            }
        }
        Seat::insert($seats);

        $this->update(['capacity' => $rows * $perRow]);
    }
}
