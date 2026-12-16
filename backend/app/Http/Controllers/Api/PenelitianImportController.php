<?php

// app/Http/Controllers/Api/PenelitianImportController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Penelitian;
use App\Services\PenelitianExcelImporter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Cell\DataValidation;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

class PenelitianImportController extends Controller
{
    /* Berapa baris contoh yang dikirim ke pratinjau */
    private const PREVIEW_LIMIT = 100;

    /* Tahap 1: baca file, kirim hasil pemeriksaan. Belum ada yang disimpan. */
    public function preview(Request $request, PenelitianExcelImporter $importer): JsonResponse
    {
        $file = $this->validasiFile($request);

        // ekstensi asli dikirim supaya reader yang cocok dipilih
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

    /* Tahap 2: file yang sama dikirim lagi, lalu baris yang valid disimpan. */
    public function commit(Request $request, PenelitianExcelImporter $importer): JsonResponse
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

    /* Template Excel: judul kolom tetap + dropdown Bidang Fokus dan Jenis Hibah */
    public function template(): StreamedResponse
    {
        $spreadsheet = new Spreadsheet();

        $this->siapkanSheet($spreadsheet);

        return response()->streamDownload(function () use ($spreadsheet) {
            (new Xlsx($spreadsheet))->save('php://output');
        }, 'template-penelitian.xlsx', [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    /* Ekspor: GET = semua data penelitian. POST dengan field "ids" (mis. "3,7,12")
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

        $query = Penelitian::query()
            ->when($ids !== null, fn ($q) => $q->whereIntegerInRaw('id', $ids));

        $spreadsheet = new Spreadsheet();

        // dropdown minimal sampai baris 1000, atau sampai baris data terakhir kalau lebih banyak
        $sheet = $this->siapkanSheet($spreadsheet, max(1000, (clone $query)->count() + 1));

        $baris = 2;
        $no = 1;

        foreach ($query->orderByDesc('tahun')->orderByDesc('id')->cursor() as $item) {
            // urutan harus sama dengan PenelitianExcelImporter::HEADERS
            $this->isiBaris($sheet, $baris, [
                $no,
                $item->tahun,
                $item->kelompok,
                $item->program,
                $item->ketua,
                $item->judul,
                $item->judul_pbl,
                $item->jumlah_dosen,
                $item->jumlah_mahasiswa,
                $item->coe,
                $item->dana,
                $item->bidang,
                $item->prodi,
                $item->mitra,
                $item->kkt,
                $item->sdgs,
                $item->lokasi,
                $item->jumlah_ki,
                $item->jenis_ki,
            ]);

            $baris++;
            $no++;
        }

        $namaFile = 'data-penelitian-' . now()->format('Y-m-d') . '.xlsx';

        return response()->streamDownload(function () use ($spreadsheet) {
            (new Xlsx($spreadsheet))->save('php://output');
        }, $namaFile, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    /* ========================================================= */

    /* Sheet "Penelitian" (judul kolom + dropdown) dan sheet "Daftar" (tersembunyi).
       Dipakai bersama oleh template() dan export() supaya keduanya selalu identik. */
    private function siapkanSheet(Spreadsheet $spreadsheet, int $sampaiBaris = 1000): Worksheet
    {
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Penelitian');

        // judul kolom
        $sheet->fromArray(PenelitianExcelImporter::HEADERS, null, 'A1');

        $lastColumn = chr(ord('A') + count(PenelitianExcelImporter::HEADERS) - 1); // A..S
        $sheet->getStyle("A1:{$lastColumn}1")->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '31551F']],
        ]);

        foreach (range('A', $lastColumn) as $kolom) {
            $sheet->getColumnDimension($kolom)->setWidth($kolom === 'F' ? 50 : 22);
        }
        $sheet->freezePane('A2');

        // daftar pilihan (sheet tersembunyi)
        $daftar = $spreadsheet->createSheet();
        $daftar->setTitle('Daftar');

        foreach (PenelitianController::BIDANG as $i => $bidang) {
            $daftar->setCellValue('A' . ($i + 1), $bidang);
        }
        $daftar->setCellValue('C1', 'Internal');
        $daftar->setCellValue('C2', 'Eksternal');
        $daftar->setSheetState(Worksheet::SHEETSTATE_HIDDEN);

        $jumlahBidang = count(PenelitianController::BIDANG);

        // dropdown: Jenis Hibah (kolom C), Bidang Fokus (kolom L)
        $this->dropdown($sheet, 'C', 'Daftar!$C$1:$C$2', $sampaiBaris);
        $this->dropdown($sheet, 'L', 'Daftar!$A$1:$A$' . $jumlahBidang, $sampaiBaris);

        $spreadsheet->setActiveSheetIndex(0);

        return $sheet;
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
            $v = $sheet->getCell("{$kolom}{$baris}")->getDataValidation();
            $v->setType(DataValidation::TYPE_LIST)
                ->setErrorStyle(DataValidation::STYLE_STOP)
                ->setAllowBlank(true)
                ->setShowDropDown(true)
                ->setShowErrorMessage(true)
                ->setErrorTitle('Pilihan tidak valid')
                ->setError('Pilih salah satu dari daftar.')
                ->setFormula1($rumus);
        }
    }

    private function validasiFile(Request $request): \Illuminate\Http\UploadedFile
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