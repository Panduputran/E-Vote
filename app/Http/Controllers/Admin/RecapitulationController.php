<?php

namespace App\Http\Controllers\Admin;

use App\Exports\RecapitulationExport;
use App\Http\Controllers\Controller;
use App\Models\ElectionSetting;
use App\Services\ElectionStatsService;
use App\Services\SpreadsheetService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Response as HttpResponse;
use Inertia\Inertia;
use Inertia\Response;

class RecapitulationController extends Controller
{
    public function __construct(
        private readonly ElectionStatsService $statsService,
        private readonly SpreadsheetService $spreadsheet
    ) {}

    public function index(): Response
    {
        $setting = ElectionSetting::current();

        return Inertia::render('Admin/Recapitulation/Index', [
            'liveCountBlocks' => $this->statsService->getLiveCountBlocks(),
            'participation' => $this->statsService->getParticipationStats(),
            'classReps' => $this->statsService->getClassRepStatus(),
            'setting' => [
                'is_voting_open' => $setting->is_voting_open,
                'election_title' => $setting->election_title,
            ],
            'generatedAt' => now('Asia/Jakarta')->translatedFormat('d F Y, H:i').' WIB',
            'xlsxSupported' => true,
        ]);
    }

    public function exportPdf(): HttpResponse
    {
        $setting = ElectionSetting::current();
        $liveCountBlocks = $this->statsService->getLiveCountBlocks();
        $participation = $this->statsService->getParticipationStats();
        $classReps = $this->statsService->getClassRepStatus();

        $pdf = Pdf::loadView('pdf.recapitulation', [
            'setting' => $setting,
            'liveCountBlocks' => $liveCountBlocks,
            'participation' => $participation,
            'classReps' => $classReps,
            'generatedAt' => now('Asia/Jakarta')->format('d/m/Y H:i').' WIB',
            'dateLabel' => now('Asia/Jakarta')->format('d F Y'),
        ])->setPaper('a4', 'portrait');

        $filename = 'Berita_Acara_Pemilu_OSIS_MPK_SMK_Amaliah_'.now('Asia/Jakarta')->format('Ymd_His').'.pdf';

        return $pdf->download($filename);
    }

    public function exportExcel(): HttpResponse
    {
        $setting = ElectionSetting::current();
        $export = new RecapitulationExport($this->statsService, $setting->election_title);
        $timestamp = now('Asia/Jakarta')->format('Ymd_His');

        $binary = $this->spreadsheet->buildXlsxBinary(
            $export->headings(),
            $export->rows(),
            'Rekapitulasi_Pemilu'
        );

        return response($binary, 200, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => "attachment; filename=\"Rekapitulasi_Pemilu_OSIS_MPK_Amaliah_{$timestamp}.xlsx\"",
            'Content-Length' => strlen($binary),
        ]);
    }
}
