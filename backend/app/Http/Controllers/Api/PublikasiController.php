<?php

// app/Http/Controllers/Api/PublikasiController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Publikasi;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

/* Publikasi baru HANYA masuk lewat impor Excel
   (PublikasiImportController + PublikasiExcelImporter).
   Controller ini membaca, mengedit (termasuk sampul), dan menghapus. */
class PublikasiController extends Controller
{
    /**
     * GET /api/publikasi        (publik, tanpa file bukti)
     * GET /api/admin/publikasi  (admin, dengan file bukti)
     */
    public function index(Request $request): JsonResponse
    {
        $publikasi = Publikasi::query()
            ->orderByDesc('year')
            ->orderByDesc('id')
            ->get();

        if (! $request->is('api/admin/*')) {
            $publikasi->each->makeHidden('file_url');
        }

        return response()->json(['data' => $publikasi]);
    }

    /** GET /api/admin/publikasi/{publikasi} */
    public function show(Publikasi $publikasi): JsonResponse
    {
        return response()->json(['data' => $publikasi]);
    }

    /**
     * PUT /api/admin/publikasi/{publikasi}
     * Dari frontend dikirim sebagai POST + field _method=PUT,
     * karena PHP tidak membaca multipart pada request PUT asli.
     *
     * Field tambahan dari frontend:
     *  - hapus_cover = 1 : hapus sampul lama (kalau tidak ada sampul baru)
     *  - hapus_file  = 1 : hapus file bukti lama (kalau tidak ada file baru)
     */
    public function update(Request $request, Publikasi $publikasi): JsonResponse
    {
        $data = $this->validated($request);

        if ($data['title'] !== $publikasi->title) {
            $data['slug'] = Publikasi::makeSlug($data['title'], $publikasi->id);
        }

        // penanda ikut diperbarui supaya ekspor lalu impor ulang tidak membuat data dobel
        $data['row_key'] = Publikasi::makeRowKey($data['year'], $data['category'], $data['title']);

        // file baru disimpan dulu, file lama dihapus setelah database berhasil diperbarui
        $dibuang = [];

        foreach ([
            ['cover', 'cover_path', 'publikasi/cover', 'hapus_cover'],
            ['file', 'file_path', 'publikasi/bukti', 'hapus_file'],
        ] as [$field, $kolom, $folder, $hapus]) {
            if ($request->hasFile($field)) {
                $dibuang[] = $publikasi->{$kolom};
                $data[$kolom] = $request->file($field)->store($folder, 'public');
            } elseif ($request->boolean($hapus)) {
                $dibuang[] = $publikasi->{$kolom};
                $data[$kolom] = null;
            }
        }

        $publikasi->update($data);

        foreach ($dibuang as $path) {
            $this->deleteFile($path);
        }

        return response()->json(['data' => $publikasi->fresh()]);
    }

    /** DELETE /api/admin/publikasi/{publikasi} */
    public function destroy(Publikasi $publikasi): JsonResponse
    {
        $this->deleteFile($publikasi->cover_path);
        $this->deleteFile($publikasi->file_path);

        $publikasi->delete();

        return response()->json(['message' => 'Publikasi berhasil dihapus.']);
    }

    private function validated(Request $request): array
    {
        $data = $request->validate([
            'title'         => ['required', 'string', 'max:255'],
            'category'      => ['required', Rule::in(Publikasi::KATEGORI)],
            'year'          => ['required', 'integer', 'between:1990,' . (now()->year + 1)],
            'authors'       => ['required', 'string', 'max:2000'],
            'source_name'   => ['required', 'string', 'max:255'],
            'source_detail' => ['nullable', 'string', 'max:255'],
            'indeks'        => ['nullable', 'string', 'max:50'],
            'description'   => ['nullable', 'string', 'max:5000'],
            'href'          => ['nullable', 'url', 'max:500'],
            'cover'         => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'file'          => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'],
        ], [
            'category.in'    => 'Jenis publikasi tidak valid.',
            'href.url'       => 'Link publikasi harus berupa URL yang valid (diawali http:// atau https://).',
            'cover.max'      => 'Ukuran sampul maksimal 2 MB.',
            'cover.uploaded' => 'Sampul gagal diunggah. Ukuran file melebihi batas server (upload_max_filesize).',
            'file.max'       => 'Ukuran file bukti maksimal 5 MB.',
            'cover.image'    => 'Sampul harus berupa gambar.',
            'file.mimes'     => 'Format file bukti harus PDF, JPG, atau PNG.',
        ]);

        // objek upload ditangani terpisah (disimpan ke storage), bukan kolom DB
        unset($data['cover'], $data['file']);

        return $data;
    }

    private function deleteFile(?string $path): void
    {
        if ($path) {
            Storage::disk('public')->delete($path);
        }
    }
}