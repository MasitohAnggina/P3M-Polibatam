<?php

// database/migrations/2026_12_16_000000_add_row_key_to_publikasi_table.php

use App\Models\Publikasi;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('publikasi', 'row_key')) {
            Schema::table('publikasi', function (Blueprint $table) {
                $table->string('row_key', 40)->nullable()->index();
            });
        }

        // data lama (diinput manual) diberi penanda supaya tidak dobel saat diimpor
        DB::table('publikasi')->orderBy('id')->each(function ($item) {
            DB::table('publikasi')->where('id', $item->id)->update([
                'row_key' => Publikasi::makeRowKey($item->year, $item->category, $item->title),
            ]);
        });
    }

    public function down(): void
    {
        Schema::table('publikasi', function (Blueprint $table) {
            $table->dropIndex(['row_key']);
            $table->dropColumn('row_key');
        });
    }
};