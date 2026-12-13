<?php

namespace App\Services;

use RuntimeException;

/**
 * Lightweight, zero-dependency XLSX & CSV reader/writer compatible with PHP 8.1+
 * Works seamlessly even when ext-zip is not enabled (uses built-in zlib + SimpleXML).
 */
class SpreadsheetService
{
    /**
     * Read rows as associative arrays (first row = headers) from a .csv or .xlsx file.
     *
     * @return array<int, array<string, string>>
     */
    public function readAssociativeRows(string $filePath, string $extension): array
    {
        $ext = strtolower($extension);

        if (in_array($ext, ['csv', 'txt'], true)) {
            return $this->readCsv($filePath);
        }

        if ($ext === 'xlsx') {
            return $this->readXlsx($filePath);
        }

        throw new RuntimeException("Format file .{$ext} tidak didukung. Gunakan .xlsx atau .csv.");
    }

    /**
     * Read voter rows from either a flat template (.csv/.xlsx) or a multi-sheet
     * school attendance workbook (.xlsx with one class per sheet, using NISN).
     *
     * @return array{
     *     mode: 'flat'|'attendance',
     *     rows: array<int, array<string, string>>,
     *     sheets_imported: int,
     *     sheets_skipped: array<int, string>
     * }
     */
    public function readVoterRows(
        string $filePath,
        string $extension,
        string $voterRole = 'siswa',
        ?string $defaultSchoolUnit = null
    ): array {
        $ext = strtolower($extension);

        if (in_array($ext, ['csv', 'txt'], true)) {
            return [
                'mode' => 'flat',
                'rows' => $this->readCsv($filePath),
                'sheets_imported' => 1,
                'sheets_skipped' => [],
            ];
        }

        if ($ext !== 'xlsx') {
            throw new RuntimeException("Format file .{$ext} tidak didukung. Gunakan .xlsx atau .csv.");
        }

        $sheets = $this->readXlsxSheets($filePath);
        if (empty($sheets)) {
            return [
                'mode' => 'flat',
                'rows' => [],
                'sheets_imported' => 0,
                'sheets_skipped' => [],
            ];
        }

        if ($voterRole === 'siswa' && $this->isAttendanceWorkbook($sheets)) {
            return $this->parseAttendanceSheets($sheets, $defaultSchoolUnit);
        }

        // Default flat single-sheet template parsing (first sheet)
        return [
            'mode' => 'flat',
            'rows' => $this->matrixToAssociativeRows($sheets[0]['rows']),
            'sheets_imported' => 1,
            'sheets_skipped' => [],
        ];
    }

    /**
     * Read all worksheets from an .xlsx file in workbook order.
     *
     * @return array<int, array{name: string, rows: array<int, array<int, string>>}>
     */
    public function readXlsxSheets(string $filePath): array
    {
        $entries = $this->extractZipEntries($filePath);
        $sharedStrings = $this->extractSharedStrings($entries);

        $sheetDescriptors = [];
        if (isset($entries['xl/workbook.xml'], $entries['xl/_rels/workbook.xml.rels'])) {
            $wb = @simplexml_load_string($entries['xl/workbook.xml']);
            $rels = @simplexml_load_string($entries['xl/_rels/workbook.xml.rels']);

            if ($wb && $rels && isset($wb->sheets->sheet)) {
                $relMap = [];
                foreach ($rels->Relationship as $rel) {
                    $relMap[(string) $rel['Id']] = (string) $rel['Target'];
                }

                foreach ($wb->sheets->sheet as $sheet) {
                    $sheetName = trim((string) $sheet['name']);
                    $rId = (string) $sheet->attributes('http://schemas.openxmlformats.org/officeDocument/2006/relationships')['id'];
                    $target = ltrim($relMap[$rId] ?? '', '/');
                    if ($target !== '' && ! str_starts_with($target, 'xl/')) {
                        $target = 'xl/'.$target;
                    }

                    if ($target !== '' && isset($entries[$target])) {
                        $sheetDescriptors[] = [
                            'name' => $sheetName,
                            'xml' => $entries[$target],
                        ];
                    }
                }
            }
        }

        // Fallback if workbook.xml / rels couldn't be matched
        if (empty($sheetDescriptors)) {
            if (isset($entries['xl/worksheets/sheet1.xml'])) {
                $sheetDescriptors[] = [
                    'name' => 'Sheet1',
                    'xml' => $entries['xl/worksheets/sheet1.xml'],
                ];
            } else {
                foreach ($entries as $name => $content) {
                    if (str_starts_with($name, 'xl/worksheets/sheet') && str_ends_with($name, '.xml')) {
                        $sheetDescriptors[] = [
                            'name' => basename($name, '.xml'),
                            'xml' => $content,
                        ];
                    }
                }
            }
        }

        if (empty($sheetDescriptors)) {
            throw new RuntimeException('File .xlsx tidak memiliki lembar kerja (worksheet) yang valid.');
        }

        $result = [];
        foreach ($sheetDescriptors as $desc) {
            $result[] = [
                'name' => $desc['name'],
                'rows' => $this->parseWorksheetXml($desc['xml'], $sharedStrings),
            ];
        }

        return $result;
    }

