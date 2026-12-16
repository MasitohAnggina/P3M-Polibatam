<?php

namespace App\Services;

use App\Models\Hki;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use RuntimeException;
use Throwable;

/* Membaca SEMUA sheet file Excel HKI, memeriksa tiap baris, lalu menyimpannya.
   Baris judul dicari otomatis, urutan kolom bebas.

   Cara mengenali baris yang sama saat impor ulang:
   1. Kalau No. Permohonan ada -> dicocokkan lewat No. Permohonan.
   2. Kalau No. Permohonan kosong -> dicocokkan lewat row_key
      (jenis + tahun + judul).
   Jadi impor ulang memperbarui data, bukan menggandakan. */
class HkiExcelImporter
{
    public const HEADERS = [
        'No', 'Jenis HKI', 'Kategori', 'Judul', 'Inventor / Pencipta', 'No. Permohonan', 'Tahun',
    ];

    public const JENIS = ['Hak Cipta', 'Paten', 'Paten Sederhana', 'Desain Industri', 'Merek'];

    public const KATEGORI = [
        'Karya Tulis/Buku',
        'Karya Lainnya/Program Komputer',
        'Karya Audio Visual/Karya Rekaman Video',
        'Karya Tulis/Diktat',
        'Modul',
        'Buku Pedoman/Panduan/Petunjuk',
        'Karya Seni/Peta',
        'Karya Seni/Poster',
        'Karya Seni/Brosur',
        'Karya Seni – Seni Ilustrasi',
        'Karya Lainnya/Kompilasi Ciptaan',
        'Karya Seni – Alat Peraga',
        'Lainnya',
    ];

    private const READER_TIPE = ['xlsx' => 'Xlsx', 'xlsm' => 'Xlsx', 'xls' => 'Xls', 'csv' => 'Csv'];

    private const BARIS_CARI_HEADER = 20;

    private const ALIAS = [
        'jenishki' => 'jenis', 'jenis' => 'jenis', 'jenishakkekayaanintelektual' => 'jenis',
        'kategori' => 'kategori',
        'judul' => 'judul', 'judulhki' => 'judul',
        'inventor' => 'inventor', 'inventorpencipta' => 'inventor', 'pencipta' => 'inventor',
        'namainventor' => 'inventor', 'penemu' => 'inventor',
        'nopermohonan' => 'nomor', 'nomorpermohonan' => 'nomor', 'nomor' => 'nomor',
        'tahun' => 'tahun',
    ];

    /* urutan penting: pola yang lebih spesifik di atas */
    private const ALIAS_POLA = [
        '/permohonan|noreg|registrasi/' => 'nomor',
        '/inventor|pencipta|penemu/' => 'inventor',
        '/kategori|klasifikasi/' => 'kategori',
        '/jenis/' => 'jenis',
        '/judul/' => 'judul',
        '/tahun|thn/' => 'tahun',
    ];

    /* Kolom wajib. 'nomor' (No. Permohonan) sengaja TIDAK wajib. */
    private const WAJIB = [
        'jenis' => 'Jenis HKI', 'judul' => 'Judul', 'inventor' => 'Inventor / Pencipta',
        'tahun' => 'Tahun',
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
            Log::warning('Impor HKI: file tidak bisa dibaca', ['ext' => $ext, 'error' => $e->getMessage()]);
            $hasil['fatal'] = 'File tidak bisa dibaca. ' . $this->alasanGagal($e);

            return $hasil;
        }

        if ($sheetTerbaca === 0) {
            $hasil['fatal'] = 'Tidak ada sheet dengan kolom Jenis HKI, Judul, Inventor, dan Tahun.';
        } elseif ($hasil['total'] === 0) {
            $hasil['fatal'] = 'Tidak ada baris data di file. Isi data di bawah judul kolom.';
        }

