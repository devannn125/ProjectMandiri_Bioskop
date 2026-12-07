<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cinema;
use App\Models\Genre;
use Illuminate\Support\Collection;

/** Data referensi publik: genre & bioskop. */
class CatalogController extends Controller
{
    public function genres(): Collection
    {
        return Genre::orderBy('name')->get();
    }

    public function cinemas(): Collection
    {
        return Cinema::orderBy('city')->orderBy('name')->get();
    }
}
