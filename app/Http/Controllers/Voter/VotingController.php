<?php

namespace App\Http\Controllers\Voter;

use App\Http\Controllers\Controller;
use App\Models\Candidate;
use App\Models\ElectionSetting;
use App\Models\User;
use App\Models\Vote;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class VotingController extends Controller
{
    /**
     * Display the digital voting booth with strict school unit isolation.
     */
    public function booth(Request $request): Response|RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        if ($user->hasCompletedVoting()) {
            $votedTime = $user->voted_at
                ? $user->voted_at->timezone('Asia/Jakarta')->format('H:i')
                : now('Asia/Jakarta')->format('H:i');

            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')
                ->with('error', "Terima kasih, Anda sudah menggunakan hak suara pada pukul {$votedTime}.");
        }

        $setting = ElectionSetting::current();
        if (! $setting->is_voting_open) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')
                ->with('error', 'Bilik suara sedang ditutup oleh panitia pemilu.');
        }

        // Strict school unit isolation: voter ONLY sees candidates from their own school unit
        $osisCandidates = Candidate::query()
            ->where('school_unit', $user->school_unit)
            ->where('category', 'osis')
            ->orderBy('candidate_number')
            ->get();

        // Only class representatives receive the MPK ballot
        $mpkCandidates = $user->isClassRep()
            ? Candidate::query()
                ->where('school_unit', $user->school_unit)
                ->where('category', 'mpk')
                ->orderBy('candidate_number')
                ->get()
            : collect();

        return Inertia::render('Voter/Booth', [
            'osisCandidates' => $osisCandidates,
            'mpkCandidates' => $mpkCandidates,
            'isClassRep' => $user->isClassRep(),
        ]);
    }

    /**
     * Store the voter's ballot(s) atomically using DB::transaction and lockForUpdate.
     */
    public function store(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        $rules = [
            'osis_candidate_id' => ['required', 'integer', 'exists:candidates,id'],
        ];

        if ($user->isClassRep()) {
            $rules['mpk_candidate_id'] = ['required', 'integer', 'exists:candidates,id'];
        }

        $validated = $request->validate($rules, [
            'osis_candidate_id.required' => 'Silakan pilih salah satu Paslon OSIS terlebih dahulu.',
            'mpk_candidate_id.required' => 'Silakan pilih salah satu Paslon MPK terlebih dahulu.',
        ]);

        // Prevent non-class-rep from injecting an MPK ballot
        if (! $user->isClassRep() && $request->filled('mpk_candidate_id')) {
            throw ValidationException::withMessages([
                'mpk_candidate_id' => 'Anda tidak memiliki hak suara untuk surat suara MPK.',
            ]);
        }

        $now = now();

        DB::transaction(function () use ($user, $validated, $now) {
            $setting = ElectionSetting::current();
            if (! $setting->is_voting_open) {
                throw ValidationException::withMessages([
                    'vote' => 'Bilik suara telah ditutup oleh panitia pemilu.',
                ]);
            }

            /** @var User $lockedUser */
            $lockedUser = User::query()
                ->where('id', $user->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedUser->hasCompletedVoting() || $lockedUser->has_voted_osis) {
                $votedTime = $lockedUser->voted_at
                    ? $lockedUser->voted_at->timezone('Asia/Jakarta')->format('H:i')
                    : $now->timezone('Asia/Jakarta')->format('H:i');

                throw ValidationException::withMessages([
                    'vote' => "Terima kasih, Anda sudah menggunakan hak suara pada pukul {$votedTime}.",
                ]);
            }

            // Strict school unit & category verification for OSIS ballot
            $osisCandidate = Candidate::query()
                ->where('id', $validated['osis_candidate_id'])
                ->where('school_unit', $lockedUser->school_unit)
                ->where('category', 'osis')
                ->first();

            if (! $osisCandidate) {
                throw ValidationException::withMessages([
                    'osis_candidate_id' => 'Paslon OSIS tidak valid untuk unit sekolah Anda.',
                ]);
            }

            // Insert anonymous OSIS vote (NO user_id stored — Luber Jurdil)
            Vote::create([
                'candidate_id' => $osisCandidate->id,
                'school_unit' => $lockedUser->school_unit,
                'category' => 'osis',
                'voter_type' => $lockedUser->role,
                'created_at' => $now,
            ]);

            $votedMpk = false;

            if ($lockedUser->isClassRep()) {
                // Strict school unit & category verification for MPK ballot
                $mpkCandidate = Candidate::query()
                    ->where('id', $validated['mpk_candidate_id'])
                    ->where('school_unit', $lockedUser->school_unit)
                    ->where('category', 'mpk')
                    ->first();

                if (! $mpkCandidate) {
                    throw ValidationException::withMessages([
                        'mpk_candidate_id' => 'Paslon MPK tidak valid untuk unit sekolah Anda.',
                    ]);
                }

                // Insert anonymous MPK vote (NO user_id stored)
                Vote::create([
                    'candidate_id' => $mpkCandidate->id,
                    'school_unit' => $lockedUser->school_unit,
                    'category' => 'mpk',
                    'voter_type' => 'siswa',
                    'created_at' => $now,
                ]);

                $votedMpk = true;
            }

            $lockedUser->forceFill([
                'has_voted_osis' => true,
                'has_voted_mpk' => $votedMpk,
                'voted_at' => $now,
            ])->save();
        });

        $user->refresh();

        $request->session()->put('vote_receipt', [
            'voter_name' => $user->name,
            'identifier' => $user->identifier,
            'school_unit_label' => $user->school_unit_label,
            'role_label' => $user->role_label,
            'class_name' => $user->class_name,
            'is_class_rep' => $user->isClassRep(),
            'voted_at' => $now->timezone('Asia/Jakarta')->format('d M Y, H:i:s').' WIB',
        ]);

        return redirect()->route('voter.success');
    }

    /**
     * Display the voting completion receipt with 5-second auto-logout countdown.
     */
    public function success(Request $request): Response|RedirectResponse
    {
        /** @var User|null $user */
        $user = $request->user();

        if (! $user) {
            return redirect()->route('login');
        }

        $user->refresh();

        if (! $user->hasCompletedVoting()) {
            return redirect()->route('voter.booth');
        }

        $receipt = $request->session()->get('vote_receipt', [
            'voter_name' => $user->name,
            'identifier' => $user->identifier,
            'school_unit_label' => $user->school_unit_label,
            'role_label' => $user->role_label,
            'class_name' => $user->class_name,
            'is_class_rep' => $user->isClassRep(),
            'voted_at' => ($user->voted_at ?? now())->timezone('Asia/Jakarta')->format('d M Y, H:i:s').' WIB',
        ]);

        return Inertia::render('Voter/Success', [
            'receipt' => $receipt,
        ]);
    }
}