        return $hasil;
    }

    /* Kunci untuk mengenali baris yang sama: jenis + tahun + judul */
    public static function kunciBaris(?string $jenis, int|string|null $tahun, ?string $judul): string
    {
        $n = fn ($v) => preg_replace('/[^a-z0-9]/', '', mb_strtolower((string) $v)) ?? '';

        return sha1($n($jenis) . '|' . $n($tahun) . '|' . $n($judul));
    }

    private function bacaSheet(string $namaSheet, array $data, array &$hasil, array &$kunciBaris): bool
    {
        $cari = $this->cariHeader($data);

        if ($cari === null) return false;

        $headerIdx = $cari['header'];
        $peta = $cari['peta'];

        // tahun cadangan dari nama sheet, mis. "2024"
        $tahunSheet = preg_match('/(?<!\d)(?:19|20)\d{2}(?!\d)/', $namaSheet, $t) ? (int) $t[0] : null;

        $hilang = [];
        foreach (self::WAJIB as $field => $label) {
            if ($field === 'tahun' && $tahunSheet !== null) continue;
            if (!isset($peta[$field])) $hilang[] = $label;
        }

        if ($hilang) {
            if (count($peta) >= 3) {
                $hasil['warnings'][] = [
                    'baris' => "{$namaSheet} - " . ($headerIdx + 1),
                    'pesan' => ['Sheet dilewati, kolom tidak ditemukan: ' . implode(', ', $hilang) . '.'],
                ];
            }

            return false;
        }

        for ($i = $headerIdx + 1; $i < count($data); $i++) {
            $baris = "{$namaSheet} - " . ($i + 1);

            $mentah = [];
            foreach ($peta as $field => $kolom) {
                $mentah[$field] = $data[$i][$kolom] ?? null;
            }

            if ($this->semuaKosong($mentah)) continue;

            $hasil['total']++;
            $err = [];
            $warn = [];

            $judul = $this->teks($mentah['judul'] ?? null);
            $nomor = $this->teks($mentah['nomor'] ?? null);
            $jenisMentah = $this->teks($mentah['jenis'] ?? null);

            if ($judul === '') $err[] = 'Judul kosong.';
            if (mb_strlen($nomor) > 100) $err[] = 'No. Permohonan lebih dari 100 karakter.';
            if (mb_strlen($judul) > 500) {
                $warn[] = 'Judul terlalu panjang, dipotong menjadi 500 karakter.';
                $judul = mb_substr($judul, 0, 500);
            }

            // Jenis HKI
            $jenis = $jenisMentah !== '' ? $this->samakanJenis($jenisMentah) : null;
            if ($jenisMentah === '') {
                $err[] = 'Jenis HKI kosong.';
            } elseif ($jenis === null) {
                $err[] = "Jenis HKI \"{$jenisMentah}\" tidak dikenali (pilih: " . implode(', ', self::JENIS) . ').';
            }

            // Tahun
            $teksTahun = $this->teks($mentah['tahun'] ?? null);
            $tahun = null;

            if (preg_match('/\b(?:19|20)\d{2}\b/', $teksTahun, $m)) {
                $tahun = (int) $m[0];
            } elseif ($teksTahun === '' && $tahunSheet !== null) {
                $tahun = $tahunSheet;
            } else {
                $err[] = 'Tahun kosong atau bukan 4 digit angka.';
            }

            // Inventor: dipisah titik koma atau baris baru (koma TIDAK dipakai
            // sebagai pemisah karena dipakai di gelar, mis. "Budi, S.T., M.T.")
            $inventor = $this->pecahInventor($mentah['inventor'] ?? null, $warn);
            if (!$inventor) $err[] = 'Inventor / Pencipta kosong.';

            // Kategori (opsional)
            $kategoriMentah = $this->teks($mentah['kategori'] ?? null);
            $kategori = $kategoriMentah === '' ? null : $this->samakanKategori($kategoriMentah);
            if ($kategori !== null && mb_strlen($kategori) > 255) {
                $kategori = mb_substr($kategori, 0, 255);
                $warn[] = 'Kategori terlalu panjang, dipotong menjadi 255 karakter.';
            }

            // No. Permohonan opsional: kosong disimpan sebagai NULL
            $nomorFinal = $nomor !== '' ? $nomor : null;

            $key = null;
            $rowKey = null;

            if (!$err) {
                $rowKey = self::kunciBaris($jenis, $tahun, $judul);

                // dipakai untuk mendeteksi baris ganda DI DALAM file
                $key = $nomorFinal !== null
                    ? 'n:' . mb_strtolower($nomorFinal)
                    : 'r:' . $rowKey;

                if (isset($kunciBaris[$key])) {
                    $err[] = $nomorFinal !== null
                        ? "No. Permohonan sama dengan baris {$kunciBaris[$key]}."
                        : "Data sama (jenis, tahun, dan judul) dengan baris {$kunciBaris[$key]}.";
                }
            }

            if ($err) {
                $hasil['errors'][] = ['baris' => $baris, 'pesan' => $err];
                continue;
            }

            $kunciBaris[$key] = $baris;

            if ($warn) {
                $hasil['warnings'][] = ['baris' => $baris, 'pesan' => $warn];
            }

            $hasil['rows'][] = [
                'baris' => $baris,
                'key'   => $key,
                'data'  => [
                    'jenis'            => $jenis,
                    'kategori'         => $kategori,
                    'judul'            => $judul,
                    'inventor'         => $inventor,
                    'nomor_permohonan' => $nomorFinal,
                    'tahun'            => $tahun,
                    'row_key'          => $rowKey,
                ],
            ];
        }

        return true;
    }

    /* ================= SIMPAN ================= */

    /* Foto (gambar) tidak diubah.
       Urutan mencari data lama:
       1. lewat No. Permohonan (kalau baris punya nomor)
       2. lewat row_key pada data yang nomornya masih kosong
          (jadi kalau nomor baru diisi di Excel, data lama diperbarui,
          bukan dibuat ganda)
       3. kalau tidak ada yang cocok -> data baru */
    public function simpan(array $rows): array
    {
        $dibuat = 0;
        $diperbarui = 0;

        DB::transaction(function () use ($rows, &$dibuat, &$diperbarui) {
            foreach ($rows as $row) {
                $data = $row['data'];
                $model = null;

                if ($data['nomor_permohonan'] !== null) {
                    $model = Hki::where('nomor_permohonan', $data['nomor_permohonan'])->first();
                }

                if (!$model) {
                    $model = Hki::where('row_key', $data['row_key'])
                        ->whereNull('nomor_permohonan')
                        ->first();
                }

                $model ??= new Hki();
                $baru = !$model->exists;

                $model->fill($data)->save();

                $baru ? $dibuat++ : $diperbarui++;
            }
        });

        return ['dibuat' => $dibuat, 'diperbarui' => $diperbarui];
    }

    /* ================= MEMBUKA FILE ================= */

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

    /* ================= BARIS JUDUL ================= */

    private function cariHeader(array $data): ?array
    {
        $terbaik = null;
        $batas = min(count($data), self::BARIS_CARI_HEADER);

        for ($i = 0; $i < $batas; $i++) {
            $peta = $this->petakanKolom($data[$i]);

            if (!$peta) continue;

            $skor = count($peta) + 10 * count(array_intersect_key($peta, self::WAJIB));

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

    /* ================= FUNGSI BANTU ================= */

    private function kunci(string $nilai): string
    {
        return preg_replace('/[^a-z0-9]/', '', mb_strtolower($nilai)) ?? '';
    }

    private function teks(mixed $nilai): string
    {
        if ($nilai === null) return '';
        if (is_float($nilai) && floor($nilai) === $nilai) return (string) (int) $nilai;
        if (is_bool($nilai)) return $nilai ? '1' : '';

        return trim(preg_replace('/\s+/u', ' ', (string) $nilai) ?? '');
    }

    private function semuaKosong(array $mentah): bool
    {
        foreach ($mentah as $nilai) {
            if ($this->teks($nilai) !== '') return false;
        }

        return true;
    }

    private function samakanJenis(string $mentah): ?string
    {
        $k = $this->kunci($mentah);

        // "sederhana" dicek sebelum "paten"
        if (str_contains($k, 'sederhana')) return 'Paten Sederhana';
        if (str_contains($k, 'paten')) return 'Paten';
        if (str_contains($k, 'cipta')) return 'Hak Cipta';
        if (str_contains($k, 'desain') || str_contains($k, 'industri')) return 'Desain Industri';
        if (str_contains($k, 'merek') || str_contains($k, 'merk')) return 'Merek';

        return null;
    }

    /* Nama kategori baku kalau cocok, selain itu disimpan apa adanya */
    private function samakanKategori(string $mentah): string
    {
        $k = $this->kunci($mentah);

        foreach (self::KATEGORI as $baku) {
            if ($this->kunci($baku) === $k) return $baku;
        }

        return $mentah;
    }

    /* Teks mentah dipakai (bukan teks()) supaya baris baru dalam sel tidak hilang */
    private function pecahInventor(mixed $nilai, array &$warn): array
    {
        if ($nilai === null) return [];

        $daftar = [];

        foreach (preg_split('/[\r\n;]+/u', (string) $nilai) ?: [] as $nama) {
            $nama = trim(preg_replace('/\s+/u', ' ', $nama) ?? '');
            if ($nama === '') continue;

            if (mb_strlen($nama) > 255) {
                $nama = mb_substr($nama, 0, 255);
                $warn[] = 'Ada nama inventor lebih dari 255 karakter, dipotong.';
            }

            $daftar[mb_strtolower($nama)] = $nama; // buang nama ganda
        }

        return array_values($daftar);
    }
}