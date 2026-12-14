<?php

// app/Models/Penelitian.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Penelitian extends Model
{
    protected $table = 'penelitian';

    protected $fillable = [
        'judul',
        'judul_pbl',
        'ketua',
        'bidang',
        'kelompok',
        'program',
        'tahun',
        'abstrak',
        'anggota',
        'kata_kunci',
        'gambar',
        // media (diisi lewat tombol Media di admin, bukan dari Excel)
        'poster',
        'video_url',
        // dari Excel
        'jumlah_dosen',
        'jumlah_mahasiswa',
        'cox',
        'dana',
        'prodi',
        'mitra',
        'kkt',
        'sdgs',
        'lokasi',
        'jumlah_ki',
        'jenis_ki',
        'row_key',
    ];

    protected $casts = [
        'tahun'            => 'integer',
        'anggota'          => 'array',
        'kata_kunci'       => 'array',
        'poster'           => 'array',
        'jumlah_dosen'     => 'integer',
        'jumlah_mahasiswa' => 'integer',
        'dana'             => 'integer',
        'jumlah_ki'        => 'integer',
    ];
}