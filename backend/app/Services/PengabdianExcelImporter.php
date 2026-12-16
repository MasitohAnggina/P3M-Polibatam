<?php

// app/Services/PengabdianExcelImporter.php

namespace App\Services;

use App\Http\Controllers\Api\PenelitianController;
use App\Models\Pengabdian;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use RuntimeException;
use Throwable;

/* Membaca semua sheet. Baris judul dicari otomatis, urutan kolom bebas.
   Baris yang sama (tahun + skema + ketua + judul) diperbarui lewat row_key. */
class PengabdianExcelImporter
{
    public const HEADERS = [
        'No', 'Tahun', 'Jenis Hibah', 'Skema', 'Nama Pengabdi', 'Judul', 'Judul PBL',
        'Jumlah Dosen', 'Jumlah Mahasiswa', 'CoE', 'Dana', 'Bidang Fokus', 'Prodi',
        'Mitra', 'KKT', 'SDGs', 'Lokasi', 'Jumlah KI', 'Jenis KI',
    ];

    private const READER_TIPE = ['xlsx' => 'Xlsx', 'xlsm' => 'Xlsx', 'xls' => 'Xls', 'csv' => 'Csv'];

    private const BARIS_CARI_HEADER = 20;

    private const ALIAS = [
        'tahun' => 'tahun', 'jenishibah' => 'kelompok', 'kelompok' => 'kelompok',
        'skema' => 'program', 'program' => 'program', 'namapengabdi' => 'ketua',
        'pengabdi' => 'ketua', 'namapeneliti' => 'ketua', 'ketua' => 'ketua',
        'ketuapengusul' => 'ketua', 'judul' => 'judul', 'judulpengabdian' => 'judul',
        'judulpbl' => 'judul_pbl', 'jumlahdosen' => 'jumlah_dosen',
        'jumlahmahasiswa' => 'jumlah_mahasiswa', 'coe' => 'coe', 'dana' => 'dana',
        'bidangfokus' => 'bidang', 'bidang' => 'bidang', 'prodi' => 'prodi',
        'programstudi' => 'prodi', 'mitra' => 'mitra', 'kkt' => 'kkt', 'sdgs' => 'sdgs',
        'lokasi' => 'lokasi', 'lokasikegiatan' => 'lokasi', 'jumlahki' => 'jumlah_ki',
        'jeniski' => 'jenis_ki',
    ];

    /* urutan penting: pola yang lebih spesifik di atas */
    private const ALIAS_POLA = [
        '/judulpbl/' => 'judul_pbl',
        '/jumlahdosen|jmldosen|dosenterlibat/' => 'jumlah_dosen',
        '/jumlahmahasiswa|jmlmahasiswa|mahasiswaterlibat/' => 'jumlah_mahasiswa',
        '/jumlahki|jmlki/' => 'jumlah_ki',
        '/jeniski|jenishki|jenishakki|kekayaanintelektual/' => 'jenis_ki',
        '/jenishibah|jenisprogram|sumberdana|sumberhibah|kategori|kelompok/' => 'kelompok',
        '/prodi|programstudi|jurusan/' => 'prodi',
        '/bidang|fokus|prioritas|tema/' => 'bidang',
        '/skema|program|jenispengabdian/' => 'program',
        '/tahun|thn|tapelaksanaan/' => 'tahun',
        '/pengabdi(?!an)|ketua|pengusul|pelaksana/' => 'ketua',
        '/judul|topik/' => 'judul',
        '/dana|anggaran|biaya|nilaihibah/' => 'dana',
        '/coe|centerofexcellence/' => 'coe',
        '/mitra|kerjasama|industri/' => 'mitra',
        '/kkt|tkt|tingkatkesiapan/' => 'kkt',
        '/sdg/' => 'sdgs',
        '/lokasi|tempat/' => 'lokasi',
    ];

    private const WAJIB = [
        'tahun' => 'Tahun', 'program' => 'Skema', 'ketua' => 'Nama Pengabdi', 'judul' => 'Judul',
    ];

