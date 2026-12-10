<?php

// database/migrations/2026_12_07_110000_add_media_to_penelitian_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('penelitian', function (Blueprint $table) {
            // daftar path poster / gambar hasil penelitian (array JSON)
            $table->json('poster')->nullable();

            // link video (YouTube / Google Drive / lainnya)
            $table->string('video_url', 500)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('penelitian', function (Blueprint $table) {
            $table->dropColumn(['poster', 'video_url']);
        });
    }
};