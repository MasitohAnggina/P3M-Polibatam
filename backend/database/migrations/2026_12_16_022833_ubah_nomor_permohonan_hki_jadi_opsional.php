<?php

use App\Services\HkiExcelImporter;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('hki', function (Blueprint $table) {
            // unique index tetap: MySQL/PostgreSQL mengizinkan banyak nilai NULL
            $table->string('nomor_permohonan', 100)->nullable()->change();
            $table->string('row_key', 40)->nullable()->index();
        });

        // nomor kosong ("") jadi NULL supaya tidak bentrok di unique index
        DB::table('hki')->where('nomor_permohonan', '')->update(['nomor_permohonan' => null]);

        // isi row_key untuk data yang sudah ada
        DB::table('hki')->orderBy('id')->each(function ($row) {
            DB::table('hki')->where('id', $row->id)->update([
                'row_key' => HkiExcelImporter::kunciBaris($row->jenis, $row->tahun, $row->judul),
            ]);
        });
    }

    public function down(): void
    {
        Schema::table('hki', function (Blueprint $table) {
            $table->dropColumn('row_key');
        });
    }
};