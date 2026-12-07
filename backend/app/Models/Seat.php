<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Seat extends Model
{
    public $timestamps = false;

    protected $fillable = ['studio_id', 'row_label', 'seat_number'];

    protected $hidden = ['studio_id', 'pivot'];

    public function studio(): BelongsTo
    {
        return $this->belongsTo(Studio::class);
    }

    public function label(): string
    {
        return $this->row_label.$this->seat_number;
    }
}
