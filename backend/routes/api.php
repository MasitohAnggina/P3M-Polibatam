<?php

// routes/api.php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PenelitiController;
use App\Http\Controllers\Api\PenelitianController;
use App\Http\Controllers\Api\PenelitianImportController;
use App\Http\Controllers\Api\PengabdianController;
use App\Http\Controllers\Api\PengabdianImportController;
use App\Http\Controllers\Api\PublikasiController;
use App\Http\Controllers\Api\PublikasiImportController;
use App\Http\Controllers\Api\StrukturOrganisasiController;
use App\Http\Controllers\Api\InformasiController;
use App\Http\Controllers\Api\DokumenController;
use App\Http\Controllers\Api\TimHkiController;
use App\Http\Controllers\Api\HkiController;
use App\Http\Controllers\Api\PengaturanController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\InfografisController;
use App\Http\Controllers\Api\PencarianController;
use App\Http\Controllers\Api\HkiImportController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:5,1');

// Publik
Route::get('/struktur-organisasi', [StrukturOrganisasiController::class, 'index']);
Route::get('/peneliti', [PenelitiController::class, 'index']);
Route::get('/penelitian', [PenelitianController::class, 'index']);
Route::get('/pengabdian', [PengabdianController::class, 'index']);
Route::get('/pengabdian/{pengabdian}', [PengabdianController::class, 'show']);
Route::get('/publikasi', [PublikasiController::class, 'index']);
Route::get('/informasi', [InformasiController::class, 'index']);
Route::get('/dokumen', [DokumenController::class, 'index']);
Route::get('/tim-hki', [TimHkiController::class, 'index']);
Route::get('/hki', [HkiController::class, 'index']);
Route::get('/kontak', [PengaturanController::class, 'kontak']);
Route::get('/pencarian', [PencarianController::class, 'index'])
    ->middleware('throttle:60,1');
