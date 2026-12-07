<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;

class Film extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'title', 'slug', 'synopsis', 'duration_minutes', 'age_rating',
        'release_date', 'poster_path', 'trailer_url', 'status',
    ];

    protected $hidden = ['poster_path', 'reviews_avg_rating', 'deleted_at'];

    protected $appends = ['poster_url', 'rating_avg'];

    protected function casts(): array
    {
        return [
            'release_date' => 'date:Y-m-d',
            'duration_minutes' => 'integer',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    public function genres(): BelongsToMany
    {
        return $this->belongsToMany(Genre::class)->orderBy('name');
    }

    public function schedules(): HasMany
    {
        return $this->hasMany(Schedule::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    /** Muat genre, rata-rata rating, dan jumlah review sekaligus. */
    public function scopeWithStats(Builder $query): Builder
    {
        return $query->with('genres')->withAvg('reviews', 'rating')->withCount('reviews');
    }

    public function getPosterUrlAttribute(): ?string
    {
        // URL relatif agar ikut proxy /storage di Vite
        return $this->poster_path ? '/storage/'.ltrim($this->poster_path, '/') : null;
    }

    public function getRatingAvgAttribute(): ?float
    {
        $avg = $this->attributes['reviews_avg_rating'] ?? null;

        return $avg !== null ? round((float) $avg, 1) : null;
    }
}
