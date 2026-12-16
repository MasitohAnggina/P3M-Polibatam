<?php

// app/Services/PublikasiExcelImporter.php

namespace App\Services;

use App\Models\Publikasi;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use RuntimeException;
use Throwable;

/* Membaca SEMUA sheet file Excel publikasi, memeriksa tiap baris, lalu menyimpannya.
   Baris judul dicari otomatis di tiap sheet, urutan kolom bebas.
   Baris yang sama (tahun + jenis + judul, atau link yang sama) diperbarui.
   Sampul dan file bukti TIDAK pernah diubah oleh impor. */
class PublikasiExcelImporter
{
    /* Urutan kolom di template dan ekspor */
    public const HEADERS = [
        'No', 'Tahun', 'Jenis Publikasi', 'Judul', 'Penulis', 'Nama Jurnal / Prosiding',
        'Rincian Terbitan', 'Indeks', 'Link / DOI', 'Ringkasan',
        'Kategori E-Book', 'Jumlah Halaman', 'ISBN', 'e-ISBN',
    ];

    public const KATEGORI_EBOOK = ['E-Book Referensi', 'E-Book Ajar'];

    private const EBOOK = 'E-Book';

    private const READER_TIPE = ['xlsx' => 'Xlsx', 'xlsm' => 'Xlsx', 'xls' => 'Xls', 'csv' => 'Csv'];

    private const BARIS_CARI_HEADER = 20;

    private const ALIAS = [
        'tahun' => 'year', 'tahunterbit' => 'year',
        'jenispublikasi' => 'category', 'kategori' => 'category', 'jenis' => 'category',
        'judul' => 'title', 'judulpublikasi' => 'title', 'judulartikel' => 'title',
        'penulis' => 'authors', 'namapenulis' => 'authors',
        'namajurnalprosiding' => 'source_name', 'namajurnal' => 'source_name', 'penerbit' => 'source_name',
        'rincianterbitan' => 'source_detail', 'indeks' => 'indeks',
        'linkdoi' => 'href', 'link' => 'href', 'doi' => 'href', 'url' => 'href',
        'ringkasan' => 'description', 'abstrak' => 'description', 'deskripsi' => 'description',
        'kategoriebook' => 'book_category', 'jumlahhalaman' => 'pages', 'isbn' => 'isbn', 'eisbn' => 'eisbn',
    ];

    /* urutan penting: pola yang lebih spesifik di atas */
    private const ALIAS_POLA = [
        '/kategori.*book|jenis.*book|kategoribuku/' => 'book_category',
        '/eisbn/' => 'eisbn',
        '/isbn/' => 'isbn',
        '/halaman/' => 'pages',
        '/link|doi|url|tautan/' => 'href',
        '/indeks|index|sinta|quartile|peringkat/' => 'indeks',
        '/jenis|kategori/' => 'category',
        '/rincian|volume|terbitan/' => 'source_detail',
        '/penulis|author|pengarang/' => 'authors',
        '/jurnal|prosiding|sumber|penerbit|konferensi|seminar/' => 'source_name',
        '/judul|title/' => 'title',
        '/tahun|thn|year/' => 'year',
        '/ringkasan|abstrak|deskripsi/' => 'description',
    ];

    /* dipakai kalau nama jenis tidak persis sama; urutan penting */
    private const KATEGORI_POLA = [
        '/e-?\s?book|buku/i' => 'E-Book',
        '/(seminar|konferensi|conference).*(internasional|international)|(internasional|international).*(seminar|konferensi|conference)/i' => 'Seminar Internasional',
        '/(seminar|konferensi).*nasional/i' => 'Seminar Nasional',
        '/(jurnal|journal).*(internasional|international)|(internasional|international).*(jurnal|journal)/i' => 'Jurnal Internasional bereputasi',
        '/jurnal.*nasional|sinta/i' => 'Jurnal Nasional',
        '/prosiding|proceeding/i' => 'Prosiding',
    ];

    /* ================= PARSE ================= */