Route::get('/infografis', [InfografisController::class, 'index']);
Route::get('/statistik', [InfografisController::class, 'ringkasan']);

    Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Admin
        Route::prefix('admin')->group(function () {
        // Dashboard
        Route::get('/dashboard', [DashboardController::class, 'index']);
        // Struktur Organisasi
        Route::get('/struktur-organisasi', [StrukturOrganisasiController::class, 'index']);
        Route::get('/struktur-organisasi/{strukturOrganisasi}', [StrukturOrganisasiController::class, 'show']);
        Route::post('/struktur-organisasi', [StrukturOrganisasiController::class, 'store']);
        Route::put('/struktur-organisasi/{strukturOrganisasi}', [StrukturOrganisasiController::class, 'update']);
        Route::delete('/struktur-organisasi/{strukturOrganisasi}', [StrukturOrganisasiController::class, 'destroy']);

        // Profil Peneliti
        Route::get('/peneliti', [PenelitiController::class, 'index']);
        Route::get('/peneliti/{peneliti}', [PenelitiController::class, 'show']);
        Route::post('/peneliti', [PenelitiController::class, 'store']);
        Route::put('/peneliti/{peneliti}', [PenelitiController::class, 'update']);
        Route::delete('/peneliti/{peneliti}', [PenelitiController::class, 'destroy']);
        Route::put('/peneliti-urutan', [PenelitiController::class, 'aturUrutan']);

        // Penelitian (data teks hanya lewat impor Excel)
        Route::get('/penelitian/import/template', [PenelitianImportController::class, 'template']);
        Route::match(['get', 'post'], '/penelitian/export', [PenelitianImportController::class, 'export']);
        Route::post('/penelitian/import/preview', [PenelitianImportController::class, 'preview']);
        Route::post('/penelitian/import/commit', [PenelitianImportController::class, 'commit']);

        Route::get('/penelitian', [PenelitianController::class, 'index']);
        Route::get('/penelitian/{penelitian}', [PenelitianController::class, 'show']);
        Route::post('/penelitian/{penelitian}/media', [PenelitianController::class, 'media']);
        Route::delete('/penelitian/{penelitian}', [PenelitianController::class, 'destroy']);

        // Pengabdian (data teks hanya lewat impor Excel)
        Route::get('/pengabdian/import/template', [PengabdianImportController::class, 'template']);
        Route::match(['get', 'post'], '/pengabdian/export', [PengabdianImportController::class, 'export']);
        Route::post('/pengabdian/import/preview', [PengabdianImportController::class, 'preview']);
        Route::post('/pengabdian/import/commit', [PengabdianImportController::class, 'commit']);

        Route::get('/pengabdian', [PengabdianController::class, 'index']);
        Route::get('/pengabdian/{pengabdian}', [PengabdianController::class, 'show']);
        Route::post('/pengabdian/{pengabdian}/media', [PengabdianController::class, 'media']);
        Route::delete('/pengabdian/{pengabdian}', [PengabdianController::class, 'destroy']);

        // Publikasi (data baru hanya lewat impor Excel)
        Route::get('/publikasi/import/template', [PublikasiImportController::class, 'template']);
        Route::get('/publikasi/export', [PublikasiImportController::class, 'export']);
        Route::post('/publikasi/import/preview', [PublikasiImportController::class, 'preview']);
        Route::post('/publikasi/import/commit', [PublikasiImportController::class, 'commit']);

        Route::get('/publikasi', [PublikasiController::class, 'index']);
        Route::get('/publikasi/{publikasi}', [PublikasiController::class, 'show']);
        Route::put('/publikasi/{publikasi}', [PublikasiController::class, 'update']);
        Route::delete('/publikasi/{publikasi}', [PublikasiController::class, 'destroy']);

        // Informasi
        Route::get('/informasi', [InformasiController::class, 'index']);
        Route::get('/informasi/{informasi}', [InformasiController::class, 'show']);
        Route::post('/informasi', [InformasiController::class, 'store']);
        Route::put('/informasi/{informasi}', [InformasiController::class, 'update']);
        Route::delete('/informasi/{informasi}', [InformasiController::class, 'destroy']);

        // Dokumen & Panduan
        Route::get('/dokumen', [DokumenController::class, 'index']);
        Route::get('/dokumen/{dokumen}', [DokumenController::class, 'show']);
        Route::post('/dokumen', [DokumenController::class, 'store']);
        Route::put('/dokumen/{dokumen}', [DokumenController::class, 'update']);
        Route::delete('/dokumen/{dokumen}', [DokumenController::class, 'destroy']);

        // Tim Pengelola HKI
        Route::get('/tim-hki', [TimHkiController::class, 'index']);
        Route::get('/tim-hki/{timHki}', [TimHkiController::class, 'show']);
        Route::post('/tim-hki', [TimHkiController::class, 'store']);
        Route::put('/tim-hki/{timHki}', [TimHkiController::class, 'update']);
        Route::delete('/tim-hki/{timHki}', [TimHkiController::class, 'destroy']);

        // Data HKI (data hanya lewat impor Excel)
        Route::get('/hki/import/template', [HkiImportController::class, 'template']);
        Route::match(['get', 'post'], '/hki/export', [HkiImportController::class, 'export']);
        Route::post('/hki/import/preview', [HkiImportController::class, 'preview']);
        Route::post('/hki/import/commit', [HkiImportController::class, 'commit']);

        Route::get('/hki', [HkiController::class, 'index']);
        Route::get('/hki/{hki}', [HkiController::class, 'show']);
        Route::delete('/hki/{hki}', [HkiController::class, 'destroy']);

        // Pengaturan
            Route::prefix('pengaturan')->group(function () {
            Route::put('/profil', [PengaturanController::class, 'updateProfil']);
            Route::put('/password', [PengaturanController::class, 'updatePassword']);
            Route::get('/kontak', [PengaturanController::class, 'kontak']);
            Route::put('/kontak', [PengaturanController::class, 'updateKontak']);
        });
    });
});