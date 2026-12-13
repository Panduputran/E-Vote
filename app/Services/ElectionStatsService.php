<?php

namespace App\Services;

use App\Models\Candidate;
use App\Models\User;
use App\Models\Vote;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class ElectionStatsService
{
    /**
     * Build the 4 Live Count blocks:
     * 1. OSIS SMK Amaliah 1
     * 2. MPK SMK Amaliah 1
     * 3. OSIS SMK Amaliah 2
     * 4. MPK SMK Amaliah 2
     *
     * @return array<int, array<string, mixed>>
     */
    public function getLiveCountBlocks(): array
    {
        $candidates = Candidate::query()
            ->orderBy('school_unit')
            ->orderByRaw("CASE WHEN category = 'osis' THEN 1 ELSE 2 END")
            ->orderBy('candidate_number')
            ->get();

        $voteAggregates = Vote::query()
            ->select(
                'candidate_id',
                DB::raw('COUNT(*) as total_votes'),
                DB::raw("SUM(CASE WHEN voter_type = 'siswa' THEN 1 ELSE 0 END) as siswa_votes"),
                DB::raw("SUM(CASE WHEN voter_type = 'guru' THEN 1 ELSE 0 END) as guru_votes")
            )
            ->groupBy('candidate_id')
            ->get()
            ->keyBy('candidate_id');

        $definitions = [
            [
                'key' => 'amaliah_1_osis',
                'school_unit' => 'amaliah_1',
                'school_unit_label' => 'SMK Amaliah 1',
                'category' => 'osis',
                'category_label' => 'OSIS',
                'title' => 'Perolehan Suara OSIS SMK Amaliah 1',
                'subtitle' => 'Seluruh Siswa & Guru SMK Amaliah 1',
            ],
            [
                'key' => 'amaliah_1_mpk',
                'school_unit' => 'amaliah_1',
                'school_unit_label' => 'SMK Amaliah 1',
                'category' => 'mpk',
                'category_label' => 'MPK',
                'title' => 'Perolehan Suara MPK SMK Amaliah 1',
                'subtitle' => 'Khusus Perwakilan Kelas SMK Amaliah 1',
            ],
            [
                'key' => 'amaliah_2_osis',
                'school_unit' => 'amaliah_2',
                'school_unit_label' => 'SMK Amaliah 2',
                'category' => 'osis',
                'category_label' => 'OSIS',
                'title' => 'Perolehan Suara OSIS SMK Amaliah 2',
                'subtitle' => 'Seluruh Siswa & Guru SMK Amaliah 2',
            ],
            [
                'key' => 'amaliah_2_mpk',
                'school_unit' => 'amaliah_2',
                'school_unit_label' => 'SMK Amaliah 2',
                'category' => 'mpk',
                'category_label' => 'MPK',
                'title' => 'Perolehan Suara MPK SMK Amaliah 2',
                'subtitle' => 'Khusus Perwakilan Kelas SMK Amaliah 2',
            ],
        ];

        $blocks = [];

        foreach ($definitions as $def) {
            $groupCandidates = $candidates
                ->where('school_unit', $def['school_unit'])
                ->where('category', $def['category'])
                ->values();

            $totalVotes = $groupCandidates->sum(function (Candidate $c) use ($voteAggregates) {
                return (int) ($voteAggregates->get($c->id)?->total_votes ?? 0);
            });

            $mappedCandidates = $groupCandidates->map(function (Candidate $c) use ($voteAggregates, $totalVotes) {
                $agg = $voteAggregates->get($c->id);
                $votes = (int) ($agg?->total_votes ?? 0);
                $siswaVotes = (int) ($agg?->siswa_votes ?? 0);
                $guruVotes = (int) ($agg?->guru_votes ?? 0);
                $percentage = $totalVotes > 0 ? round(($votes / $totalVotes) * 100, 1) : 0.0;

                return [
                    'id' => $c->id,
                    'candidate_number' => $c->candidate_number,
                    'formatted_number' => $c->formatted_number,
                    'chairman_name' => $c->chairman_name,
                    'chairman_class' => $c->chairman_class,
                    'vice_chairman_name' => $c->vice_chairman_name,
                    'vice_chairman_class' => $c->vice_chairman_class,
                    'photo_url' => $c->photo_url,
                    'votes' => $votes,
                    'siswa_votes' => $siswaVotes,
                    'guru_votes' => $guruVotes,
                    'percentage' => $percentage,
                ];
            })->values()->all();

            $maxVotes = collect($mappedCandidates)->max('votes') ?? 0;
            $leadersCount = collect($mappedCandidates)->where('votes', $maxVotes)->count();

            $mappedCandidates = collect($mappedCandidates)->map(function (array $item) use ($maxVotes, $leadersCount) {
                $item['is_leading'] = $maxVotes > 0 && $item['votes'] === $maxVotes && $leadersCount === 1;

                return $item;
            })->all();

            $blocks[] = [
                ...$def,
                'total_votes' => $totalVotes,
                'candidates' => $mappedCandidates,
            ];
        }

        return $blocks;
    }

    /**
     * Build DPT participation metrics separated by school unit and voter role.
     *
     * @return array<string, mixed>
     */
    public function getParticipationStats(): array
    {
        $amaliah1 = $this->unitParticipation('amaliah_1', 'SMK Amaliah 1');
        $amaliah2 = $this->unitParticipation('amaliah_2', 'SMK Amaliah 2');

        $totalDpt = $amaliah1['total'] + $amaliah2['total'];
        $totalVoted = $amaliah1['voted'] + $amaliah2['voted'];
        $totalNotVoted = $totalDpt - $totalVoted;

        $totalClassReps = $amaliah1['class_reps']['total'] + $amaliah2['class_reps']['total'];
        $totalClassRepsVoted = $amaliah1['class_reps']['voted'] + $amaliah2['class_reps']['voted'];

        return [
            'overall' => [
                'total' => $totalDpt,
                'voted' => $totalVoted,
                'not_voted' => $totalNotVoted,
                'percentage' => $totalDpt > 0 ? round(($totalVoted / $totalDpt) * 100, 1) : 0.0,
                'class_reps_total' => $totalClassReps,
                'class_reps_voted' => $totalClassRepsVoted,
                'class_reps_percentage' => $totalClassReps > 0 ? round(($totalClassRepsVoted / $totalClassReps) * 100, 1) : 0.0,
            ],
            'amaliah_1' => $amaliah1,
            'amaliah_2' => $amaliah2,
        ];
    }

    /**
     * Build hourly voting telemetry series (WIB) for Recharts AreaChart / BarChart
     * and cumulative sparkline array for the hero MetricTile.
     *
     * @return array{timeline: array<int, array<string, mixed>>, sparkline: array<int, int>}
     */
    public function getVotingTimeline(): array
    {
        $votes = Vote::query()
            ->where('category', 'osis')
            ->orderBy('created_at')
            ->get(['school_unit', 'created_at']);

        if ($votes->isEmpty()) {
            return [
                'timeline' => [],
                'sparkline' => [0, 0],
            ];
        }

        $buckets = [];
        foreach ($votes as $vote) {
            $hourKey = $vote->created_at
                ? $vote->created_at->timezone('Asia/Jakarta')->format('H:00')
                : now('Asia/Jakarta')->format('H:00');

            if (! isset($buckets[$hourKey])) {
                $buckets[$hourKey] = [
                    'label' => $hourKey,
                    'fullLabel' => "Pukul {$hourKey} WIB",
                    'amaliah_1' => 0,
                    'amaliah_2' => 0,
                    'total' => 0,
                ];
            }

            if ($vote->school_unit === 'amaliah_1') {
                $buckets[$hourKey]['amaliah_1']++;
            } elseif ($vote->school_unit === 'amaliah_2') {
                $buckets[$hourKey]['amaliah_2']++;
            }
            $buckets[$hourKey]['total']++;
        }

        ksort($buckets);
        $timeline = array_values($buckets);

        $cumulative = 0;
        $sparkline = [];
        foreach ($timeline as $point) {
            $cumulative += $point['total'];
            $sparkline[] = $cumulative;
        }

        return [
            'timeline' => $timeline,
            'sparkline' => $sparkline,
        ];
    }

    /**
     * Return class representatives with MPK voting status per class.
     */
    public function getClassRepStatus(): Collection
    {
        return User::query()
            ->where('role', 'siswa')
            ->where('is_class_rep', true)
            ->orderBy('school_unit')
            ->orderBy('class_name')
            ->orderBy('name')
            ->get()
            ->map(fn (User $u) => [
                'id' => $u->id,
                'identifier' => $u->identifier,
                'name' => $u->name,
                'class_name' => $u->class_name ?? '-',
                'school_unit' => $u->school_unit,
                'school_unit_label' => $u->school_unit_label,
                'has_voted_osis' => $u->has_voted_osis,
                'has_voted_mpk' => $u->has_voted_mpk,
                'voted_at' => $u->voted_at?->timezone('Asia/Jakarta')->format('d M Y H:i'),
            ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function unitParticipation(string $unit, string $label): array
    {
        $base = User::query()
            ->where('school_unit', $unit)
            ->whereIn('role', ['siswa', 'guru']);

        $siswaTotal = (clone $base)->where('role', 'siswa')->count();
        $siswaVoted = (clone $base)->where('role', 'siswa')->where('has_voted_osis', true)->count();

        $guruTotal = (clone $base)->where('role', 'guru')->count();
        $guruVoted = (clone $base)->where('role', 'guru')->where('has_voted_osis', true)->count();

        $classRepTotal = (clone $base)->where('role', 'siswa')->where('is_class_rep', true)->count();
        $classRepVoted = (clone $base)->where('role', 'siswa')->where('is_class_rep', true)->where('has_voted_mpk', true)->count();

        $total = $siswaTotal + $guruTotal;
        $voted = $siswaVoted + $guruVoted;

        return [
            'school_unit' => $unit,
            'label' => $label,
            'total' => $total,
            'voted' => $voted,
            'not_voted' => $total - $voted,
            'percentage' => $total > 0 ? round(($voted / $total) * 100, 1) : 0.0,
            'siswa' => [
                'total' => $siswaTotal,
                'voted' => $siswaVoted,
                'not_voted' => $siswaTotal - $siswaVoted,
                'percentage' => $siswaTotal > 0 ? round(($siswaVoted / $siswaTotal) * 100, 1) : 0.0,
            ],
            'guru' => [
                'total' => $guruTotal,
                'voted' => $guruVoted,
                'not_voted' => $guruTotal - $guruVoted,
                'percentage' => $guruTotal > 0 ? round(($guruVoted / $guruTotal) * 100, 1) : 0.0,
            ],
            'class_reps' => [
                'total' => $classRepTotal,
                'voted' => $classRepVoted,
                'not_voted' => $classRepTotal - $classRepVoted,
                'percentage' => $classRepTotal > 0 ? round(($classRepVoted / $classRepTotal) * 100, 1) : 0.0,
            ],
        ];
    }
}
