<?php

// app/Http/Controllers/Api/PenelitianController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Penelitian;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/* Data teks penelitian HANYA masuk lewat impor Excel
   (PenelitianImportController + PenelitianExcelImporter).
   Poster dan video dilengkapi per penelitian lewat endpoint media().
   Controller ini membaca, mengelola media, dan menghapus. */
class PenelitianController extends Controller
{
    private const POSTER_DIR = 'penelitian/poster';

    /* jumlah poster maksimal per penelitian */
    private const POSTER_MAKS = 12;

    /* 8 bidang fokus riset. Harus sama persis dengan FOCUS_AREAS di
       halaman admin dan focusAreas di halaman publik penelitian.
       Dipakai juga oleh importer Excel (urutan = urutan BIDANG_POLA)
       dan template Excel (dropdown Bidang Fokus). */
    public const BIDANG = [
        'Ketahanan Pangan dan Pertanian',
        'Transisi Energi, Material, dan Manufaktur',
        'Kesehatan dan Kemandirian Obat Nasional',
        'Rekayasa dan Teknologi Digital (AI, IoT, Semikonduktor)',
        'Pertahanan dan Keamanan',
        'Kemaritiman',
        'Industri dan Hilirisasi',
        'Kemandirian Sosial dan Budaya',
    ];

    /* Publik (/api/penelitian) dan admin (/api/admin/penelitian):
       terbaru di atas (tahun terbesar dulu) */
    public function index(): JsonResponse
    {
        $items = Penelitian::query()
            ->orderByDesc('tahun')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Penelitian $item) => $this->format($item));

        return response()->json(['data' => $items]);
    }

    /* Detail satu penelitian */
    public function show(Penelitian $penelitian): JsonResponse
    {
        return response()->json(['data' => $this->format($penelitian)]);
    }

    /* Admin: atur poster dan video satu penelitian.
       Field multipart:
       - poster[]       file gambar baru (boleh banyak)
       - hapus_poster[] path poster lama yang dihapus (dari field poster[].path)
       - video_url      link video; kosong = hapus video
       Kolom lain (dari Excel) tidak disentuh. */
    public function media(Request $request, Penelitian $penelitian): JsonResponse
    {
        $request->validate([
            'poster'         => ['nullable', 'array', 'max:' . self::POSTER_MAKS],
            'poster.*'       => ['image', 'max:10240'],
            'hapus_poster'   => ['nullable', 'array'],
            'hapus_poster.*' => ['string'],
            'video_url'      => ['nullable', 'string', 'max:500', 'regex:/^https?:\/\//i'],
        ], [
            'poster.max'        => 'Poster maksimal ' . self::POSTER_MAKS . ' gambar.',
            'poster.*.image'    => 'File poster harus berupa gambar.',
            'poster.*.max'      => 'Ukuran satu poster maksimal 10 MB.',
            'poster.*.uploaded' => 'Poster gagal diunggah. Ukuran file melebihi batas server (upload_max_filesize).',
            'video_url.regex'   => 'Link video harus diawali http:// atau https://.',
            'video_url.max'     => 'Link video terlalu panjang (maksimal 500 karakter).',
        ]);

        $lama = $penelitian->poster ?? [];

        // hanya path yang memang milik penelitian ini yang boleh dihapus
        $hapus = array_values(array_intersect($lama, (array) $request->input('hapus_poster', [])));
        $sisa  = array_values(array_diff($lama, $hapus));
        $baru  = $request->file('poster', []);

        if (count($sisa) + count($baru) > self::POSTER_MAKS) {
            return response()->json([
                'message' => 'Poster maksimal ' . self::POSTER_MAKS . ' gambar per penelitian.',
            ], 422);
        }

        foreach ($hapus as $path) {
            $this->hapusFile($path);
        }

        foreach ($baru as $file) {
            $sisa[] = $file->store(self::POSTER_DIR, 'public');
        }

        $video = trim((string) $request->input('video_url', ''));

        $penelitian->update([
            'poster'    => $sisa,
            'video_url' => $video !== '' ? $video : null,
        ]);

        return response()->json(['data' => $this->format($penelitian->fresh())]);
    }

    /* Admin: hapus penelitian beserta semua file gambarnya */
    public function destroy(Penelitian $penelitian): JsonResponse
    {
        $this->hapusFile($penelitian->gambar);

        foreach ($penelitian->poster ?? [] as $path) {
            $this->hapusFile($path);
        }

        $penelitian->delete();

        return response()->json(['message' => 'Data penelitian berhasil dihapus.']);
    }

    /* =========================================================
       FORMAT RESPONSE (path gambar diubah menjadi URL lengkap)
    ========================================================= */

    private function format(Penelitian $item): array
    {
        return [
            'id'               => $item->id,
            'judul'            => $item->judul,
            'judul_pbl'        => $item->judul_pbl,
            'ketua'            => $item->ketua,
            'bidang'           => $item->bidang,
            'kelompok'         => $item->kelompok,
            'program'          => $item->program,
            'tahun'            => $item->tahun,
            'abstrak'          => $item->abstrak,
            'anggota'          => $item->anggota ?? [],
            'kata_kunci'       => $item->kata_kunci ?? [],
            // gambar lama (sebelum fitur poster)
            'gambar'           => $item->gambar
                ? asset('storage/' . $item->gambar)
                : null,
            // media: path dipakai admin untuk menghapus, url untuk ditampilkan
            'poster'           => collect($item->poster ?? [])
                ->map(fn ($path) => [
                    'path' => $path,
                    'url'  => asset('storage/' . $path),
                ])
                ->values(),
            'video_url'        => $item->video_url,
            // dari Excel
            'jumlah_dosen'     => $item->jumlah_dosen,
            'jumlah_mahasiswa' => $item->jumlah_mahasiswa,
            'coe'              => $item->coe,
            'dana'             => $item->dana,
            'prodi'            => $item->prodi,
            'mitra'            => $item->mitra,
            'kkt'              => $item->kkt,
            'sdgs'             => $item->sdgs,
            'lokasi'           => $item->lokasi,
            'jumlah_ki'        => $item->jumlah_ki,
            'jenis_ki'         => $item->jenis_ki,
        ];
    }

    private function hapusFile(?string $path): void
    {
        if ($path && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }
}