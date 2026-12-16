<?php

// app/Http/Controllers/Api/PengabdianController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Pengabdian;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/* Data teks pengabdian HANYA masuk lewat impor Excel.
   Controller ini membaca, mengelola media, dan menghapus. */
class PengabdianController extends Controller
{
    private const POSTER_DIR = 'pengabdian/poster';

    private const POSTER_MAKS = 12;

    public function index(): JsonResponse
    {
        $items = Pengabdian::query()
            ->orderByDesc('tahun')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Pengabdian $item) => $this->format($item));

        return response()->json(['data' => $items]);
    }

    public function show(Pengabdian $pengabdian): JsonResponse
    {
        return response()->json(['data' => $this->format($pengabdian)]);
    }

    /* Admin: poster[] (file baru), hapus_poster[] (path lama), video_url */
    public function media(Request $request, Pengabdian $pengabdian): JsonResponse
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

        $lama  = $pengabdian->poster ?? [];
        $hapus = array_values(array_intersect($lama, (array) $request->input('hapus_poster', [])));
        $sisa  = array_values(array_diff($lama, $hapus));
        $baru  = $request->file('poster', []);

        if (count($sisa) + count($baru) > self::POSTER_MAKS) {
            return response()->json([
                'message' => 'Poster maksimal ' . self::POSTER_MAKS . ' gambar per pengabdian.',
            ], 422);
        }

        foreach ($hapus as $path) {
            $this->hapusFile($path);
        }

        foreach ($baru as $file) {
            $sisa[] = $file->store(self::POSTER_DIR, 'public');
        }

        $video = trim((string) $request->input('video_url', ''));

        $pengabdian->update([
            'poster'    => $sisa,
            'video_url' => $video !== '' ? $video : null,
        ]);

        return response()->json(['data' => $this->format($pengabdian->fresh())]);
    }

    public function destroy(Pengabdian $pengabdian): JsonResponse
    {
        $this->hapusFile($pengabdian->gambar);

        foreach ($pengabdian->poster ?? [] as $path) {
            $this->hapusFile($path);
        }

        $pengabdian->delete();

        return response()->json(['message' => 'Data pengabdian berhasil dihapus.']);
    }

    private function format(Pengabdian $item): array
    {
        $poster = collect($item->poster ?? [])
            ->map(fn ($path) => ['path' => $path, 'url' => asset('storage/' . $path)])
            ->values();

        return [
            'id'               => $item->id,
            'judul'            => $item->judul,
            'judul_pbl'        => $item->judul_pbl,
            'ketua'            => $item->ketua,
            'mitra'            => $item->mitra,
            'bidang'           => $item->bidang,
            'kelompok'         => $item->kelompok,
            'program'          => $item->program,
            'tahun'            => $item->tahun,
            'abstrak'          => $item->abstrak,
            'anggota'          => $item->anggota ?? [],
            'kata_kunci'       => $item->kata_kunci ?? [],
            // thumbnail: poster pertama, kalau belum ada pakai gambar lama
            'gambar'           => $poster->first()['url']
                ?? ($item->gambar ? asset('storage/' . $item->gambar) : null),
            'poster'           => $poster,
            'video_url'        => $item->video_url,
            'jumlah_dosen'     => $item->jumlah_dosen,
            'jumlah_mahasiswa' => $item->jumlah_mahasiswa,
            'coe'              => $item->coe,
            'dana'             => $item->dana,
            'prodi'            => $item->prodi,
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