<?php

namespace App\Imports;

use App\Models\User;
use Illuminate\Support\Facades\Hash;

class VotersImport
{
    public int $imported = 0;

    public int $updated = 0;

    public int $skipped = 0;

    /** @var array<int, string> */
    public array $warnings = [];

    public function __construct(
        private readonly string $voterRole = 'siswa'
    ) {}

    /**
     * Process an array of associative rows parsed from Excel (.xlsx) or CSV (.csv).
     *
     * @param  array<int, array<string, mixed>>  $rows
     */
    public function importRows(array $rows): void
    {
        foreach ($rows as $index => $row) {
            $this->processRow($row, $index + 2);
        }
    }

    /**
     * @param  array<string, mixed>  $row
     */
    public function processRow(array $row, int $lineNumber = 0): void
    {
        $normalized = [];
        foreach ($row as $k => $v) {
            $cleanKey = strtolower(trim((string) preg_replace('/^\xEF\xBB\xBF/', '', (string) $k)));
            $cleanKey = preg_replace('/[\s\.\-]+/', '_', $cleanKey) ?? $cleanKey;
            $normalized[$cleanKey] = is_string($v) ? trim($v) : $v;
        }

        if ($this->voterRole === 'guru') {
            $identifier = (string) ($normalized['no_urut'] ?? $normalized['nomor_urut'] ?? $normalized['identifier'] ?? $normalized['nip'] ?? '');
        } else {
            $identifier = (string) ($normalized['nisn'] ?? $normalized['nis'] ?? $normalized['identifier'] ?? '');
        }

        $name = (string) ($normalized['nama'] ?? $normalized['name'] ?? $normalized['nama_lengkap'] ?? $normalized['nama_siswa'] ?? $normalized['nama_peserta_didik'] ?? '');
        $unitRaw = (string) ($normalized['unit_sekolah'] ?? $normalized['school_unit'] ?? $normalized['unit'] ?? '');
        $className = $this->voterRole === 'siswa'
            ? (string) ($normalized['kelas'] ?? $normalized['class_name'] ?? '')
            : null;
        $hasClassRepColumn = array_key_exists('ketua_kelas', $normalized)
            || array_key_exists('perwakilan_kelas', $normalized)
            || array_key_exists('is_class_rep', $normalized);
        $classRepRaw = (string) ($normalized['ketua_kelas'] ?? $normalized['perwakilan_kelas'] ?? $normalized['is_class_rep'] ?? 'tidak');

        $identifier = trim($identifier);
        $name = trim($name);

        if ($identifier === '' && $name === '') {
            return;
        }

        if ($identifier === '' || $name === '') {
            $this->skipped++;
            $this->warnings[] = "Baris {$lineNumber}: Identifier atau Nama kosong.";

            return;
        }

        $schoolUnit = $this->normalizeUnit($unitRaw);
        if (! $schoolUnit) {
            $this->skipped++;
            $this->warnings[] = "Baris {$lineNumber} ({$identifier}): Unit sekolah '{$unitRaw}' tidak dikenali.";

            return;
        }

        $isClassRep = $this->voterRole === 'siswa' && $this->parseBoolean($classRepRaw);

        $existing = User::query()->where('identifier', $identifier)->first();

        if ($existing) {
            if ($existing->isAdmin()) {
                $this->skipped++;
                $this->warnings[] = "Baris {$lineNumber} ({$identifier}): Tidak dapat menimpa akun Admin.";

                return;
            }

            $existing->update([
                'name' => $name,
                'role' => $this->voterRole,
                'school_unit' => $schoolUnit,
                'class_name' => $className !== '' ? $className : null,
                'is_class_rep' => $hasClassRepColumn ? $isClassRep : ($this->voterRole === 'siswa' && $existing->is_class_rep),
            ]);
            $this->updated++;
        } else {
            $rounds = min(8, (int) config('hashing.bcrypt.rounds', 10));
            User::create([
                'identifier' => $identifier,
                'name' => $name,
                'password' => Hash::make($identifier, ['rounds' => $rounds]),
                'role' => $this->voterRole,
                'school_unit' => $schoolUnit,
                'class_name' => $className !== '' ? $className : null,
                'is_class_rep' => $isClassRep,
            ]);
            $this->imported++;
        }
    }

    private function normalizeUnit(string $value): ?string
    {
        $clean = strtolower(trim($value));
        $clean = preg_replace('/\s+/', ' ', $clean) ?? $clean;

        return match (true) {
            in_array($clean, ['amaliah_1', 'amaliah 1', 'smk amaliah 1', 'smk amaliah1', 'amaliah1', '1', 'unit 1'], true) => 'amaliah_1',
            in_array($clean, ['amaliah_2', 'amaliah 2', 'smk amaliah 2', 'smk amaliah2', 'amaliah2', '2', 'unit 2'], true) => 'amaliah_2',
            default => null,
        };
    }

    private function parseBoolean(string $value): bool
    {
        $clean = strtolower(trim($value));

        return in_array($clean, ['ya', 'yes', 'y', 'true', '1', 'ketua', 'ketua kelas', 'perwakilan'], true);
    }
}