    /* urutan = urutan PenelitianController::BIDANG */
    private const BIDANG_POLA = [
        '/pangan|pertanian|agro/i',
        '/energi|material|manufaktur/i',
        '/kesehatan|obat|farmasi/i',
        '/digital|\bai\b|iot|semikonduktor|rekayasa/i',
        '/pertahanan|keamanan/i',
        '/maritim/i',
        '/industri|hilirisasi/i',
        '/sosial|budaya/i',
    ];

    private const SKEMA_POLA = [
        '/penugasan\s*polibatam/i' => 'Penugasan Polibatam',
        '/\bpbl\b|problem based|project based|product based/i' => 'Hibah PBL',
        '/kemitraan masyarakat/i' => 'Pengabdian Pemberdayaan Kemitraan Masyarakat',
        '/pemberdayaan/i' => 'Pengabdian Pemberdayaan Masyarakat',
        '/iptek/i' => 'Pengabdian Penerapan Iptek Masyarakat',
        '/\bbima\b/i' => 'Pengabdian BIMA',
        '/\bcsr\b/i' => 'Pengabdian CSR',
        '/hasil penelitian/i' => 'Pengabdian Hasil Penelitian',
        '/desa wisata/i' => 'Pengabdian Desa Wisata',
        '/covid/i' => 'Pengabdian Terdampak Covid',
        '/sumber lain|hibah lain|mandiri|dana masyarakat/i' => 'Kerja Sama dan Sumber Lainnya',
        '/kerja\s*sama/i' => 'Pengabdian Kerjasama',
        '/penunjukan|penugasan/i' => 'Pengabdian Penunjukan/Penugasan',
    ];

    private const SKEMA_INTERNAL = [
        'Penugasan Polibatam', 'Hibah PBL', 'Pengabdian Pemberdayaan Masyarakat',
        'Pengabdian Kerjasama', 'Pengabdian Penunjukan/Penugasan',
        'Pengabdian Hasil Penelitian', 'Pengabdian Desa Wisata', 'Pengabdian Terdampak Covid',
    ];

    public function parse(string $path, string $ext = ''): array
    {
        $hasil = ['fatal' => null, 'total' => 0, 'rows' => [], 'errors' => [], 'warnings' => []];

        @ini_set('memory_limit', '512M');
        @set_time_limit(300);

        try {
            $kunciBaris = [];
            $terbaca = 0;

            foreach ($this->bukaFile($path, $ext)->getAllSheets() as $sheet) {
                $data = $sheet->toArray(null, true, false, false);

                if ($this->bacaSheet($sheet->getTitle(), $data, $hasil, $kunciBaris)) {
                    $terbaca++;
                }
            }
        } catch (Throwable $e) {
            Log::warning('Impor pengabdian: file tidak bisa dibaca', [
                'ext' => $ext, 'error' => $e->getMessage(),
            ]);
            $hasil['fatal'] = 'File tidak bisa dibaca. ' . $this->alasanGagal($e);

            return $hasil;
        }

        if ($terbaca === 0) {
            $hasil['fatal'] = 'Tidak ada sheet dengan kolom Tahun, Skema, Nama Pengabdi, dan Judul.';
        } elseif ($hasil['total'] === 0) {
            $hasil['fatal'] = 'Tidak ada baris data di file. Isi data di bawah judul kolom.';
        }

        return $hasil;
    }