    public function parse(string $path, string $ext = ''): array
    {
        $hasil = ['fatal' => null, 'total' => 0, 'rows' => [], 'errors' => [], 'warnings' => []];

        @ini_set('memory_limit', '512M');
        @set_time_limit(300);

        try {
            $spreadsheet = $this->bukaFile($path, $ext);
            $kunciBaris = [];
            $sheetTerbaca = 0;

            foreach ($spreadsheet->getAllSheets() as $sheet) {
                if ($this->bacaSheet($sheet->getTitle(), $sheet->toArray(null, true, false, false), $hasil, $kunciBaris)) {
                    $sheetTerbaca++;
                }
            }
        } catch (Throwable $e) {
            Log::warning('Impor publikasi: file tidak bisa dibaca', ['ext' => $ext, 'error' => $e->getMessage()]);
            $hasil['fatal'] = 'File tidak bisa dibaca. ' . $this->alasanGagal($e);

            return $hasil;
        }

        if ($sheetTerbaca === 0) {
            $hasil['fatal'] = 'Tidak ada sheet dengan kolom Tahun, Jenis Publikasi, Judul, dan Penulis.';
        } elseif ($hasil['total'] === 0) {
            $hasil['fatal'] = 'Tidak ada baris data di file. Isi data di bawah judul kolom.';
        }

        return $hasil;
    }

