<?php

namespace App\Exports;

class VotersTemplateExport
{
    public function __construct(
        private readonly string $type = 'siswa'
    ) {}

    /** @return array<int, string> */
    public function headings(): array
    {
        if ($this->type === 'guru') {
            return ['no_urut', 'nama', 'unit_sekolah'];
        }

        return ['nisn', 'nama', 'kelas', 'unit_sekolah', 'ketua_kelas'];
    }

    /** @return array<int, array<int, string>> */
    public function rows(): array
    {
        if ($this->type === 'guru') {
            return [
                ['G105', 'Ahmad Syarif, S.Pd.', 'amaliah_1'],
                ['G205', 'Dewi Sartika, S.E.', 'amaliah_2'],
            ];
        }

        return [
            ['20261010', 'Raka Pratama', 'XI PPLG 1', 'amaliah_1', 'ya'],
            ['20261011', 'Nadia Kusuma', 'XI PPLG 1', 'amaliah_1', 'tidak'],
            ['20262010', 'Fikri Ramadhan', 'XI AKL 1', 'amaliah_2', 'ya'],
            ['20262011', 'Intan Permata', 'XI AKL 1', 'amaliah_2', 'tidak'],
        ];
    }
}
