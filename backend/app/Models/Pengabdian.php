<?php

// app/Models/Pengabdian.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pengabdian extends Model
{
    protected $table = 'pengabdian';

    protected $fillable = [
        'judul', 'judul_pbl', 'ketua', 'mitra', 'bidang', 'kelompok', 'program', 'tahun',
        'abstrak', 'anggota', 'kata_kunci', 'gambar', 'jumlah_dosen', 'jumlah_mahasiswa',
        'coe', 'dana', 'prodi', 'kkt', 'sdgs', 'lokasi', 'jumlah_ki', 'jenis_ki',
        'row_key', 'poster', 'video_url',
    ];

    protected $casts = [
        'anggota'    => 'array',
        'kata_kunci' => 'array',
        'poster'     => 'array',
    ];
}