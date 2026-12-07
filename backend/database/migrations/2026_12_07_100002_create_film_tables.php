<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('genres', function (Blueprint $table) {
            $table->id();
            $table->string('name', 50)->unique();
            $table->timestamps();
        });

        Schema::create('films', function (Blueprint $table) {
            $table->id();
            $table->string('title')->unique();
            $table->string('slug')->unique();
            $table->text('synopsis');
            $table->unsignedSmallInteger('duration_minutes');
            $table->enum('age_rating', ['SU', '13+', '17+', '21+'])->default('SU');
            $table->date('release_date');
            $table->string('poster_path')->nullable();
            $table->string('trailer_url')->nullable();
            $table->enum('status', ['coming_soon', 'now_showing', 'ended'])->default('coming_soon')->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('film_genre', function (Blueprint $table) {
            $table->foreignId('film_id')->constrained()->cascadeOnDelete();
            $table->foreignId('genre_id')->constrained()->cascadeOnDelete();

            $table->primary(['film_id', 'genre_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('film_genre');
        Schema::dropIfExists('films');
        Schema::dropIfExists('genres');
    }
};