    /* Membaca satu sheet. false = sheet dilewati. */
    private function bacaSheet(string $namaSheet, array $data, array &$hasil, array &$kunciBaris): bool
    {
        $cari = $this->cariHeader($data);

        if ($cari === null) return false;

        ['header' => $headerIdx, 'peta' => $peta] = $cari;

        // cadangan dari nama sheet, mis. "2024" atau "Jurnal Nasional"
        $tahunSheet = preg_match('/(?<!\d)(?:19|20)\d{2}(?!\d)/', $namaSheet, $t) ? (int) $t[0] : null;
        $jenisSheet = $this->cocokkanKategori($namaSheet);

        $hilang = [];
        if (!isset($peta['title'])) $hilang[] = 'Judul';
        if (!isset($peta['authors'])) $hilang[] = 'Penulis';
        if (!isset($peta['year']) && $tahunSheet === null) $hilang[] = 'Tahun';
        if (!isset($peta['category']) && $jenisSheet === null) $hilang[] = 'Jenis Publikasi';

        if ($hilang) {
            if (count($peta) >= 3) {
                $hasil['warnings'][] = [
                    'baris' => "{$namaSheet} - " . ($headerIdx + 1),
                    'pesan' => ['Sheet dilewati, kolom tidak ditemukan: ' . implode(', ', $hilang) . '.'],
                ];
            }

            return false;
        }

        $tahunMaks = now()->year + 1;

        for ($i = $headerIdx + 1; $i < count($data); $i++) {
            $baris = "{$namaSheet} - " . ($i + 1);

            $mentah = [];
            foreach ($peta as $field => $kolom) {
                $mentah[$field] = $this->teks($data[$i][$kolom] ?? null);
            }

            if (implode('', $mentah) === '') continue;

            $hasil['total']++;
            $err = [];
            $warn = [];
            $abaikan = []; // kolom yang nilai lamanya dipertahankan

            $judul = $mentah['title'] ?? '';
            $penulis = $mentah['authors'] ?? '';

            if ($judul === '') $err[] = 'Judul kosong.';
            if ($penulis === '') $err[] = 'Penulis kosong.';

            $teksTahun = $mentah['year'] ?? '';
            $tahun = null;

            if (preg_match('/\b(?:19|20)\d{2}\b/', $teksTahun, $m)) {
                $tahun = (int) $m[0];
            } elseif ($teksTahun === '') {
                $tahun = $tahunSheet;
            }

            if ($tahun === null || $tahun < 1990 || $tahun > $tahunMaks) {
                $err[] = "Tahun harus 4 digit antara 1990 dan {$tahunMaks}.";
            }

            $teksJenis = $mentah['category'] ?? '';
            $jenis = $teksJenis === '' ? $jenisSheet : $this->cocokkanKategori($teksJenis);

            if ($jenis === null) {
                $err[] = $teksJenis === ''
                    ? 'Jenis Publikasi kosong.'
                    : "Jenis Publikasi \"{$teksJenis}\" tidak dikenali.";
            }

            $sumber = $mentah['source_name'] ?? '';

            if ($sumber === '') {
                if ($jenis === self::EBOOK) {
                    $sumber = self::EBOOK;
                    $abaikan[] = 'source_name';
                } elseif ($jenis !== null) {
                    $err[] = 'Nama Jurnal / Prosiding kosong.';
                }
            }

            $rincian = $mentah['source_detail'] ?? '';

            if ($jenis === self::EBOOK) {
                $gabungan = self::gabungRincianBuku(
                    $mentah['book_category'] ?? '',
                    $mentah['pages'] ?? '',
                    $mentah['isbn'] ?? '',
                    $mentah['eisbn'] ?? '',
                );
                if ($gabungan !== '') $rincian = $gabungan;
            }

            $link = $this->rapikanLink($mentah['href'] ?? '');

            if ($link === false) {
                $warn[] = 'Link / DOI bukan alamat yang valid, tidak diisi.';
                $abaikan[] = 'href';
                $link = null;
            }

            if ($err) {
                $hasil['errors'][] = ['baris' => $baris, 'pesan' => $err];
                continue;
            }

            $dataBaris = [
                'year'          => $tahun,
                'category'      => $jenis,
                'title'         => $this->batasi($judul, 255, 'Judul', $warn),
                'authors'       => $this->batasi($penulis, 2000, 'Penulis', $warn),
                'source_name'   => $this->batasi($sumber, 255, 'Nama Jurnal / Prosiding', $warn),
                'source_detail' => $this->batasi($rincian, 255, 'Rincian Terbitan', $warn) ?: null,
                'indeks'        => $this->batasi($mentah['indeks'] ?? '', 50, 'Indeks', $warn) ?: null,
                'description'   => $this->batasi($mentah['description'] ?? '', 5000, 'Ringkasan', $warn) ?: null,
                'href'          => $link,
            ];

            $key = Publikasi::makeRowKey($tahun, $jenis, $dataBaris['title']);

            if (isset($kunciBaris[$key])) {
                $hasil['errors'][] = [
                    'baris' => $baris,
                    'pesan' => ["Sama dengan baris {$kunciBaris[$key]} (tahun, jenis, dan judul sama)."],
                ];
                continue;
            }

            $kunciBaris[$key] = $baris;

            if ($warn) $hasil['warnings'][] = ['baris' => $baris, 'pesan' => $warn];

            /* Saat memperbarui, kolom yang tidak ada di file tidak disentuh */
            $ubah = ['year', 'category', 'title', 'authors'];
            foreach (['source_name', 'indeks', 'description', 'href'] as $kolom) {
                if (isset($peta[$kolom])) $ubah[] = $kolom;
            }
            $adaRincian = isset($peta['source_detail'])
                || ($jenis === self::EBOOK && array_intersect_key($peta, array_flip(['book_category', 'pages', 'isbn', 'eisbn'])));
            if ($adaRincian) $ubah[] = 'source_detail';

            $hasil['rows'][] = [
                'baris' => $baris,
                'data'  => $dataBaris,
                'ubah'  => array_values(array_diff($ubah, $abaikan)),
                'key'   => $key,
            ];
        }

        return true;
    }

    /* ================= SIMPAN ================= */

