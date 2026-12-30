<?php

namespace App\Exports;

use App\Models\VoucherRequest;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Shared\Date as ExcelDate;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Export Laporan Voucher ke Excel (.xlsx), mengikuti filter yang aktif:
 * - sheet "Ringkasan": angka per departemen + baris Total,
 * - sheet "Rincian": semua request, satu baris per lembar Fisik (kolom ID sama untuk
 *   lembar dari request yang sama), termasuk link foto (bisa diklik; membukanya tetap perlu login dengan akses ke request tersebut).
 *
 * Tanpa ringkasan ($summary null), file hanya berisi sheet "Rincian".
 */
class VoucherReportExport
{
    private const FORMAT_COUNT = '#,##0';

    private const FORMAT_RUPIAH = '"Rp "#,##0';

    private const FORMAT_DATE = 'dd/mm/yyyy';

    private const FORMAT_DATETIME = 'dd/mm/yyyy hh:mm';

    /**
     * @param  array{rows: \Illuminate\Support\Collection, totals: array<string, int>}|null  $summary  null = hanya rincian
     * @param  array<string, string>  $filterLabels  label => nilai, ditulis di atas ringkasan
     * @param  list<string>  $relations  relasi yang dimuat untuk rincian
     */
    public function __construct(
        private readonly ?array $summary,
        private readonly Builder $detailQuery,
        private readonly array $filterLabels,
        private readonly array $relations,
    ) {}

