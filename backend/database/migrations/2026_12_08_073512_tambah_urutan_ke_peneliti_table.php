<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('peneliti', function (Blueprint $table) {
            // Kosong = tidak diatur, ikut urutan abjad
            $table->unsignedInteger('urutan')->nullable()->after('tautan');
        });
    }

    public function down(): void
    {
        Schema::table('peneliti', function (Blueprint $table) {
            $table->dropColumn('urutan');
        });
    }
};