    public function simpan(array $rows): array
    {
        $dibuat = 0;
        $diperbarui = 0;

        DB::transaction(function () use ($rows, &$dibuat, &$diperbarui) {
            $cocok = [];    // nomor urut baris => Publikasi yang sudah ada
            $terpakai = []; // id yang sudah dipasangkan

            // 1) cocokkan lewat tahun + jenis + judul
            foreach ($rows as $i => $row) {
                $model = Publikasi::where('row_key', $row['key'])->whereNotIn('id', $terpakai)->first();

                if ($model) {
                    $cocok[$i] = $model;
                    $terpakai[] = $model->id;
                }
            }

            // 2) judul diperbaiki di Excel: cocokkan lewat link, hanya kalau link itu unik
            $jumlahLink = array_count_values(array_filter(array_map(fn ($r) => $r['data']['href'], $rows)));

            foreach ($rows as $i => $row) {
                $link = $row['data']['href'];

                if (isset($cocok[$i]) || !$link || $jumlahLink[$link] > 1) continue;

                $calon = Publikasi::where('href', $link)->whereNotIn('id', $terpakai)->limit(2)->get();

                if ($calon->count() === 1) {
                    $cocok[$i] = $calon->first();
                    $terpakai[] = $calon->first()->id;
                }
            }

            foreach ($rows as $i => $row) {
                $model = $cocok[$i] ?? null;

                if ($model) {
                    $judulLama = $model->title;
                    $model->fill(array_intersect_key($row['data'], array_flip($row['ubah'])));

                    if ($model->title !== $judulLama) {
                        $model->slug = Publikasi::makeSlug($model->title, $model->id);
                    }
                    $diperbarui++;
                } else {
                    $model = new Publikasi($row['data']);
                    $model->slug = Publikasi::makeSlug($row['data']['title']);
                    $dibuat++;
                }

                $model->row_key = $row['key'];
                $model->save();
            }
        });

        return ['dibuat' => $dibuat, 'diperbarui' => $diperbarui];
    }

    /* ================= E-BOOK ================= */

    /* Format teks harus sama dengan composeBookDetail() di halaman admin */
    public static function gabungRincianBuku(string $kategori, string $halaman, string $isbn, string $eisbn): string
    {
        $bagian = [];

        if ($kategori !== '') {
            $k = mb_strtolower($kategori);
            if (str_contains($k, 'referensi')) $bagian[] = 'Kategori e-book referensi';
            elseif (str_contains($k, 'ajar')) $bagian[] = 'Kategori e-book ajar';
        }

        $halaman = preg_replace('/\D/', '', $halaman);
        if ($halaman !== '') $bagian[] = "{$halaman} halaman";

        if ($isbn !== '' && $eisbn !== '') $bagian[] = "ISBN: {$isbn} dan e-ISBN: {$eisbn}";
        elseif ($isbn !== '') $bagian[] = "ISBN: {$isbn}";
        elseif ($eisbn !== '') $bagian[] = "e-ISBN: {$eisbn}";

        return implode(', ', $bagian);
    }

    /* Kebalikannya, untuk ekspor. null = teks bebas, biarkan di Rincian Terbitan. */
    public static function uraiRincianBuku(string $teks): ?array
    {
        $ambil = fn (string $pola) => preg_match($pola, $teks, $m) ? $m[1] : '';

        $kategori = mb_strtolower($ambil('/Kategori (?:e-book|buku) (referensi|ajar)/i'));
        $hasil = [
            $kategori === '' ? '' : 'E-Book ' . ucfirst($kategori),
            $ambil('/(\d+)\s*halaman/i'),
            $ambil('/(?:^|[\s,])ISBN:\s*([\dXx-]+)/i'),
            $ambil('/e-ISBN:\s*([\dXx-]+)/i'),
        ];

        return self::gabungRincianBuku(...$hasil) === $teks ? $hasil : null;
    }

    /* ================= FUNGSI BANTU ================= */

    /* null = kosong, false = tidak valid */
    private function rapikanLink(string $nilai): string|false|null
    {
        if ($nilai === '' || $nilai === '-') return null;

        $nilai = preg_replace('/^doi\s*:\s*/i', '', $nilai);

        if (str_starts_with($nilai, '10.')) $nilai = 'https://doi.org/' . $nilai;
        elseif (preg_match('/^(www\.|doi\.org\/)/i', $nilai)) $nilai = 'https://' . $nilai;

        $valid = preg_match('/^https?:\/\/\S+$/i', $nilai) && mb_strlen($nilai) <= 500;

        return $valid ? $nilai : false;
    }