    /**
     * Check whether an Excel workbook uses the per-class attendance format
     * (sheet names starting with X/XI/XII and a table header row containing NISN & NAMA).
     *
     * @param  array<int, array{name: string, rows: array<int, array<int, string>>}>  $sheets
     */
    private function isAttendanceWorkbook(array $sheets): bool
    {
        // If first sheet's very first row already looks like a flat template header, treat as flat.
        $firstRow = array_map(
            fn ($v) => strtolower(trim((string) $v)),
            $sheets[0]['rows'][0] ?? []
        );
        if (in_array('unit_sekolah', $firstRow, true) || in_array('school_unit', $firstRow, true) || in_array('kelas', $firstRow, true)) {
            return false;
        }

        foreach ($sheets as $sheet) {
            if (! $this->isClassSheetName($sheet['name'])) {
                continue;
            }

            if ($this->findAttendanceHeader($sheet['rows']) !== null) {
                return true;
            }
        }

        return false;
    }

    /**
     * Only class sheets (e.g., "X TJKT 1", "XI PPLG 2", "XII MP 3", "X AN") are imported.
     * Non-class sheets (WALI KELAS & REKAP PD, KAKOM, MUTASI PD, Sheet1, SERAH TERIMA KALENDER) are skipped.
     */
    private function isClassSheetName(string $sheetName): bool
    {
        return (bool) preg_match('/^(X|XI|XII)\b/i', trim($sheetName));
    }

    /**
     * Locate the attendance header block containing NISN and NAMA columns
     * (handles multi-row merged headers where NAMA SISWA is on row 10 and NISN is on row 11).
     *
     * @param  array<int, array<int, string>>  $matrix
     * @return array{row_index: int, nisn_col: int, name_col: int}|null
     */
    private function findAttendanceHeader(array $matrix): ?array
    {
        $maxScan = min(25, count($matrix));
        $nisnCol = null;
        $nameCol = null;
        $headerRowIndex = 0;

        for ($r = 0; $r < $maxScan; $r++) {
            foreach ($matrix[$r] as $cIdx => $val) {
                $upper = strtoupper(trim((string) $val));
                if ($upper === 'NISN') {
                    $nisnCol = $cIdx;
                    $headerRowIndex = max($headerRowIndex, $r);
                } elseif (
                    $upper === 'NAMA'
                    || str_contains($upper, 'NAMA SISWA')
                    || str_contains($upper, 'NAMA PESERTA')
                    || str_contains($upper, 'NAMA LENGKAP')
                ) {
                    $nameCol = $cIdx;
                    $headerRowIndex = max($headerRowIndex, $r);
                }
            }

            if ($nisnCol !== null && $nameCol !== null) {
                return [
                    'row_index' => $headerRowIndex,
                    'nisn_col' => $nisnCol,
                    'name_col' => $nameCol,
                ];
            }
        }

        return null;
    }

