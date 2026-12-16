<?php

// app/Http/Controllers/Api/PublikasiImportController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Publikasi;
use App\Services\PublikasiExcelImporter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Cell\DataValidation;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\NumberFormat;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PublikasiImportController extends Controller
{
    /* Berapa baris contoh yang dikirim ke pratinjau */
    private const PREVIEW_LIMIT = 100;

    private const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

    /* Tahap 1: baca file, kirim hasil pemeriksaan. Belum ada yang disimpan. */
    public function preview(Request $request, PublikasiExcelImporter $importer): JsonResponse
    {
        $file = $this->validasiFile($request);
        $hasil = $importer->parse($file->getRealPath(), $file->getClientOriginalExtension());

        if ($hasil['fatal']) {
            return response()->json(['message' => $hasil['fatal']], 422);
        }

        $contoh = collect($hasil['rows'])
            ->take(self::PREVIEW_LIMIT)
            ->map(fn ($row) => [
                'baris'       => $row['baris'],
                'year'        => $row['data']['year'],
                'category'    => $row['data']['category'],
                'title'       => $row['data']['title'],
                'authors'     => $row['data']['authors'],
                'source_name' => $row['data']['source_name'],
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

    /* Tahap 2: file yang sama dikirim lagi, lalu baris yang valid disimpan. */
    public function commit(Request $request, PublikasiExcelImporter $importer): JsonResponse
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
            'data'    => $simpan + ['dilewati' => count($hasil['errors'])],
        ]);
    }

    public function template(): StreamedResponse
    {
        $spreadsheet = new Spreadsheet();
        $this->siapkanSheet($spreadsheet);

        return $this->unduh($spreadsheet, 'template-publikasi.xlsx');
    }

    /* Ekspor mengikuti filter halaman admin (?search=&year=&category=).
       Tanpa parameter = semua data. Kolomnya sama dengan template, jadi bisa diperbaiki lalu diimpor ulang.
       Sampul tidak ikut karena tidak berasal dari Excel. */
    public function export(Request $request): StreamedResponse
    {
        @ini_set('memory_limit', '512M');
        @set_time_limit(300);

        $cari = trim((string) $request->query('search', ''));
        $tahun = $request->integer('year');
        $kategori = (string) $request->query('category', '');

        // pencarian di kolom yang sama dengan kotak cari halaman admin
        $query = Publikasi::query()
            ->when($tahun, fn ($q) => $q->where('year', $tahun))
            ->when($kategori !== '', fn ($q) => $q->where('category', $kategori))
            ->when($cari !== '', fn ($q) => $q->where(function ($w) use ($cari) {
                $pola = '%' . addcslashes($cari, '%_\\') . '%';

                foreach (['title', 'authors', 'source_name', 'description'] as $kolom) {
                    $w->orWhere($kolom, 'like', $pola);
                }
            }));

        $spreadsheet = new Spreadsheet();
        $sheet = $this->siapkanSheet($spreadsheet, max(1000, (clone $query)->count() + 1));
        $baris = 2;

        foreach ($query->orderByDesc('year')->orderByDesc('id')->cursor() as $item) {
            $rincian = (string) $item->source_detail;
            $buku = ['', '', '', ''];
            $sumber = $item->source_name;

            if ($item->category === 'E-Book') {
                $urai = PublikasiExcelImporter::uraiRincianBuku($rincian);
                if ($urai !== null) {
                    $buku = $urai;
                    $rincian = '';
                }
                if ($sumber === 'E-Book') $sumber = '';
            }

            // urutan harus sama dengan PublikasiExcelImporter::HEADERS
            $this->isiBaris($sheet, $baris, [
                $baris - 1,
                $item->year,
                $item->category,
                $item->title,
                $item->authors,
                $sumber,
                $rincian,
                $item->indeks,
                $item->href,
                $item->description,
                ...$buku,
            ]);
            $baris++;
        }

        return $this->unduh($spreadsheet, 'data-publikasi-' . now()->format('Y-m-d') . '.xlsx');
    }

    /* ========================================================= */

    private function unduh(Spreadsheet $spreadsheet, string $nama): StreamedResponse
    {
        return response()->streamDownload(function () use ($spreadsheet) {
            (new Xlsx($spreadsheet))->save('php://output');
        }, $nama, ['Content-Type' => self::MIME]);
    }

    /* Sheet "Publikasi" (judul kolom + dropdown) dan sheet "Daftar" (tersembunyi) */
    private function siapkanSheet(Spreadsheet $spreadsheet, int $sampaiBaris = 1000): Worksheet
    {
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Publikasi');
        $sheet->fromArray(PublikasiExcelImporter::HEADERS, null, 'A1');

        $akhir = Coordinate::stringFromColumnIndex(count(PublikasiExcelImporter::HEADERS)); // N

        $sheet->getStyle("A1:{$akhir}1")->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '31551F']],
        ]);

        foreach (range('A', $akhir) as $kolom) {
            $sheet->getColumnDimension($kolom)->setWidth(match ($kolom) {
                'A' => 6, 'D' => 55, 'E', 'F' => 35, default => 20,
            });
        }
        $sheet->freezePane('A2');

        // ISBN berformat teks supaya tidak berubah jadi 9,78624E+12
        $sheet->getStyle("M2:N{$sampaiBaris}")->getNumberFormat()->setFormatCode(NumberFormat::FORMAT_TEXT);

        $daftar = $spreadsheet->createSheet();
        $daftar->setTitle('Daftar');

        foreach (Publikasi::KATEGORI as $i => $kategori) {
            $daftar->setCellValue('A' . ($i + 1), $kategori);
        }
        foreach (PublikasiExcelImporter::KATEGORI_EBOOK as $i => $kategori) {
            $daftar->setCellValue('C' . ($i + 1), $kategori);
        }
        $daftar->setSheetState(Worksheet::SHEETSTATE_HIDDEN);

        $this->dropdown($sheet, 'C', 'Daftar!$A$1:$A$' . count(Publikasi::KATEGORI), $sampaiBaris);
        $this->dropdown($sheet, 'K', 'Daftar!$C$1:$C$2', $sampaiBaris);

        $spreadsheet->setActiveSheetIndex(0);

        return $sheet;
    }

    /* Teks selalu ditulis sebagai teks supaya yang diawali "=" tidak jadi rumus */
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

    private function dropdown(Worksheet $sheet, string $kolom, string $rumus, int $sampaiBaris): void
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