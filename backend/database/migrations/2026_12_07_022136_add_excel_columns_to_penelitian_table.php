<?php

// database/migrations/2026_12_07_100000_add_excel_columns_to_penelitian_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('penelitian', function (Blueprint $table) {
            $table->string('judul_pbl', 500)->nullable()->after('judul');

            $table->unsignedInteger('jumlah_dosen')->nullable();
            $table->unsignedInteger('jumlah_mahasiswa')->nullable();
            $table->string('coe')->nullable();
            $table->unsignedBigInteger('dana')->nullable();
            $table->string('prodi')->nullable();
            $table->string('mitra', 500)->nullable();
            $table->string('kkt')->nullable();
            $table->string('sdgs')->nullable();
            $table->string('lokasi', 500)->nullable();
            $table->unsignedInteger('jumlah_ki')->nullable();
            $table->string('jenis_ki')->nullable();

            // Kunci unik tiap baris Excel. Upload ulang file yang sama
            // memperbarui data, bukan membuat data dobel.
            $table->string('row_key', 64)->nullable()->unique();
        });
    }

    public function down(): void
    {
        Schema::table('penelitian', function (Blueprint $table) {
            $table->dropUnique(['row_key']);

            $table->dropColumn([
                'judul_pbl',
                'jumlah_dosen',
                'jumlah_mahasiswa',
                'coe',
                'dana',
                'prodi',
                'mitra',
                'kkt',
                'sdgs',
                'lokasi',
                'jumlah_ki',
                'jenis_ki',
                'row_key',
            ]);
        });
    }
};