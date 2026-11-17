<?php

// app/Http/Controllers/Api/InformasiController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Informasi;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class InformasiController extends Controller
{
    private const GAMBAR_DIR   = 'informasi/gambar';
    private const LAMPIRAN_DIR = 'informasi/lampiran';
    private const ISI_GAMBAR_DIR = 'informasi/isi';

    /* Gambar per baris di blok "image" (1 = penuh, 2-4 = bersebelahan).
       Harus sama dengan MAX_IMAGES_PER_ROW di halaman admin. */
    private const MAKS_GAMBAR_PER_BARIS = 4;

    /* Harus sama dengan pilihan kategori di halaman admin dan publik */
    private const KATEGORI = ['Informasi', 'Kegiatan', 'Penelitian', 'Pengabdian', 'Panduan', 'Pengumuman', 'Agenda'];

    /* Jumlah kolom tabel maksimal. Harus sama dengan MAX_TABLE_COLUMNS
       di halaman admin. */
    private const MAKS_KOLOM_TABEL = 6;

    /* Publik (/api/informasi) dan admin (/api/admin/informasi):
       terbaru di atas */
    public function index(): JsonResponse
    {
        $items = Informasi::query()
            ->orderByDesc('tanggal')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Informasi $item) => $this->format($item));

        return response()->json(['data' => $items]);
    }

    /* Admin: detail satu informasi */
    public function show(Informasi $informasi): JsonResponse
    {
        return response()->json(['data' => $this->format($informasi)]);
    }

    /* Admin: tambah informasi */
    public function store(Request $request): JsonResponse
    {
        $data = $this->validasi($request);
        $isi  = $this->bacaIsi($request, []);

        $data['isi'] = $isi;
        $data['penulis'] = $this->rapikanTeks($request->input('penulis'));
        $data['lampiran'] = $this->susunLampiran($request, []);
        $data['gambar'] = $request->hasFile('gambar')
            ? $request->file('gambar')->store(self::GAMBAR_DIR, 'public')
            : null;

        $item = Informasi::create($data);

        return response()->json(['data' => $this->format($item)], 201);
    }

    /* Admin: ubah informasi */
    public function update(Request $request, Informasi $informasi): JsonResponse
    {
        $data = $this->validasi($request);

        // gambar di isi: hanya path milik informasi ini yang boleh dipertahankan
        $isiLama = $informasi->isi ?? [];
        $isiBaru = $this->bacaIsi($request, $this->pathGambarIsi($isiLama));

        $data['isi'] = $isiBaru;
        $data['penulis'] = $this->rapikanTeks($request->input('penulis'));

        /* Lampiran hanya diubah kalau request memang mengirimnya.
           Halaman admin sekarang tidak mengirim lampiran (diganti blok
           "Tautan"), jadi lampiran lama yang sudah ada tetap aman dan
           tidak terhapus saat informasi diedit. */
        if ($request->has('lampiran')) {
            // file lama yang tidak dipertahankan dihapus dari disk
            $lama = $informasi->lampiran ?? [];
            $baru = $this->susunLampiran($request, $lama);
            $this->hapusLampiranYangTidakDipakai($lama, $baru);
            $data['lampiran'] = $baru;
        } else {
            unset($data['lampiran']);
        }

        // gambar
        if ($request->hasFile('gambar')) {
            $this->hapus($informasi->gambar);
            $data['gambar'] = $request->file('gambar')->store(self::GAMBAR_DIR, 'public');
        } elseif ($request->boolean('hapus_gambar')) {
            $this->hapus($informasi->gambar);
            $data['gambar'] = null;
        }

        $informasi->update($data);

        // gambar isi yang tidak dipakai lagi dihapus dari disk
        $this->hapusGambarIsiYangTidakDipakai($isiLama, $isiBaru);

        return response()->json(['data' => $this->format($informasi->fresh())]);
    }

    /* Admin: hapus informasi beserta gambar dan lampirannya */
    public function destroy(Informasi $informasi): JsonResponse
    {
        $this->hapus($informasi->gambar);

        foreach ($this->pathGambarIsi($informasi->isi ?? []) as $path) {
            $this->hapus($path);
        }

        foreach ($informasi->lampiran ?? [] as $lampiran) {
            $this->hapus($lampiran['path'] ?? null);
        }

        $informasi->delete();

        return response()->json(['message' => 'Data informasi berhasil dihapus.']);
    }

    /* =========================================================
       VALIDASI
    ========================================================= */

    private function validasi(Request $request): array
    {
        $valid = $request->validate([
            'judul'    => ['required', 'string', 'max:500'],
            'kategori' => ['required', 'in:' . implode(',', self::KATEGORI)],
            'tanggal'  => ['required', 'date_format:Y-m-d'],
            'penulis'  => ['nullable', 'string', 'max:255'],
            // Semua jenis gambar diterima, tanpa batas resolusi
            'gambar'   => ['nullable', 'image'],

            // gambar di dalam isi (blok "image"), kuncinya id dari frontend
            'isi_gambar'   => ['nullable', 'array'],
            'isi_gambar.*' => ['nullable', 'image'],

            'lampiran'              => ['nullable', 'array', 'max:20'],
            'lampiran.*.label'      => ['required', 'string', 'max:255'],
            'lampiran.*.url'        => ['nullable', 'url', 'max:1000'],
            'lampiran.*.path'       => ['nullable', 'string', 'max:500'],
            'lampiran.*.file'       => [
                'nullable', 'file', 'max:20480',
                'mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,zip,rar,jpg,jpeg,png',
            ],
        ], [
            'judul.required'    => 'Judul informasi wajib diisi.',
            'kategori.required' => 'Kategori wajib dipilih.',
            'kategori.in'       => 'Kategori tidak valid.',
            'tanggal.required'  => 'Tanggal wajib diisi.',
            'tanggal.date_format' => 'Format tanggal tidak valid.',
            'gambar.image'      => 'File gambar harus berupa gambar.',
            'gambar.uploaded'   => 'Gambar gagal diunggah. Ukuran file melebihi batas server (upload_max_filesize).',
            'isi_gambar.*.image'    => 'File gambar di isi informasi harus berupa gambar.',
            'isi_gambar.*.uploaded' => 'Gambar di isi informasi gagal diunggah. Ukuran file melebihi batas server (upload_max_filesize).',
            'lampiran.max'      => 'Lampiran maksimal 20 item.',
            'lampiran.*.label.required' => 'Nama lampiran wajib diisi.',
            'lampiran.*.url.url'        => 'Tautan lampiran harus berupa URL yang valid (https://...).',
            'lampiran.*.file.mimes'     => 'Format file lampiran tidak didukung.',
            'lampiran.*.file.max'       => 'Ukuran file lampiran maksimal 20 MB.',
            'lampiran.*.file.uploaded'  => 'File lampiran gagal diunggah. Ukuran file melebihi batas server (upload_max_filesize).',
        ]);

        // file gambar isi diproses di bacaIsi(), bukan kolom tabel:
        // dibuang supaya tidak ikut masuk ke create()/update() model
        unset($valid['isi_gambar']);

        return $valid;
    }

    private function rapikanTeks(mixed $value): ?string
    {
        $value = is_string($value) ? trim($value) : '';

        return $value === '' ? null : $value;
    }

    /* Tautan di blok "link" hanya boleh http(s), mailto, atau tel
       (menolak javascript:, data:, dan sejenisnya). */
    private function urlAman(string $url): bool
    {
        if ($url === '' || strlen($url) > 1000) {
            return false;
        }

        if (preg_match('#^https?://#i', $url)) {
            return filter_var($url, FILTER_VALIDATE_URL) !== false;
        }

        return (bool) preg_match('#^(mailto|tel):\S+$#i', $url);
    }

    /* Nama kolom cadangan kalau judul kolom dikosongkan.
       Harus sama dengan defaultColumnName di halaman admin. */
    private function namaKolom(int $index): string
    {
        return match ($index) {
            0       => 'Keterangan',
            1       => 'Detail',
            default => 'Kolom ' . ($index + 1),
        };
    }

    /* =========================================================
       ISI (blok): { type: p | list | link | table | image }
       Frontend mengirim JSON string pada field "isi".
       Blok yang kosong dibuang.

       Bentuk blok:
         { type: "p",     text: "..." }
         { type: "list",  items: ["...", "..."] }
         { type: "link",  items: [{ label: "...", href: "https://..." }] }
         { type: "table", head: ["...", ...], rows: [["...", ...], ...] }
           Tabel: jumlah kolom dinamis (1 sampai MAKS_KOLOM_TABEL),
           jumlah sel tiap baris selalu sama dengan jumlah kolom.
         { type: "image", images: [{ path: "..." } | { upload: "<id>" }] }
           Satu blok = satu baris gambar (1 sampai 4 gambar).
           - upload : id file baru di field isi_gambar[<id>]
           - path   : gambar lama (harus ada di isi lama informasi ini)
           Yang disimpan hanya: { type: "image", images: [{ path }] }
    ========================================================= */

    private function bacaIsi(Request $request, array $pathLama = []): array
    {
        $raw = $request->input('isi');

        if ($raw === null || $raw === '') {
            return [];
        }

        $blocks = is_string($raw) ? json_decode($raw, true) : $raw;

        if (! is_array($blocks)) {
            throw ValidationException::withMessages(['isi' => 'Format isi informasi tidak valid.']);
        }

        $teks = fn ($v) => is_string($v) ? trim($v) : '';
        $hasil = [];

        foreach ($blocks as $block) {
            if (! is_array($block)) {
                continue;
            }

            switch ($block['type'] ?? null) {
                case 'p':
                    $text = $teks($block['text'] ?? '');
                    if ($text !== '') {
                        $hasil[] = ['type' => 'p', 'text' => $text];
                    }
                    break;

                case 'list':
                    $items = array_values(array_filter(
                        array_map($teks, (array) ($block['items'] ?? [])),
                        fn ($v) => $v !== ''
                    ));
                    if ($items) {
                        $hasil[] = ['type' => 'list', 'items' => $items];
                    }
                    break;

                case 'link':
                    $links = [];
                    foreach ((array) ($block['items'] ?? []) as $item) {
                        $item  = (array) $item;
                        $href  = $teks($item['href'] ?? '');
                        $label = $teks($item['label'] ?? '');

                        // alamat tidak valid / tidak aman: tautan dibuang
                        if (! $this->urlAman($href)) {
                            continue;
                        }

                        $links[] = [
                            'label' => $label !== '' ? mb_substr($label, 0, 255) : $href,
                            'href'  => $href,
                        ];
                    }
                    if ($links) {
                        $hasil[] = ['type' => 'link', 'items' => $links];
                    }
                    break;

                case 'image':
                    $gambar = [];

                    foreach (array_slice((array) ($block['images'] ?? []), 0, self::MAKS_GAMBAR_PER_BARIS) as $item) {
                        $item = (array) $item;

                        // file baru
                        $kunci = $item['upload'] ?? null;
                        if (is_string($kunci) && preg_match('/^[A-Za-z0-9_-]{1,64}$/', $kunci)) {
                            $file = $request->file('isi_gambar.' . $kunci);

                            if ($file instanceof UploadedFile && $file->isValid()) {
                                $gambar[] = ['path' => $file->store(self::ISI_GAMBAR_DIR, 'public')];
                                continue;
                            }

                            // ada gambar baru yang dirujuk tapi filenya tidak sampai:
                            // beri tahu admin, jangan dibuang diam-diam
                            throw ValidationException::withMessages([
                                'isi' => 'Gambar di isi informasi tidak terkirim ke server. '
                                    . 'Coba pilih ulang gambarnya, atau periksa batas upload_max_filesize dan post_max_size di PHP.',
                            ]);
                        }

                        // gambar lama: hanya path yang memang milik informasi ini
                        $path = $item['path'] ?? null;
                        if (is_string($path) && in_array($path, $pathLama, true)) {
                            $gambar[] = ['path' => $path];
                        }
                    }

                    if ($gambar) {
                        $hasil[] = ['type' => 'image', 'images' => $gambar];
                    }
                    break;

                case 'table':
                    // judul kolom: dibatasi MAKS_KOLOM_TABEL, minimal 1 kolom
                    $head = array_slice(
                        array_map($teks, array_values((array) ($block['head'] ?? []))),
                        0,
                        self::MAKS_KOLOM_TABEL
                    );

                    if (count($head) === 0) {
                        $head = ['', ''];
                    }

                    $jumlahKolom = count($head);

                    foreach ($head as $i => $judulKolom) {
                        $head[$i] = $judulKolom !== ''
                            ? mb_substr($judulKolom, 0, 255)
                            : $this->namaKolom($i);
                    }

                    // baris: jumlah sel disamakan dengan jumlah kolom,
                    // baris yang semua selnya kosong dibuang
                    $rows = [];
                    foreach ((array) ($block['rows'] ?? []) as $row) {
                        $row  = array_values((array) $row);
                        $sels = [];

                        for ($i = 0; $i < $jumlahKolom; $i++) {
                            $sels[] = $teks($row[$i] ?? '');
                        }

                        if (array_filter($sels, fn ($v) => $v !== '')) {
                            $rows[] = $sels;
                        }
                    }

                    if ($rows) {
                        $hasil[] = [
                            'type' => 'table',
                            'head' => $head,
                            'rows' => $rows,
                        ];
                    }
                    break;
            }
        }

        return $hasil;
    }

    /* Semua path gambar di blok "image" pada isi */
    private function pathGambarIsi(array $isi): array
    {
        $paths = [];

        foreach ($isi as $block) {
            if (($block['type'] ?? null) !== 'image') {
                continue;
            }

            foreach ((array) ($block['images'] ?? []) as $img) {
                if (! empty($img['path']) && is_string($img['path'])) {
                    $paths[] = $img['path'];
                }
            }
        }

        return $paths;
    }

    private function hapusGambarIsiYangTidakDipakai(array $lama, array $baru): void
    {
        $dipakai = $this->pathGambarIsi($baru);

        foreach ($this->pathGambarIsi($lama) as $path) {
            if (! in_array($path, $dipakai, true)) {
                $this->hapus($path);
            }
        }
    }

    /* Blok "image": tambahkan src (URL lengkap) untuk ditampilkan */
    private function formatIsi(array $isi): array
    {
        return array_map(function ($block) {
            if (($block['type'] ?? null) === 'image') {
                $block['images'] = array_values(array_map(fn ($img) => [
                    'path' => $img['path'],
                    'src'  => asset('storage/' . $img['path']),
                ], array_filter(
                    (array) ($block['images'] ?? []),
                    fn ($img) => ! empty($img['path'])
                )));
            }

            return $block;
        }, $isi);
    }

    /* =========================================================
       LAMPIRAN: tiap item berupa tautan (url) atau file (path)
       - file baru   : lampiran[i][file]
       - file lama   : lampiran[i][path] (harus ada di lampiran lama)
       - tautan      : lampiran[i][url]
       Halaman admin sudah tidak mengirim lampiran; bagian ini dipertahankan
       supaya data lampiran lama tetap bisa dibaca dan dibersihkan.
    ========================================================= */

    private function susunLampiran(Request $request, array $lama): array
    {
        $pathLama = array_filter(array_map(fn ($l) => $l['path'] ?? null, $lama));
        $hasil = [];

        foreach ((array) $request->input('lampiran', []) as $i => $item) {
            $label = is_array($item) ? trim((string) ($item['label'] ?? '')) : '';
            if ($label === '') {
                continue;
            }

            $file = $request->file("lampiran.$i.file");

            if ($file instanceof UploadedFile) {
                $hasil[] = [
                    'label' => $label,
                    'url'   => null,
                    'path'  => $file->store(self::LAMPIRAN_DIR, 'public'),
                ];
                continue;
            }

            $path = $item['path'] ?? null;
            if (is_string($path) && in_array($path, $pathLama, true)) {
                $hasil[] = ['label' => $label, 'url' => null, 'path' => $path];
                continue;
            }

            $url = trim((string) ($item['url'] ?? ''));
            if ($url !== '') {
                $hasil[] = ['label' => $label, 'url' => $url, 'path' => null];
            }
        }

        return $hasil;
    }

    private function hapusLampiranYangTidakDipakai(array $lama, array $baru): void
    {
        $dipakai = array_filter(array_map(fn ($l) => $l['path'] ?? null, $baru));

        foreach ($lama as $item) {
            $path = $item['path'] ?? null;
            if ($path && ! in_array($path, $dipakai, true)) {
                $this->hapus($path);
            }
        }
    }

    /* =========================================================
       FORMAT RESPONSE (path file diubah menjadi URL lengkap)
    ========================================================= */

    private function format(Informasi $item): array
    {
        return [
            'id'       => $item->id,
            'judul'    => $item->judul,
            'kategori' => $item->kategori,
            'tanggal'  => $item->tanggal?->format('Y-m-d'),
            'penulis'  => $item->penulis,
            'isi'      => $this->formatIsi($item->isi ?? []),
            'lampiran' => collect($item->lampiran ?? [])->map(fn ($l) => [
                'label' => $l['label'],
                'href'  => ! empty($l['path'])
                    ? asset('storage/' . $l['path'])
                    : ($l['url'] ?? ''),
                'path'  => $l['path'] ?? null,
            ])->values(),
            'gambar'   => $item->gambar
                ? asset('storage/' . $item->gambar)
                : null,
        ];
    }

    private function hapus(?string $path): void
    {
        if ($path && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }
}