    public function download(string $filename): StreamedResponse
    {
        $spreadsheet = new Spreadsheet;
        $spreadsheet->getProperties()
            ->setTitle($this->summary === null ? 'Rincian Request Voucher' : 'Laporan Voucher')
            ->setCreator(config('app.name'));

        if ($this->summary === null) {
            $this->writeDetails($spreadsheet->getActiveSheet());
        } else {
            $this->writeSummary($spreadsheet->getActiveSheet());
            $this->writeDetails($spreadsheet->createSheet());
        }
        $spreadsheet->setActiveSheetIndex(0);

        return response()->streamDownload(function () use ($spreadsheet) {
            (new Xlsx($spreadsheet))->save('php://output');
            $spreadsheet->disconnectWorksheets();
        }, $filename, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Cache-Control' => 'max-age=0',
        ]);
    }

    private function writeSummary(Worksheet $sheet): void
    {
        $sheet->setTitle('Ringkasan');
        $sheet->setCellValue('A1', 'Laporan Voucher');
        $sheet->getStyle('A1')->getFont()->setBold(true)->setSize(14);

        $row = 2;
        foreach ([...$this->filterLabels, 'Diekspor' => now()->format('d/m/Y H:i')] as $label => $value) {
            $sheet->setCellValue("A{$row}", $label);
            $sheet->setCellValue("B{$row}", $value);
            $sheet->getStyle("A{$row}")->getFont()->setBold(true);
            $row++;
        }

        $row++;
        $columns = [
            ['No', null],
            ['Kode', null],
            ['Departemen', null],
            ['Kuota Fisik', self::FORMAT_COUNT, 'physical_quota'],
            ['Fisik Terpakai', self::FORMAT_COUNT, 'physical_used'],
            ['Sisa Fisik', self::FORMAT_COUNT, 'physical_remaining'],
            ['Budget Elektrik', self::FORMAT_RUPIAH, 'electric_budget'],
            ['Elektrik Terpakai', self::FORMAT_RUPIAH, 'electric_used'],
            ['Sisa Budget Elektrik', self::FORMAT_RUPIAH, 'electric_remaining'],
            ['Jumlah Request', self::FORMAT_COUNT, 'request_count'],
            ['Pending', self::FORMAT_COUNT, 'pending'],
            ['On Progress', self::FORMAT_COUNT, 'on_progress'],
            ['Done', self::FORMAT_COUNT, 'done'],
            ['Cancel', self::FORMAT_COUNT, 'cancelled'],
            ['Total Nominal', self::FORMAT_RUPIAH, 'total_nominal'],
        ];

        $headerRow = $row;
        $sheet->fromArray(array_column($columns, 0), null, "A{$headerRow}");

        foreach ($this->summary['rows'] as $i => $dept) {
            $row++;
            $values = [$i + 1, $dept['code'], $dept['name']];
            foreach (array_slice($columns, 3) as $col) {
                $values[] = $dept[$col[2]];
            }
            $sheet->fromArray($values, null, "A{$row}", true);
        }

        $row++;
        $totalValues = ['', 'Total', ''];
        foreach (array_slice($columns, 3) as $col) {
            $totalValues[] = $this->summary['totals'][$col[2]] ?? 0;
        }
        $sheet->fromArray($totalValues, null, "A{$row}", true);
        $sheet->getStyle("A{$row}:".Coordinate::stringFromColumnIndex(count($columns))."{$row}")->getFont()->setBold(true);

        foreach ($columns as $index => $col) {
            if ($col[1]) {
                $letter = Coordinate::stringFromColumnIndex($index + 1);
                $sheet->getStyle("{$letter}".($headerRow + 1).":{$letter}{$row}")->getNumberFormat()->setFormatCode($col[1]);
            }
        }

        $this->styleHeader($sheet, $headerRow, count($columns));
        $this->autoSize($sheet, count($columns));
    }

    private function writeDetails(Worksheet $sheet): void
    {
        $sheet->setTitle('Rincian');

        $headers = [
            'No', 'ID', 'Periode', 'Jenis', 'Kode Departemen', 'Departemen', 'Nama Pemohon', 'Personal Number',
            'Tanggal Pengajuan', 'Tanggal Voucher', 'Location From', 'Location To', 'Jumlah Lembar', 'Nominal Elektrik',
            'Nomor Seri / Nomor Request', 'Status', 'Divalidasi Oleh', 'Tanggal Validasi', 'Nominal', 'Nomor Lambung', 'Nama Driver',
            'Diselesaikan Oleh', 'Tanggal Selesai', 'Link Foto', 'Dibatalkan Oleh', 'Tanggal Cancel', 'Alasan Cancel',
        ];
        $sheet->fromArray($headers, null, 'A1');

        $column = fn (string $header) => Coordinate::stringFromColumnIndex(array_search($header, $headers, true) + 1);
        $formats = [
            $column('Tanggal Pengajuan') => self::FORMAT_DATETIME, $column('Tanggal Voucher') => self::FORMAT_DATE,
            $column('Jumlah Lembar') => self::FORMAT_COUNT, $column('Nominal Elektrik') => self::FORMAT_RUPIAH,
            $column('Tanggal Validasi') => self::FORMAT_DATETIME, $column('Nominal') => self::FORMAT_RUPIAH,
            $column('Tanggal Selesai') => self::FORMAT_DATETIME, $column('Tanggal Cancel') => self::FORMAT_DATETIME,
        ];
        $photoColumn = $column('Link Foto');

        $row = 1;
        $number = 0;

        (clone $this->detailQuery)
            ->with($this->relations)
            ->orderBy('usage_date')
            ->orderBy('id')
            ->chunk(500, function ($requests) use ($sheet, $photoColumn, &$row, &$number) {
                /** @var VoucherRequest $r */
                foreach ($requests as $r) {
                    // Lembar yang dibatalkan sebagian ditulis setelah lembar yang masih berlaku.
                    foreach ([...$r->sheets(), ...$r->cancelledSheets()] as $i => $sheetData) {
                        $cancelledSheet = isset($sheetData['cancelled_at']);
                        $row++;
                        $number++;
                        $photoUrl = $sheetData['photo_url'];

                        $this->writeRow($sheet, $row, [
                            $number,
                            $r->id,
                            $r->quota->period->name,
                            $r->typeLabel(),
                            $r->quota->department->code,
                            $r->quota->department->name,
                            $r->user->name,
                            $r->user->personal_number ?? '',
                            $this->excelDate($r->created_at),
                            $this->excelDate($sheetData['usage_date']),
                            $sheetData['location_from'],
                            $sheetData['location_to'],
                            $r->isPhysical() ? 1 : null,
                            $r->amount,
                            $sheetData['number'] ?? '',
                            VoucherRequest::STATUS_LABELS[$cancelledSheet ? VoucherRequest::STATUS_CANCELLED : $r->status] ?? $r->status,
                            $r->validator?->name ?? '',
                            $this->excelDate($r->validated_at),
                            // Request lama hanya punya nominal total: ditulis sekali, di lembar pertama.
                            $sheetData['nominal'] ?? ($i === 0 ? $r->nominal : null),
                            $sheetData['hull_number'] ?? '',
                            $sheetData['driver_name'] ?? '',
                            $cancelledSheet ? '' : ($r->completer?->name ?? ''),
                            $cancelledSheet ? null : $this->excelDate($r->completed_at),
                            $photoUrl ?? '',
                            ($cancelledSheet ? $sheetData['cancelled_by_name'] : $r->canceller?->name) ?? '',
                            $this->excelDate($cancelledSheet ? $sheetData['cancelled_at'] : $r->cancelled_at),
                            ($cancelledSheet ? $sheetData['cancel_reason'] : $r->cancel_reason) ?? '',
                        ]);

                        if ($photoUrl) {
                            $sheet->getCell("{$photoColumn}{$row}")->getHyperlink()->setUrl($photoUrl);
                            $sheet->getStyle("{$photoColumn}{$row}")->getFont()->setUnderline(true)->getColor()->setARGB('FF1D4ED8');
                        }
                    }
                }
            });

        if ($row > 1) {
            foreach ($formats as $letter => $format) {
                $sheet->getStyle("{$letter}2:{$letter}{$row}")->getNumberFormat()->setFormatCode($format);
            }
        }

        $this->styleHeader($sheet, 1, count($headers));
        $sheet->setAutoFilter('A1:'.Coordinate::stringFromColumnIndex(count($headers)).max(1, $row));
        $sheet->freezePane('A2');
        $this->autoSize($sheet, count($headers));
        // Kolom link foto cukup lebar tapi tidak selebar URL penuh.
        $sheet->getColumnDimension($photoColumn)->setAutoSize(false)->setWidth(45);
    }

    /**
     * Semua string ditulis sebagai teks: nomor seri / personal number tidak berubah
     * jadi angka, dan isian user yang berawalan "=" tidak dianggap formula.
     *
     * @param  list<string|int|float|null>  $values
     */
    private function writeRow(Worksheet $sheet, int $row, array $values): void
    {
        foreach ($values as $index => $value) {
            if ($value === null || $value === '') {
                continue;
            }

            $cell = Coordinate::stringFromColumnIndex($index + 1).$row;
            $sheet->setCellValueExplicit($cell, $value, is_string($value) ? DataType::TYPE_STRING : DataType::TYPE_NUMERIC);
        }
    }

    private function excelDate(?CarbonInterface $value): float|string
    {
        return $value ? ExcelDate::PHPToExcel($value->copy()->setTimezone(config('app.timezone'))->toDateTimeString()) : '';
    }

    private function styleHeader(Worksheet $sheet, int $row, int $columnCount): void
    {
        $range = "A{$row}:".Coordinate::stringFromColumnIndex($columnCount).$row;
        $style = $sheet->getStyle($range);
        $style->getFont()->setBold(true)->getColor()->setARGB('FFFFFFFF');
        $style->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('FF2C5AA0');
    }

    private function autoSize(Worksheet $sheet, int $columnCount): void
    {
        for ($i = 1; $i <= $columnCount; $i++) {
            $sheet->getColumnDimension(Coordinate::stringFromColumnIndex($i))->setAutoSize(true);
        }
    }
}
