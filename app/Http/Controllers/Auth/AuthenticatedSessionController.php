<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\Candidate;
use App\Models\ElectionSetting;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    /**
     * Display the voter login view filtered by active_school_unit.
     */
    public function create(): Response
    {
        $setting = ElectionSetting::current();
        $activeUnit = $setting->active_school_unit ?? 'all';

        $candidatesQuery = Candidate::query()
            ->orderBy('school_unit')
            ->orderByRaw("CASE WHEN category = 'osis' THEN 1 ELSE 2 END")
            ->orderBy('candidate_number');

        if (in_array($activeUnit, ['amaliah_1', 'amaliah_2'], true)) {
            $candidatesQuery->where('school_unit', $activeUnit);
        }

        $candidates = $candidatesQuery->get([
            'id',
            'school_unit',
            'category',
            'candidate_number',
            'chairman_name',
            'chairman_class',
            'vice_chairman_name',
            'vice_chairman_class',
            'photo_path',
            'vision',
            'mission',
            'work_programs',
        ]);

        $classesQuery = User::query()
            ->where('role', 'siswa')
            ->whereNotNull('class_name')
            ->where('class_name', '!=', '')
            ->select('class_name', 'school_unit')
            ->distinct()
            ->orderBy('school_unit')
            ->orderBy('class_name');

        if (in_array($activeUnit, ['amaliah_1', 'amaliah_2'], true)) {
            $classesQuery->where('school_unit', $activeUnit);
        }

        $classes = $classesQuery->get()
            ->map(fn ($row) => [
                'name' => $row->class_name,
                'school_unit' => $row->school_unit,
                'school_unit_label' => $row->school_unit === 'amaliah_1' ? 'SMK Amaliah 1' : 'SMK Amaliah 2',
            ])
            ->values();

        return Inertia::render('Auth/Login', [
            'candidates' => $candidates,
            'classes' => $classes,
            'activeSchoolUnit' => $activeUnit,
            'status' => session('status'),
        ]);
    }

    /**
     * Dedicated Admin / Panitia Login page (/admin/login).
     */
    public function createAdmin(): Response
    {
        return Inertia::render('Auth/AdminLogin');
    }

    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request): RedirectResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        $user = $request->user();

        if ($user->isAdmin()) {
            return redirect()->intended(route('admin.dashboard'));
        }

        return redirect()->route('voter.booth');
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $wasAdmin = $request->user()?->isAdmin();

        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return $wasAdmin ? redirect()->route('admin.login') : redirect()->route('login');
    }
}
