<?php

// app/Http/Controllers/Api/PengabdianImportController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Pengabdian;
use App\Services\PengabdianExcelImporter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Cell\DataValidation;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PengabdianImportController extends Controller
{
    private const PREVIEW_LIMIT = 100;

    /* judul kolom (huruf kecil, tanpa spasi/simbol) -> nama kolom di database.
       Dipakai export supaya isi tiap kolom mengikuti HEADERS importer,
       apa pun urutannya. */
    private const PETA_KOLOM = [
        'tahun'            => 'tahun',
        'jenishibah'       => 'kelompok',
        'kelompok'         => 'kelompok',
        'skema'            => 'program',
        'program'          => 'program',
        'namapeneliti'     => 'ketua',
        'namapengabdi'     => 'ketua',
        'peneliti'         => 'ketua',
        'ketua'            => 'ketua',
        'ketuapengusul'    => 'ketua',
        'judul'            => 'judul',
        'judulpbl'         => 'judul_pbl',
        'jumlahdosen'      => 'jumlah_dosen',
        'jumlahmahasiswa'  => 'jumlah_mahasiswa',
        'coe'              => 'coe',
        'dana'             => 'dana',
        'bidangfokus'      => 'bidang',
        'bidang'           => 'bidang',
        'prodi'            => 'prodi',
        'programstudi'     => 'prodi',
        'mitra'            => 'mitra',
        'kkt'              => 'kkt',
        'sdgs'             => 'sdgs',
        'lokasi'           => 'lokasi',
        'lokasikegiatan'   => 'lokasi',
        'jumlahki'         => 'jumlah_ki',
        'jeniski'          => 'jenis_ki',
    ];

    /* kolom yang harus ditulis sebagai angka */
    private const KOLOM_ANGKA = ['tahun', 'jumlah_dosen', 'jumlah_mahasiswa', 'dana', 'jumlah_ki'];

    public function preview(Request $request, PengabdianExcelImporter $importer): JsonResponse
    {
        $file = $this->validasiFile($request);
        $hasil = $importer->parse($file->getRealPath(), $file->getClientOriginalExtension());

        if ($hasil['fatal']) {
            return response()->json(['message' => $hasil['fatal']], 422);
        }

        $contoh = collect($hasil['rows'])
            ->take(self::PREVIEW_LIMIT)
            ->map(fn ($row) => [
                'baris'     => $row['baris'],
                'tahun'     => $row['data']['tahun'],
                'kelompok'  => $row['data']['kelompok'],
                'program'   => $row['data']['program'],
                'ketua'     => $row['data']['ketua'],
                'judul'     => $row['data']['judul'],
                'bidang'    => $row['data']['bidang'],
                'bidang_ok' => $row['bidang_ok'],
            ])
            ->values();

        return response()->json([
            'data' => [
                'total'    => $hasil['total'],
                'valid'    => count($hasil['rows']),
                'errors'   => $hasil['errors'],
                'warnings' => $hasil['warnings'],
                'contoh'   => $contoh,
            ],
        ]);
    }

    public function commit(Request $request, PengabdianExcelImporter $importer): JsonResponse
    {
        $file = $this->validasiFile($request);
        $hasil = $importer->parse($file->getRealPath(), $file->getClientOriginalExtension());

        if ($hasil['fatal']) {
            return response()->json(['message' => $hasil['fatal']], 422);
        }

        if (count($hasil['rows']) === 0) {
            return response()->json(['message' => 'Tidak ada baris valid yang bisa disimpan.'], 422);
        }

        $simpan = $importer->simpan($hasil['rows']);

        return response()->json([
            'message' => 'Impor selesai.',
            'data'    => [
                'dibuat'     => $simpan['dibuat'],
                'diperbarui' => $simpan['diperbarui'],
                'dilewati'   => count($hasil['errors']),
            ],
        ]);
    }

    public function template(): StreamedResponse
    {
        $spreadsheet = new Spreadsheet();

        $this->siapkanSheet($spreadsheet);

        return response()->streamDownload(function () use ($spreadsheet) {
            (new Xlsx($spreadsheet))->save('php://output');
        }, 'template-pengabdian.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    /* Ekspor: GET = semua data pengabdian. POST dengan field "ids" (mis. "3,7,12")
       = hanya data yang sedang tampil sesuai filter admin. Kolom dan urutannya sama
       dengan template, jadi file hasilnya bisa diperbaiki lalu diimpor ulang
       (baris yang sama diperbarui lewat row_key, bukan dobel).
       Poster, video, ringkasan, anggota, dan kata kunci tidak ikut karena
       memang tidak berasal dari Excel. */
    public function export(Request $request): StreamedResponse
    {
        @ini_set('memory_limit', '512M');
        @set_time_limit(300);

        $request->validate(['ids' => ['nullable', 'string', 'regex:/^\d+(,\d+)*$/']]);

        $ids = $request->filled('ids')
            ? array_map('intval', explode(',', $request->input('ids')))
            : null;

        $query = Pengabdian::query()
            ->when($ids !== null, fn ($q) => $q->whereIntegerInRaw('id', $ids));

        $spreadsheet = new Spreadsheet();

        // dropdown minimal sampai baris 1000, atau sampai baris data terakhir kalau lebih banyak
        $sheet = $this->siapkanSheet($spreadsheet, max(1000, (clone $query)->count() + 1));

        $baris = 2;
        $no = 1;

        foreach ($query->orderByDesc('tahun')->orderByDesc('id')->cursor() as $item) {
            $nilai = [];

            // isi mengikuti urutan PengabdianExcelImporter::HEADERS
            foreach (PengabdianExcelImporter::HEADERS as $header) {
                $nilai[] = $this->nilaiKolom($header, $item, $no);
            }

            $this->isiBaris($sheet, $baris, $nilai);

            $baris++;
            $no++;
        }

        $namaFile = 'data-pengabdian-' . now()->format('Y-m-d') . '.xlsx';

        return response()->streamDownload(function () use ($spreadsheet) {
            (new Xlsx($spreadsheet))->save('php://output');
        }, $namaFile, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    /* ========================================================= */

    /* Sheet "Pengabdian" (judul kolom + dropdown) dan sheet "Daftar" (tersembunyi).
       Dipakai bersama oleh template() dan export() supaya keduanya selalu identik. */
    private function siapkanSheet(Spreadsheet $spreadsheet, int $sampaiBaris = 1000): Worksheet
    {
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Pengabdian');
        $sheet->fromArray(PengabdianExcelImporter::HEADERS, null, 'A1');

        $akhir = chr(ord('A') + count(PengabdianExcelImporter::HEADERS) - 1);

        $sheet->getStyle("A1:{$akhir}1")->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '31551F']],
        ]);

        foreach (range('A', $akhir) as $kolom) {
            $sheet->getColumnDimension($kolom)->setWidth($kolom === 'F' ? 50 : 22);
        }
        $sheet->freezePane('A2');

        $daftar = $spreadsheet->createSheet();
        $daftar->setTitle('Daftar');

        foreach (PenelitianController::BIDANG as $i => $bidang) {
            $daftar->setCellValue('A' . ($i + 1), $bidang);
        }
        $daftar->setCellValue('C1', 'Internal');
        $daftar->setCellValue('C2', 'Eksternal');
        $daftar->setSheetState(Worksheet::SHEETSTATE_HIDDEN);

        $this->dropdown($sheet, 'C', 'Daftar!$C$1:$C$2', $sampaiBaris);
        $this->dropdown($sheet, 'L', 'Daftar!$A$1:$A$' . count(PenelitianController::BIDANG), $sampaiBaris);

        $spreadsheet->setActiveSheetIndex(0);

        return $sheet;
    }

    /* Nilai satu sel export, dicari lewat judul kolomnya.
       Judul yang tidak dikenal menghasilkan sel kosong. */
    private function nilaiKolom(string $header, Pengabdian $item, int $no): mixed
    {
        $kunci = preg_replace('/[^a-z0-9]/', '', mb_strtolower($header)) ?? '';

        if ($kunci === 'no' || $kunci === 'nomor') return $no;

        $kolom = self::PETA_KOLOM[$kunci] ?? null;

        if ($kolom === null) return null;

        $nilai = $item->{$kolom};

        if ($nilai === null || $nilai === '') return null;

        return in_array($kolom, self::KOLOM_ANGKA, true) ? (int) $nilai : (string) $nilai;
    }

    /* Isi satu baris. Angka ditulis sebagai angka, teks selalu ditulis sebagai teks
       (supaya teks yang diawali "=" tidak dianggap rumus). Nilai kosong dilewati. */
    private function isiBaris(Worksheet $sheet, int $baris, array $nilai): void
    {
        foreach ($nilai as $i => $v) {
            if ($v === null || $v === '') continue;

            $sheet->setCellValueExplicit(
                Coordinate::stringFromColumnIndex($i + 1) . $baris,
                $v,
                is_int($v) ? DataType::TYPE_NUMERIC : DataType::TYPE_STRING
            );
        }
    }

    private function dropdown(Worksheet $sheet, string $kolom, string $rumus, int $sampaiBaris = 1000): void
    {
        for ($baris = 2; $baris <= $sampaiBaris; $baris++) {
            $sheet->getCell("{$kolom}{$baris}")->getDataValidation()
                ->setType(DataValidation::TYPE_LIST)
                ->setErrorStyle(DataValidation::STYLE_STOP)
                ->setAllowBlank(true)
                ->setShowDropDown(true)
                ->setShowErrorMessage(true)
                ->setErrorTitle('Pilihan tidak valid')
                ->setError('Pilih salah satu dari daftar.')
                ->setFormula1($rumus);
        }
    }

    private function validasiFile(Request $request): UploadedFile
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls,csv', 'max:10240'],
        ], [
            'file.required' => 'Pilih file Excel terlebih dahulu.',
            'file.mimes'    => 'File harus berformat .xlsx, .xls, atau .csv.',
            'file.max'      => 'Ukuran file maksimal 10 MB.',
            'file.uploaded' => 'File gagal diunggah. Ukuran file melebihi batas server (upload_max_filesize).',
        ]);

        return $request->file('file');
    }
}