<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Hki;
use App\Services\HkiExcelImporter;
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

class HkiImportController extends Controller
{
    private const PREVIEW_LIMIT = 100;

    /* Tahap 1: baca file, kirim hasil pemeriksaan. Belum ada yang disimpan. */
    public function preview(Request $request, HkiExcelImporter $importer): JsonResponse
    {
        $file = $this->validasiFile($request);

        $hasil = $importer->parse($file->getRealPath(), $file->getClientOriginalExtension());

        if ($hasil['fatal']) {
            return response()->json(['message' => $hasil['fatal']], 422);
        }

        $contoh = collect($hasil['rows'])
            ->take(self::PREVIEW_LIMIT)
            ->map(fn ($row) => [
                'baris'    => $row['baris'],
                'tahun'    => $row['data']['tahun'],
                'jenis'    => $row['data']['jenis'],
                'kategori' => $row['data']['kategori'],
                'judul'    => $row['data']['judul'],
                'inventor' => implode('; ', $row['data']['inventor']),
                'nomor'    => $row['data']['nomor_permohonan'],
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

    /* Tahap 2: file yang sama dikirim lagi, baris valid disimpan. */
    public function commit(Request $request, HkiExcelImporter $importer): JsonResponse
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

        return $this->unduh($spreadsheet, 'template-hki.xlsx');
    }

    /* Ekspor: GET = semua data HKI. POST dengan field "ids" (mis. "3,7,12")
       = hanya data yang sedang tampil sesuai filter admin. Kolom sama dengan
       template, jadi hasilnya bisa diperbaiki lalu diimpor ulang. */
    public function export(Request $request): StreamedResponse
    {
        @ini_set('memory_limit', '512M');
        @set_time_limit(300);

        $request->validate(['ids' => ['nullable', 'string', 'regex:/^\d+(,\d+)*$/']]);

        $ids = $request->filled('ids')
            ? array_map('intval', explode(',', $request->input('ids')))
            : null;

        $query = Hki::query()
            ->when($ids !== null, fn ($q) => $q->whereIntegerInRaw('id', $ids));

        $spreadsheet = new Spreadsheet();

        // dropdown minimal sampai baris 1000, atau sampai baris data terakhir kalau lebih banyak
        $sheet = $this->siapkanSheet($spreadsheet, max(1000, (clone $query)->count() + 1));

        $baris = 2;
        $no = 1;

        foreach ($query->orderByDesc('tahun')->orderByDesc('id')->cursor() as $item) {
            // urutan harus sama dengan HkiExcelImporter::HEADERS
            $this->isiBaris($sheet, $baris, [
                $no,
                $item->jenis,
                $item->kategori,
                $item->judul,
                implode('; ', $item->inventor ?? []),
                $item->nomor_permohonan,
                $item->tahun,
            ]);

            $baris++;
            $no++;
        }

        return $this->unduh($spreadsheet, 'data-hki-' . now()->format('Y-m-d') . '.xlsx');
    }

    /* ========================================================= */

    private function siapkanSheet(Spreadsheet $spreadsheet, int $sampaiBaris = 1000): Worksheet
    {
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('HKI');

        $sheet->fromArray(HkiExcelImporter::HEADERS, null, 'A1');

        $lastColumn = chr(ord('A') + count(HkiExcelImporter::HEADERS) - 1); // A..G
        $sheet->getStyle("A1:{$lastColumn}1")->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '31551F']],
        ]);

        $lebar = ['A' => 6, 'B' => 20, 'C' => 38, 'D' => 55, 'E' => 45, 'F' => 24, 'G' => 10];
        foreach ($lebar as $kolom => $w) {
            $sheet->getColumnDimension($kolom)->setWidth($w);
        }
        $sheet->freezePane('A2');

        // kolom No. Permohonan berformat teks supaya angka panjang tidak jadi 1.2E+12
        $sheet->getStyle("F2:F{$sampaiBaris}")->getNumberFormat()->setFormatCode('@');

        // daftar pilihan (sheet tersembunyi)
        $daftar = $spreadsheet->createSheet();
        $daftar->setTitle('Daftar');

        foreach (HkiExcelImporter::JENIS as $i => $jenis) {
            $daftar->setCellValue('A' . ($i + 1), $jenis);
        }
        foreach (HkiExcelImporter::KATEGORI as $i => $kategori) {
            $daftar->setCellValue('C' . ($i + 1), $kategori);
        }
        $daftar->setSheetState(Worksheet::SHEETSTATE_HIDDEN);

        // Jenis HKI wajib dari daftar; Kategori hanya peringatan (boleh teks lain)
        $this->dropdown($sheet, 'B', 'Daftar!$A$1:$A$' . count(HkiExcelImporter::JENIS), $sampaiBaris, DataValidation::STYLE_STOP);
        $this->dropdown($sheet, 'C', 'Daftar!$C$1:$C$' . count(HkiExcelImporter::KATEGORI), $sampaiBaris, DataValidation::STYLE_WARNING);

        $spreadsheet->setActiveSheetIndex(0);

        return $sheet;
    }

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

    private function dropdown(Worksheet $sheet, string $kolom, string $rumus, int $sampaiBaris, string $gaya): void
    {
        for ($baris = 2; $baris <= $sampaiBaris; $baris++) {
            $v = $sheet->getCell("{$kolom}{$baris}")->getDataValidation();
            $v->setType(DataValidation::TYPE_LIST)
                ->setErrorStyle($gaya)
                ->setAllowBlank(true)
                ->setShowDropDown(true)
                ->setShowErrorMessage(true)
                ->setErrorTitle('Pilihan tidak ada di daftar')
                ->setError('Pilih salah satu dari daftar.')
                ->setFormula1($rumus);
        }
    }

    private function unduh(Spreadsheet $spreadsheet, string $nama): StreamedResponse
    {
        return response()->streamDownload(function () use ($spreadsheet) {
            (new Xlsx($spreadsheet))->save('php://output');
        }, $nama, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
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