<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Genre extends Model
{
    protected $fillable = ['name'];

    protected $hidden = ['created_at', 'updated_at', 'pivot'];

    public function films(): BelongsToMany
    {
        return $this->belongsToMany(Film::class);
    }
}
