<?php

namespace App\Http\Requests\Auth;

use App\Models\ElectionSetting;
use App\Models\User;
use Illuminate\Auth\Events\Lockout;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class LoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $type = $this->input('login_type');

        if ($type === 'siswa') {
            return [
                'login_type' => ['required', Rule::in(['siswa', 'guru', 'admin'])],
                'class_name' => ['required', 'string', 'max:100'],
                'name' => ['nullable', 'string', 'max:150'],
                'password' => ['required', 'string'],
            ];
        }

        if ($type === 'guru') {
            return [
                'login_type' => ['required', Rule::in(['siswa', 'guru', 'admin'])],
                'name' => ['required', 'string', 'max:150'],
                'password' => ['required', 'string'],
            ];
        }

        return [
            'login_type' => ['nullable', Rule::in(['siswa', 'guru', 'admin'])],
            'identifier' => ['required', 'string', 'max:100'],
            'password' => ['required', 'string'],
        ];
    }

    public function messages(): array
    {
        return [
            'class_name.required' => 'Silakan pilih kelas Anda terlebih dahulu.',
            'name.required' => 'Silakan masukkan nama Anda.',
            'identifier.required' => 'Username panitia wajib diisi.',
            'password.required' => 'NISN / No. Urut / Kata sandi wajib diisi.',
        ];
    }

    /**
     * Attempt to authenticate the voter or admin.
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function authenticate(): void
    {
        $this->ensureIsNotRateLimited();

        $type = $this->input('login_type');
        $password = trim((string) $this->input('password'));
        $user = null;

        if ($type === 'siswa') {
            $className = Str::lower(trim((string) $this->input('class_name')));
            $nameInput = trim((string) $this->input('name', ''));

            $candidate = User::query()
                ->where('role', 'siswa')
                ->where('identifier', $password)
                ->first();

            $passwordMatches = $candidate && Hash::check($password, $candidate->password);
            $classMatches = $candidate && Str::lower(trim((string) $candidate->class_name)) === $className;
            $nameMatches = $candidate && $this->matchesName($candidate->name, $nameInput);

            if (! $candidate || ! $passwordMatches || ! $classMatches || ! $nameMatches) {
                RateLimiter::hit($this->throttleKey());

                $message = (! $candidate || ! $passwordMatches)
                    ? 'NISN tidak ditemukan atau tidak sesuai.'
                    : (! $classMatches
                        ? 'Kelas yang dipilih tidak sesuai dengan NISN Anda.'
                        : 'Nama tidak sesuai dengan data pemilik NISN tersebut.');

                throw ValidationException::withMessages([
                    'identifier' => $message,
                ]);
            }

            $user = $candidate;
            Auth::login($user, false);
        } elseif ($type === 'guru') {
            $nameInput = trim((string) $this->input('name'));

            $candidate = User::query()
                ->where('role', 'guru')
                ->whereRaw('LOWER(identifier) = ?', [Str::lower($password)])
                ->first();

            $passwordMatches = $candidate && (
                Hash::check($password, $candidate->password)
                || Hash::check(strtoupper($password), $candidate->password)
                || Hash::check($candidate->identifier, $candidate->password)
            );
            $nameMatches = $candidate && $this->matchesName($candidate->name, $nameInput);

            if (! $candidate || ! $passwordMatches || ! $nameMatches) {
                RateLimiter::hit($this->throttleKey());

                throw ValidationException::withMessages([
                    'identifier' => 'Nama guru atau No. Urut guru tidak sesuai.',
                ]);
            }

            $user = $candidate;
            Auth::login($user, false);
        } else {
            // Admin / Panitia (or direct identifier+password fallback)
            $identifier = trim((string) $this->input('identifier'));

            if (! Auth::attempt(['identifier' => $identifier, 'password' => (string) $this->input('password')], false)) {
                RateLimiter::hit($this->throttleKey());

                throw ValidationException::withMessages([
                    'identifier' => 'Username atau kata sandi tidak sesuai.',
                ]);
            }

            $user = Auth::user();

            if ($type === 'admin' && $user && ! $user->isAdmin()) {
                Auth::guard('web')->logout();
                $this->session()->invalidate();
                $this->session()->regenerateToken();

                throw ValidationException::withMessages([
                    'identifier' => 'Akun tersebut bukan akun Panitia / Admin.',
                ]);
            }
        }

        if ($user && $user->isVoter()) {
            if ($user->hasCompletedVoting()) {
                $votedTime = $user->voted_at
                    ? $user->voted_at->timezone('Asia/Jakarta')->format('H:i')
                    : now('Asia/Jakarta')->format('H:i');

                Auth::guard('web')->logout();
                $this->session()->invalidate();
                $this->session()->regenerateToken();

                throw ValidationException::withMessages([
                    'identifier' => "Terima kasih, Anda sudah menggunakan hak suara pada pukul {$votedTime}.",
                ]);
            }

            $setting = ElectionSetting::current();
            if (! $setting->is_voting_open) {
                Auth::guard('web')->logout();
                $this->session()->invalidate();
                $this->session()->regenerateToken();

                throw ValidationException::withMessages([
                    'identifier' => 'Bilik suara sedang ditutup oleh panitia pemilu. Silakan hubungi panitia untuk informasi lebih lanjut.',
                ]);
            }

            $activeUnit = $setting->active_school_unit ?? 'all';
            if (in_array($activeUnit, ['amaliah_1', 'amaliah_2'], true) && $user->school_unit !== $activeUnit) {
                $unitLabel = $activeUnit === 'amaliah_1' ? 'SMK Amaliah 1' : 'SMK Amaliah 2';

                Auth::guard('web')->logout();
                $this->session()->invalidate();
                $this->session()->regenerateToken();

                throw ValidationException::withMessages([
                    'identifier' => "Bilik suara saat ini hanya dibuka untuk pemilih {$unitLabel}.",
                ]);
            }
        }

        RateLimiter::clear($this->throttleKey());
    }

    /**
     * Match optional/partial first name cleanly (case-insensitive, supports titles like Drs.).
     */
    private function matchesName(string $storedName, string $inputName): bool
    {
        $cleanInput = Str::lower(trim($inputName));
        if ($cleanInput === '') {
            return true;
        }

        $cleanStored = Str::lower(trim($storedName));

        // Exact substring match covers first name, middle name, or full name
        return str_contains($cleanStored, $cleanInput);
    }

    public function ensureIsNotRateLimited(): void
    {
        if (! RateLimiter::tooManyAttempts($this->throttleKey(), 10)) {
            return;
        }

        event(new Lockout($this));

        $seconds = RateLimiter::availableIn($this->throttleKey());

        throw ValidationException::withMessages([
            'identifier' => "Terlalu banyak percobaan login. Silakan coba lagi dalam {$seconds} detik.",
        ]);
    }

    public function throttleKey(): string
    {
        $key = $this->input('identifier')
            ?: ($this->input('login_type').':'.$this->input('class_name').':'.$this->input('name'));

        return Str::transliterate(Str::lower(trim((string) $key)).'|'.$this->ip());
    }
}
