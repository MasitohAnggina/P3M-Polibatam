<?php

// database/migrations/2026_12_09_100000_add_import_columns_to_pengabdian_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // kolom mitra tidak ditambah karena sudah ada di tabel pengabdian
        Schema::table('pengabdian', function (Blueprint $table) {
            $table->string('judul_pbl', 500)->nullable()->after('judul');
            $table->unsignedInteger('jumlah_dosen')->nullable();
            $table->unsignedInteger('jumlah_mahasiswa')->nullable();
            $table->string('coe')->nullable();
            $table->unsignedBigInteger('dana')->nullable();
            $table->string('prodi')->nullable();
            $table->string('kkt')->nullable();
            $table->string('sdgs')->nullable();
            $table->string('lokasi', 500)->nullable();
            $table->unsignedInteger('jumlah_ki')->nullable();
            $table->string('jenis_ki')->nullable();

            // kunci unik tiap baris Excel supaya impor ulang tidak dobel
            $table->string('row_key', 64)->nullable()->unique();

            // media diisi admin, bukan dari Excel
            $table->json('poster')->nullable();
            $table->string('video_url', 500)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('pengabdian', function (Blueprint $table) {
            $table->dropUnique(['row_key']);
            $table->dropColumn([
                'judul_pbl', 'jumlah_dosen', 'jumlah_mahasiswa', 'coe', 'dana', 'prodi',
                'kkt', 'sdgs', 'lokasi', 'jumlah_ki', 'jenis_ki', 'row_key', 'poster', 'video_url',
            ]);
        });
    }
};