    private function bacaSheet(string $namaSheet, array $data, array &$hasil, array &$kunciBaris): bool
    {
        $cari = $this->cariHeader($data);

        if ($cari === null) return false;

        $headerIdx = $cari['header'];
        $peta = $cari['peta'];

        $tahunSheet = preg_match('/(?<!\d)(?:19|20)\d{2}(?!\d)/', $namaSheet, $t)
            ? (int) $t[0] : null;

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
            $ketua = $this->teks($mentah['ketua'] ?? null);
            $skemaMentah = $this->teks($mentah['program'] ?? null);

            if ($judul === '') $err[] = 'Judul kosong.';
            if ($ketua === '') $err[] = 'Nama pengabdi kosong.';
            if ($skemaMentah === '') $err[] = 'Skema kosong.';

            $teksTahun = $this->teks($mentah['tahun'] ?? null);
            $tahun = null;

            if (preg_match('/\b(?:19|20)\d{2}\b/', $teksTahun, $m)) {
                $tahun = (int) $m[0];
            } elseif ($teksTahun === '' && $tahunSheet !== null) {
                $tahun = $tahunSheet;
            } else {
                $err[] = 'Tahun kosong atau bukan 4 digit angka.';
            }

            $skemaBaku = $this->samakanSkema($skemaMentah);
            $program = $skemaBaku ?? $skemaMentah;

            if ($skemaBaku === null && $skemaMentah !== '') {
                $warn[] = "Skema \"{$skemaMentah}\" tidak ada di daftar skema baku, disimpan apa adanya.";
            }

            $kelompok = $this->kelompokDariJenis($this->teks($mentah['kelompok'] ?? null));

            if ($kelompok === null && $skemaBaku !== null) {
                $kelompok = in_array($skemaBaku, self::SKEMA_INTERNAL, true) ? 'Internal' : 'Eksternal';
            }

            if ($kelompok === null) {
                $warn[] = 'Jenis Hibah kosong atau tidak dikenali (isi Internal atau Eksternal).';
            }

            $bidangMentah = $this->teks($mentah['bidang'] ?? null);
            $bidang = $this->cocokkanBidang($bidangMentah);
            $bidangOk = $bidang !== null;

            if ($bidangMentah === '') {
                $warn[] = 'Bidang Fokus kosong, pengabdian tidak tampil di box bidang halaman publik.';
            } elseif (!$bidangOk) {
                $warn[] = "Bidang Fokus \"{$bidangMentah}\" tidak sesuai 8 bidang, tidak tampil di box bidang halaman publik.";
            }

            $dataBaris = [
                'tahun'            => $tahun,
                'kelompok'         => $kelompok,
                'program'          => $this->batasi($program, 150, 'Skema', $warn),
                'ketua'            => $this->batasi($ketua, 255, 'Nama pengabdi', $warn),
                'judul'            => $this->batasi($judul, 500, 'Judul', $warn),
                'bidang'           => $bidangOk ? $bidang : $this->batasi($bidangMentah, 255, 'Bidang Fokus', $warn),
                'judul_pbl'        => $this->opsional($mentah['judul_pbl'] ?? null, 500, 'Judul PBL', $warn),
                'jumlah_dosen'     => $this->angka($mentah['jumlah_dosen'] ?? null, 'Jumlah Dosen', $warn),
                'jumlah_mahasiswa' => $this->angka($mentah['jumlah_mahasiswa'] ?? null, 'Jumlah Mahasiswa', $warn),
                'coe'              => $this->opsional($mentah['coe'] ?? null, 255, 'CoE', $warn),
                'dana'             => $this->angka($mentah['dana'] ?? null, 'Dana', $warn),
                'prodi'            => $this->opsional($mentah['prodi'] ?? null, 255, 'Prodi', $warn),
                'mitra'            => $this->opsional($mentah['mitra'] ?? null, 255, 'Mitra', $warn),
                'kkt'              => $this->opsional($mentah['kkt'] ?? null, 255, 'KKT', $warn),
                'sdgs'             => $this->opsional($mentah['sdgs'] ?? null, 255, 'SDGs', $warn),
                'lokasi'           => $this->opsional($mentah['lokasi'] ?? null, 500, 'Lokasi', $warn),
                'jumlah_ki'        => $this->angka($mentah['jumlah_ki'] ?? null, 'Jumlah KI', $warn),
                'jenis_ki'         => $this->opsional($mentah['jenis_ki'] ?? null, 255, 'Jenis KI', $warn),
            ];

            $key = null;

            if (!$err) {
                $key = $this->rowKey($tahun, $program, $ketua, $judul);

                if (isset($kunciBaris[$key])) {
                    $err[] = "Sama dengan baris {$kunciBaris[$key]} (tahun, skema, pengabdi, dan judul sama).";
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
                'baris' => $baris, 'data' => $dataBaris, 'bidang_ok' => $bidangOk, 'key' => $key,
            ];
        }

        return true;
    }

