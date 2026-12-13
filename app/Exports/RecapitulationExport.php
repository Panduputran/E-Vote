<?php

namespace App\Exports;

use App\Services\ElectionStatsService;

class RecapitulationExport
{
    public function __construct(
        private readonly ElectionStatsService $statsService,
        private readonly string $electionTitle
    ) {}

    /** @return array<int, string> */
    public function headings(): array
    {
        return [
            'Kategori Pemilihan',
            'Unit Sekolah',
            'No. Urut',
            'Calon Ketua',
            'Kelas Ketua',
            'Calon Wakil Ketua',
            'Kelas Wakil',
            'Suara Siswa',
            'Suara Guru',
            'Total Suara Sah',
            'Persentase (%)',
        ];
    }

    /** @return array<int, array<int, mixed>> */
    public function rows(): array
    {
        $rows = [];
        $blocks = $this->statsService->getLiveCountBlocks();

        foreach ($blocks as $block) {
            foreach ($block['candidates'] as $c) {
                $rows[] = [
                    $block['category_label'],
                    $block['school_unit_label'],
                    $c['formatted_number'],
                    $c['chairman_name'],
                    $c['chairman_class'],
                    $c['vice_chairman_name'],
                    $c['vice_chairman_class'],
                    $c['siswa_votes'],
                    $c['guru_votes'],
                    $c['votes'],
                    number_format((float) $c['percentage'], 1).'%',
                ];
            }
        }

        $participation = $this->statsService->getParticipationStats();
        $rows[] = ['', '', '', '', '', '', '', '', '', '', ''];
        $rows[] = ['RINGKASAN PARTISIPASI PEMILIH', 'Unit Sekolah', 'Total Pemilih', 'Sudah Memilih', 'Belum Memilih', 'Kehadiran (%)', 'Siswa Memilih', 'Guru Memilih', 'Perwakilan Kelas (MPK)', '', ''];

        foreach (['amaliah_1', 'amaliah_2'] as $unitKey) {
            $u = $participation[$unitKey];
            $rows[] = [
                $this->electionTitle,
                $u['label'],
                $u['total'],
                $u['voted'],
                $u['not_voted'],
                number_format((float) $u['percentage'], 1).'%',
                "{$u['siswa']['voted']}/{$u['siswa']['total']}",
                "{$u['guru']['voted']}/{$u['guru']['total']}",
                "{$u['class_reps']['voted']}/{$u['class_reps']['total']}",
                '',
                '',
            ];
        }

        return $rows;
    }
}