    private function cocokkanKategori(string $mentah): ?string
    {
        $kunci = $this->kunci($mentah);

        foreach (Publikasi::KATEGORI as $kategori) {
            if ($this->kunci($kategori) === $kunci) return $kategori;
        }

        foreach (self::KATEGORI_POLA as $pola => $kategori) {
            if (preg_match($pola, $mentah)) return $kategori;
        }

        return null;
    }

    private function cariHeader(array $data): ?array
    {
        $terbaik = null;
        $batas = min(count($data), self::BARIS_CARI_HEADER);

        for ($i = 0; $i < $batas; $i++) {
            $peta = $this->petakanKolom($data[$i]);

            if (!$peta) continue;

            $skor = count($peta) + 10 * count(array_intersect_key($peta, array_flip(['title', 'authors', 'year', 'category'])));

            if ($terbaik === null || $skor > $terbaik['skor']) {
                $terbaik = ['header' => $i, 'peta' => $peta, 'skor' => $skor];
            }
        }

        return $terbaik;
    }

    private function petakanKolom(array $baris): array
    {
        $peta = [];
        $terpakai = [];

        foreach ($baris as $i => $judulKolom) {
            $nama = self::ALIAS[$this->kunci($this->teks($judulKolom))] ?? null;

            if ($nama !== null && !isset($peta[$nama])) {
                $peta[$nama] = $i;
                $terpakai[$i] = true;
            }
        }

        foreach ($baris as $i => $judulKolom) {
            if (isset($terpakai[$i])) continue;

            $kunci = $this->kunci($this->teks($judulKolom));
            if ($kunci === '') continue;

            foreach (self::ALIAS_POLA as $pola => $nama) {
                if (!isset($peta[$nama]) && preg_match($pola, $kunci)) {
                    $peta[$nama] = $i;
                    break;
                }
            }
        }

        return $peta;
    }

    private function bukaFile(string $path, string $ext): Spreadsheet
    {
        $utama = self::READER_TIPE[strtolower(trim($ext))] ?? null;
        $urutan = array_unique(array_filter([$utama, 'Xlsx', 'Xls', 'Csv']));
        $terakhir = null;

        foreach ($urutan as $tipe) {
            try {
                $reader = IOFactory::createReader($tipe);

                if (!$reader->canRead($path)) continue;

                $reader->setReadDataOnly(true);

                return $reader->load($path);
            } catch (Throwable $e) {
                $terakhir = $e;
            }
        }

        throw $terakhir ?? new RuntimeException('Format file tidak dikenali sebagai Excel atau CSV.');
    }

    private function alasanGagal(Throwable $e): string
    {
        if (!class_exists(\ZipArchive::class)) {
            return 'Ekstensi PHP "zip" belum aktif di server, padahal wajib untuk membaca .xlsx. '
                . 'Aktifkan extension=zip di php.ini lalu restart server.';
        }

        $pesan = trim($e->getMessage());
        $dasar = 'Pastikan formatnya .xlsx, .xls, atau .csv yang valid.';

        return $pesan === '' ? $dasar : $dasar . ' Detail: ' . mb_substr($pesan, 0, 200);
    }

    private function kunci(string $nilai): string
    {
        return preg_replace('/[^a-z0-9]/', '', mb_strtolower($nilai)) ?? '';
    }

    private function teks(mixed $nilai): string
    {
        if ($nilai === null) return '';
        if (is_float($nilai) && floor($nilai) === $nilai) return number_format($nilai, 0, '', '');
        if (is_bool($nilai)) return $nilai ? '1' : '';

        return trim(preg_replace('/\s+/u', ' ', (string) $nilai) ?? '');
    }

    private function batasi(string $nilai, int $maks, string $label, array &$warn): string
    {
        if (mb_strlen($nilai) <= $maks) return $nilai;

        $warn[] = "{$label} terlalu panjang, dipotong menjadi {$maks} karakter.";

        return mb_substr($nilai, 0, $maks);
    }
}