    /**
     * Extract standardized student rows from all class sheets of an attendance workbook.
     *
     * @param  array<int, array{name: string, rows: array<int, array<int, string>>}>  $sheets
     * @return array{
     *     mode: 'attendance',
     *     rows: array<int, array<string, string>>,
     *     sheets_imported: int,
     *     sheets_skipped: array<int, string>
     * }
     */
    private function parseAttendanceSheets(array $sheets, ?string $defaultSchoolUnit = null): array
    {
        $rows = [];
        $sheetsImported = 0;
        $sheetsSkipped = [];
        $workbookDetectedUnit = $defaultSchoolUnit;

        foreach ($sheets as $sheet) {
            $sheetName = preg_replace('/\s+/', ' ', trim($sheet['name'])) ?? trim($sheet['name']);

            if (! $this->isClassSheetName($sheetName)) {
                $sheetsSkipped[] = $sheetName;
                continue;
            }

            $matrix = $sheet['rows'];
            $header = $this->findAttendanceHeader($matrix);
            if ($header === null) {
                $sheetsSkipped[] = $sheetName;
                continue;
            }

            // Detect SMK Amaliah 1 or 2 from header rows above the table
            $detectedUnit = $this->detectSchoolUnitFromRows(array_slice($matrix, 0, $header['row_index']));
            if ($detectedUnit !== null) {
                $workbookDetectedUnit = $detectedUnit;
            }
            $schoolUnit = $detectedUnit ?? $workbookDetectedUnit ?? '';

            $nisnCol = $header['nisn_col'];
            $nameCol = $header['name_col'];
            $sheetRowCount = 0;

            for ($r = $header['row_index'] + 1; $r < count($matrix); $r++) {
                $row = $matrix[$r];
                $urut = trim((string) ($row[0] ?? ''));
                $nisn = preg_replace('/\s+/', '', (string) ($row[$nisnCol] ?? '')) ?? '';
                $studentName = preg_replace('/\s+/', ' ', trim((string) ($row[$nameCol] ?? ''))) ?? '';

                if ($urut !== '' && ! ctype_digit($urut)) {
                    $upperUrut = strtoupper($urut);
                    if (str_starts_with($upperUrut, 'KET') || str_contains($upperUrut, 'JUMLAH')) {
                        break;
                    }
                    continue;
                }

                if ($nisn === '' || $studentName === '') {
                    continue;
                }

                // Skip sub-header text accidentally falling below header
                if (strtoupper($nisn) === 'NISN' || str_contains(strtoupper($studentName), 'NAMA SISWA')) {
                    continue;
                }

                $rows[] = [
                    'nisn' => $nisn,
                    'nama' => $studentName,
                    'kelas' => $sheetName,
                    'unit_sekolah' => $schoolUnit,
                ];
                $sheetRowCount++;
            }

            if ($sheetRowCount > 0) {
                $sheetsImported++;
            } else {
                $sheetsSkipped[] = $sheetName;
            }
        }

        return [
            'mode' => 'attendance',
            'rows' => $rows,
            'sheets_imported' => $sheetsImported,
            'sheets_skipped' => $sheetsSkipped,
        ];
    }

    /**
     * @param  array<int, array<int, string>>  $headerRows
     */
    private function detectSchoolUnitFromRows(array $headerRows): ?string
    {
        foreach ($headerRows as $row) {
            $joined = strtoupper(implode(' ', $row));
            if (preg_match('/AMALIAH\s*1\b/', $joined)) {
                return 'amaliah_1';
            }
            if (preg_match('/AMALIAH\s*2\b/', $joined)) {
                return 'amaliah_2';
            }
        }

        return null;
    }

