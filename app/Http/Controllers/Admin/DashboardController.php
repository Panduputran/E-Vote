<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ElectionSetting;
use App\Services\ElectionStatsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private readonly ElectionStatsService $statsService
    ) {}

    public function index(): Response
    {
        $setting = ElectionSetting::current();
        $telemetry = $this->statsService->getVotingTimeline();

        return Inertia::render('Admin/Dashboard', [
            'participation' => $this->statsService->getParticipationStats(),
            'votingTimeline' => $telemetry['timeline'],
            'sparklineSeries' => $telemetry['sparkline'],
            'setting' => [
                'is_voting_open' => $setting->is_voting_open,
                'active_school_unit' => $setting->active_school_unit ?? 'all',
                'election_title' => $setting->election_title,
            ],
            'lastUpdated' => now('Asia/Jakarta')->format('H:i:s').' WIB',
        ]);
    }

    public function reveal(): Response
    {
        $setting = ElectionSetting::current();
        $blocksByKey = collect($this->statsService->getLiveCountBlocks())->keyBy('key');

        // Exact dramatic sequence: MPK A1 -> MPK A2 -> OSIS A1 -> OSIS A2
        $orderedStages = collect([
            'amaliah_1_mpk',
            'amaliah_2_mpk',
            'amaliah_1_osis',
            'amaliah_2_osis',
        ])->map(fn (string $key) => $blocksByKey->get($key))
            ->filter()
            ->values()
            ->all();

        return Inertia::render('Admin/Reveal', [
            'stages' => $orderedStages,
            'participation' => $this->statsService->getParticipationStats(),
            'setting' => [
                'is_voting_open' => $setting->is_voting_open,
                'active_school_unit' => $setting->active_school_unit ?? 'all',
                'election_title' => $setting->election_title,
            ],
            'generatedAt' => now('Asia/Jakarta')->format('d M Y, H:i').' WIB',
        ]);
    }

    public function toggleVoting(): RedirectResponse
    {
        $setting = ElectionSetting::current();
        $setting->update([
            'is_voting_open' => ! $setting->is_voting_open,
        ]);

        $statusLabel = $setting->is_voting_open ? 'DIBUKA' : 'DITUTUP';

        return back()->with('success', "Akses bilik suara berhasil {$statusLabel}.");
    }

    public function updateSettings(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'election_title' => ['sometimes', 'string', 'max:200'],
            'is_voting_open' => ['sometimes', 'boolean'],
            'active_school_unit' => ['sometimes', Rule::in(['all', 'amaliah_1', 'amaliah_2'])],
        ]);

        $setting = ElectionSetting::current();
        $setting->update($validated);

        if (isset($validated['active_school_unit'])) {
            $label = match ($validated['active_school_unit']) {
                'amaliah_1' => 'Bilik khusus SMK Amaliah 1',
                'amaliah_2' => 'Bilik khusus SMK Amaliah 2',
                default => 'Semua unit (SMK Amaliah 1 & 2)',
            };

            return back()->with('success', "Mode bilik diperbarui: {$label}.");
        }

        return back()->with('success', 'Pengaturan pemilu berhasil diperbarui.');
    }
}
