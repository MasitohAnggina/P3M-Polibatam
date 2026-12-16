<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Hki;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;

/* Data HKI HANYA masuk lewat impor Excel (HkiImportController + HkiExcelImporter).
   Controller ini membaca dan menghapus. */
class HkiController extends Controller
{
    /* Publik (/api/hki) dan admin (/api/admin/hki): terbaru di atas */
    public function index(): JsonResponse
    {
        $items = Hki::query()
            ->orderByDesc('tahun')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Hki $item) => $this->format($item));

        return response()->json(['data' => $items]);
    }

    public function show(Hki $hki): JsonResponse
    {
        return response()->json(['data' => $this->format($hki)]);
    }

    public function destroy(Hki $hki): JsonResponse
    {
        $this->hapusGambar($hki->gambar);
        $hki->delete();

        return response()->json(['message' => 'Data HKI berhasil dihapus.']);
    }

    private function format(Hki $item): array
    {
        return [
            'id'               => $item->id,
            'jenis'            => $item->jenis,
            'kategori'         => $item->kategori,
            'judul'            => $item->judul,
            'inventor'         => $item->inventor ?? [],
            'nomor_permohonan' => $item->nomor_permohonan,
            'tahun'            => $item->tahun,
            'gambar'           => $item->gambar ? asset('storage/' . $item->gambar) : null,
        ];
    }

    private function hapusGambar(?string $path): void
    {
        if ($path && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }
}