    /**
     * Generate a genuine OpenXML .xlsx binary string from headings and rows.
     *
     * @param  array<int, string>  $headings
     * @param  array<int, array<int, mixed>>  $rows
     */
    public function buildXlsxBinary(array $headings, array $rows, string $sheetName = 'Data'): string
    {
        $allRows = array_merge([$headings], $rows);
        $sheetXml = $this->buildWorksheetXml($allRows);
        $safeSheetName = htmlspecialchars(substr($sheetName, 0, 31), ENT_XML1 | ENT_QUOTES, 'UTF-8');

        $files = [
            '[Content_Types].xml' => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                .'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
                .'<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
                .'<Default Extension="xml" ContentType="application/xml"/>'
                .'<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
                .'<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
                .'<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
                .'</Types>',

            '_rels/.rels' => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                .'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
                .'</Relationships>',

            'xl/workbook.xml' => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                .'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
                .'<sheets><sheet name="'.$safeSheetName.'" sheetId="1" r:id="rId1"/></sheets>'
                .'</workbook>',

            'xl/_rels/workbook.xml.rels' => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                .'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
                .'<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
                .'</Relationships>',

            'xl/styles.xml' => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                .'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
                .'<fonts count="2">'
                .'<font><sz val="11"/><name val="Calibri"/></font>'
                .'<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>'
                .'</fonts>'
                .'<fills count="3">'
                .'<fill><patternFill patternType="none"/></fill>'
                .'<fill><patternFill patternType="gray125"/></fill>'
                .'<fill><patternFill patternType="solid"><fgColor rgb="FF17337A"/><bgColor indexed="64"/></patternFill></fill>'
                .'</fills>'
                .'<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
                .'<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
                .'<cellXfs count="2">'
                .'<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
                .'<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
                .'</cellXfs>'
                .'</styleSheet>',

            'xl/worksheets/sheet1.xml' => $sheetXml,
        ];

        return $this->createZipArchiveBinary($files);
    }

    /**
     * @return array<int, array<string, string>>
     */
    private function readCsv(string $filePath): array
    {
        $handle = fopen($filePath, 'r');
        if (! $handle) {
            return [];
        }

        $firstLine = fgets($handle);
        if ($firstLine === false) {
            fclose($handle);

            return [];
        }

        $delimiter = substr_count($firstLine, ';') > substr_count($firstLine, ',') ? ';' : ',';
        rewind($handle);

        $headers = fgetcsv($handle, 0, $delimiter);
        if (! $headers) {
            fclose($handle);

            return [];
        }

        $rows = [];
        while (($values = fgetcsv($handle, 0, $delimiter)) !== false) {
            if (count(array_filter($values, fn ($v) => trim((string) $v) !== '')) === 0) {
                continue;
            }

            $assoc = [];
            foreach ($headers as $i => $header) {
                $assoc[(string) $header] = (string) ($values[$i] ?? '');
            }
            $rows[] = $assoc;
        }

        fclose($handle);

        return $rows;
    }

    /**
     * @return array<int, array<string, string>>
     */
    private function readXlsx(string $filePath): array
    {
        $sheets = $this->readXlsxSheets($filePath);
        if (empty($sheets)) {
            return [];
        }

        return $this->matrixToAssociativeRows($sheets[0]['rows']);
    }

    /**
     * @param  array<string, string>  $entries
     * @return array<int, string>
     */
    private function extractSharedStrings(array $entries): array
    {
        $sharedStrings = [];
        if (isset($entries['xl/sharedStrings.xml'])) {
            $ssXml = @simplexml_load_string($entries['xl/sharedStrings.xml']);
            if ($ssXml) {
                foreach ($ssXml->si as $si) {
                    if (isset($si->t)) {
                        $sharedStrings[] = (string) $si->t;
                    } else {
                        $text = '';
                        foreach ($si->r as $run) {
                            $text .= (string) $run->t;
                        }
                        $sharedStrings[] = $text;
                    }
                }
            }
        }

        return $sharedStrings;
    }

