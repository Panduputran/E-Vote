<?php

namespace App\Http\Middleware;

use App\Models\ElectionSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version (tracks Vite manifest so browser auto-reloads on new builds).
     */
    public function version(Request $request): ?string
    {
        $manifest = public_path('build/manifest.json');
        if (file_exists($manifest)) {
            return md5_file($manifest) ?: parent::version($request);
        }

        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $setting = null;
        try {
            if (Schema::hasTable('election_settings')) {
                $setting = ElectionSetting::current();
            }
        } catch (\Throwable $e) {
            $setting = null;
        }

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user() ? [
                    'id' => $request->user()->id,
                    'identifier' => $request->user()->identifier,
                    'name' => $request->user()->name,
                    'role' => $request->user()->role,
                    'role_label' => $request->user()->role_label,
                    'school_unit' => $request->user()->school_unit,
                    'school_unit_label' => $request->user()->school_unit_label,
                    'class_name' => $request->user()->class_name,
                    'is_class_rep' => $request->user()->is_class_rep,
                    'has_voted_osis' => $request->user()->has_voted_osis,
                    'has_voted_mpk' => $request->user()->has_voted_mpk,
                    'voted_at' => $request->user()->voted_at?->timezone('Asia/Jakarta')->format('H:i'),
                ] : null,
            ],
            'election' => $setting ? [
                'is_voting_open' => $setting->is_voting_open,
                'active_school_unit' => $setting->active_school_unit ?? 'all',
                'election_title' => $setting->election_title,
            ] : [
                'is_voting_open' => true,
                'active_school_unit' => 'all',
                'election_title' => 'Pemilu Raya OSIS & MPK SMK Amaliah 1 & 2 Periode 2026/2027',
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