    /* Poster, video, gambar, ringkasan, anggota, dan kata kunci tidak diubah.
       Data lama (diisi manual, belum punya row_key) yang sama dipakai ulang,
       supaya tidak dobel. */
    public function simpan(array $rows): array
    {
        $dibuat = 0;
        $diperbarui = 0;

        DB::transaction(function () use ($rows, &$dibuat, &$diperbarui) {
            $manual = Pengabdian::whereNull('row_key')->get()->keyBy(
                fn (Pengabdian $p) => $this->rowKey(
                    $p->tahun,
                    $this->samakanSkema((string) $p->program) ?? (string) $p->program,
                    (string) $p->ketua,
                    (string) $p->judul
                )
            );

            foreach ($rows as $row) {
                $model = Pengabdian::where('row_key', $row['key'])->first();
                $data = $row['data'];

                if (!$model && ($model = $manual->pull($row['key']))) {
                    // sel Excel yang kosong tidak menghapus isian manual
                    $data = array_filter($data, fn ($v) => $v !== null && $v !== '');
                }

                $baru = $model === null;

                if ($baru) {
                    $model = new Pengabdian(['anggota' => [], 'kata_kunci' => [], 'poster' => []]);
                }

                $model->fill($data);
                $model->row_key = $row['key'];
                $model->save();

                $baru ? $dibuat++ : $diperbarui++;
            }
        });

        return ['dibuat' => $dibuat, 'diperbarui' => $diperbarui];
    }

    private function rowKey(mixed $tahun, string $program, string $ketua, string $judul): string
    {
        return sha1(implode('|', [
            (string) $tahun, $this->kunci($program), $this->kunci($ketua), $this->kunci($judul),
        ]));
    }

    private function bukaFile(string $path, string $ext): Spreadsheet
    {
        $utama = self::READER_TIPE[strtolower(trim($ext))] ?? null;
        $terakhir = null;

        foreach (array_unique(array_filter([$utama, 'Xlsx', 'Xls', 'Csv'])) as $tipe) {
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
            return 'Aktifkan extension=zip di php.ini lalu restart server.';
        }

        return 'Pastikan formatnya .xlsx, .xls, atau .csv yang valid. Detail: '
            . mb_substr($e->getMessage(), 0, 200);
    }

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

    private function batasi(string $nilai, int $maks, string $label, array &$warn): string
    {
        if (mb_strlen($nilai) <= $maks) return $nilai;

        $warn[] = "{$label} terlalu panjang, dipotong menjadi {$maks} karakter.";

        return mb_substr($nilai, 0, $maks);
    }

    private function opsional(mixed $nilai, int $maks, string $label, array &$warn): ?string
    {
        $teks = $this->teks($nilai);

        return $teks === '' ? null : $this->batasi($teks, $maks, $label, $warn);
    }

    private function angka(mixed $nilai, string $label, array &$warn): ?int
{
    if ($this->teks($nilai) === '') return null;

    if (is_int($nilai) || is_float($nilai)) {
        return max(0, (int) round((float) $nilai));
    }

    // sisakan angka, titik, dan koma ("Rp", spasi, dll. dibuang)
    $teks = preg_replace('/[^\d.,]/', '', (string) $nilai) ?? '';
    $teks = trim($teks, '.,');

    // buang desimal di belakang, mis. ",00" atau ".00"
    $teks = preg_replace('/[.,]\d{1,2}$/', '', $teks) ?? '';

    $digit = preg_replace('/\D/', '', $teks) ?? '';

    if ($digit === '') {
        $warn[] = "{$label} bukan angka, dikosongkan.";

        return null;
    }

    return (int) $digit;
}

    private function kelompokDariJenis(string $nilai): ?string
    {
        $kunci = $this->kunci($nilai);

        if (str_contains($kunci, 'internal')) return 'Internal';
        if (str_contains($kunci, 'eksternal') || str_contains($kunci, 'external')) return 'Eksternal';

        return null;
    }

    private function samakanSkema(string $mentah): ?string
    {
        foreach (self::SKEMA_POLA as $pola => $baku) {
            if (preg_match($pola, $mentah)) return $baku;
        }

        return null;
    }

    private function cocokkanBidang(string $mentah): ?string
    {
        if ($mentah === '') return null;

        foreach (PenelitianController::BIDANG as $bidang) {
            if ($this->kunci($bidang) === $this->kunci($mentah)) return $bidang;
        }

        foreach (self::BIDANG_POLA as $i => $pola) {
            if (preg_match($pola, $mentah)) return PenelitianController::BIDANG[$i];
        }

        return null;
    }
}