    /**
     * @param  array<int, string>  $sharedStrings
     * @return array<int, array<int, string>>
     */
    private function parseWorksheetXml(string $sheetXmlString, array $sharedStrings): array
    {
        $sheetXml = @simplexml_load_string($sheetXmlString);
        if (! $sheetXml || ! isset($sheetXml->sheetData)) {
            throw new RuntimeException('Gagal mem-parsing isi worksheet .xlsx.');
        }

        $matrix = [];
        foreach ($sheetXml->sheetData->row as $row) {
            $rowCells = [];
            foreach ($row->c as $cell) {
                $ref = (string) $cell['r'];
                $colIndex = $this->columnLettersToIndex(preg_replace('/\d+/', '', $ref) ?? 'A');
                $type = (string) $cell['t'];

                $value = '';
                if ($type === 's') {
                    $ssIdx = (int) $cell->v;
                    $value = $sharedStrings[$ssIdx] ?? '';
                } elseif ($type === 'inlineStr') {
                    $value = (string) ($cell->is->t ?? '');
                } else {
                    $value = (string) ($cell->v ?? '');
                }

                $rowCells[$colIndex] = trim($value);
            }

            if (! empty($rowCells)) {
                ksort($rowCells);
                $maxCol = max(array_keys($rowCells));
                $filled = [];
                for ($i = 0; $i <= $maxCol; $i++) {
                    $filled[$i] = $rowCells[$i] ?? '';
                }
                $matrix[] = $filled;
            }
        }

        return $matrix;
    }

    /**
     * @param  array<int, array<int, string>>  $matrix
     * @return array<int, array<string, string>>
     */
    private function matrixToAssociativeRows(array $matrix): array
    {
        if (count($matrix) < 2) {
            return [];
        }

        $headers = array_shift($matrix);
        $result = [];

        foreach ($matrix as $row) {
            if (count(array_filter($row, fn ($v) => trim((string) $v) !== '')) === 0) {
                continue;
            }

            $assoc = [];
            foreach ($headers as $i => $header) {
                if (trim((string) $header) !== '') {
                    $assoc[(string) $header] = (string) ($row[$i] ?? '');
                }
            }
            $result[] = $assoc;
        }

        return $result;
    }

    /**
     * @param  array<int, array<int, mixed>>  $rows
     */
    private function buildWorksheetXml(array $rows): string
    {
        $xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            .'<sheetData>';

        foreach ($rows as $rowIdx => $row) {
            $excelRow = $rowIdx + 1;
            $styleAttr = $excelRow === 1 ? ' s="1"' : '';
            $xml .= "<row r=\"{$excelRow}\">";

            foreach (array_values($row) as $colIdx => $val) {
                $colLetter = $this->indexToColumnLetters($colIdx);
                $cellRef = $colLetter.$excelRow;
                $strVal = (string) ($val ?? '');
                $escaped = htmlspecialchars($strVal, ENT_XML1 | ENT_QUOTES, 'UTF-8');

                if (is_int($val) || is_float($val)) {
                    $xml .= "<c r=\"{$cellRef}\"{$styleAttr}><v>{$val}</v></c>";
                } else {
                    $xml .= "<c r=\"{$cellRef}\" t=\"inlineStr\"{$styleAttr}><is><t>{$escaped}</t></is></c>";
                }
            }

            $xml .= '</row>';
        }

        $xml .= '</sheetData></worksheet>';

        return $xml;
    }

    /**
     * Pure-PHP ZIP archive builder (store/deflate with zlib) requiring no ext-zip.
     *
     * @param  array<string, string>  $files
     */
    private function createZipArchiveBinary(array $files): string
    {
        $zipData = '';
        $centralDir = '';
        $offset = 0;
        $count = 0;

        foreach ($files as $filename => $content) {
            $uncompressedLen = strlen($content);
            $crc = crc32($content);
            $compressed = function_exists('gzdeflate') ? gzdeflate($content, 6) : false;

            if ($compressed !== false) {
                $method = 8; // Deflate
                $payload = $compressed;
            } else {
                $method = 0; // Store
                $payload = $content;
            }

            $compressedLen = strlen($payload);
            $nameLen = strlen($filename);

            // Local file header
            $localHeader = pack(
                'VvvvvvVVVvv',
                0x04034B50, // signature
                20,         // version needed
                0,          // general purpose bit flag
                $method,    // compression method
                0,          // mod time
                0,          // mod date
                $crc,
                $compressedLen,
                $uncompressedLen,
                $nameLen,
                0           // extra field length
            );

            $zipData .= $localHeader.$filename.$payload;

            // Central directory header
            $centralDir .= pack(
                'VvvvvvvVVVvvvvvVV',
                0x02014B50, // signature
                20,         // version made by
                20,         // version needed
                0,          // flag
                $method,
                0,          // mod time
                0,          // mod date
                $crc,
                $compressedLen,
                $uncompressedLen,
                $nameLen,
                0,          // extra length
                0,          // comment length
                0,          // disk number start
                0,          // internal file attributes
                32,         // external file attributes
                $offset
            ).$filename;

            $offset += strlen($localHeader) + $nameLen + $compressedLen;
            $count++;
        }

        // End of central directory record
        $eocd = pack(
            'VvvvvVVv',
            0x06054B50,
            0,
            0,
            $count,
            $count,
            strlen($centralDir),
            $offset,
            0
        );

        return $zipData.$centralDir.$eocd;
    }

    /**
     * Pure-PHP ZIP extractor supporting standard Store (0) & Deflate (8) entries.
     *
     * @return array<string, string>
     */
    private function extractZipEntries(string $filePath): array
    {
        if (class_exists(\ZipArchive::class)) {
            $zip = new \ZipArchive();
            if ($zip->open($filePath) === true) {
                $entries = [];
                for ($i = 0; $i < $zip->numFiles; $i++) {
                    $name = $zip->getNameIndex($i);
                    if ($name !== false) {
                        $content = $zip->getFromIndex($i);
                        if ($content !== false) {
                            $entries[$name] = $content;
                        }
                    }
                }
                $zip->close();

                return $entries;
            }
        }

        $data = file_get_contents($filePath);
        if ($data === false) {
            throw new RuntimeException('Gagal membaca file .xlsx.');
        }

        // Locate End of Central Directory (EOCD)
        $eocdPos = strrpos($data, "\x50\x4b\x05\x06");
        if ($eocdPos === false) {
            throw new RuntimeException('File .xlsx tidak valid atau rusak.');
        }

        $eocd = unpack('Vsig/vdisk/vcdDisk/ventriesDisk/ventries/VcdSize/VcdOffset/vcommentLen', substr($data, $eocdPos, 22));
        $pos = $eocd['cdOffset'];
        $entries = [];

        for ($i = 0; $i < $eocd['entries']; $i++) {
            $cdHeader = unpack(
                'Vsig/vverMade/vverNeed/vflag/vmethod/vtime/vdate/Vcrc/VcompSize/VuncompSize/vnameLen/vextraLen/vcommentLen/vdisk/vintAttr/VextAttr/VlocalOffset',
                substr($data, $pos, 46)
            );

            $name = substr($data, $pos + 46, $cdHeader['nameLen']);
            $pos += 46 + $cdHeader['nameLen'] + $cdHeader['extraLen'] + $cdHeader['commentLen'];

            $localOffset = $cdHeader['localOffset'];
            $localHeader = unpack('Vsig/vver/vflag/vmethod/vtime/vdate/Vcrc/VcompSize/VuncompSize/vnameLen/vextraLen', substr($data, $localOffset, 30));
            $dataStart = $localOffset + 30 + $localHeader['nameLen'] + $localHeader['extraLen'];
            $raw = substr($data, $dataStart, $cdHeader['compSize']);

            if ($cdHeader['method'] === 0) {
                $entries[$name] = $raw;
            } elseif ($cdHeader['method'] === 8 && function_exists('gzinflate')) {
                $inflated = @gzinflate($raw);
                if ($inflated !== false) {
                    $entries[$name] = $inflated;
                }
            }
        }

        return $entries;
    }

    private function indexToColumnLetters(int $index): string
    {
        $letters = '';
        $num = $index + 1;
        while ($num > 0) {
            $rem = ($num - 1) % 26;
            $letters = chr(65 + $rem).$letters;
            $num = intdiv($num - 1, 26);
        }

        return $letters;
    }

    private function columnLettersToIndex(string $letters): int
    {
        $letters = strtoupper($letters);
        $index = 0;
        for ($i = 0; $i < strlen($letters); $i++) {
            $index = $index * 26 + (ord($letters[$i]) - 64);
        }

        return max(0, $index - 1);
    }
}
