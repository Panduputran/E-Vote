<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'identifier',
        'name',
        'password',
        'role',
        'school_unit',
        'class_name',
        'is_class_rep',
        'has_voted_osis',
        'has_voted_mpk',
        'voted_at',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'is_class_rep' => 'boolean',
        'has_voted_osis' => 'boolean',
        'has_voted_mpk' => 'boolean',
        'voted_at' => 'datetime',
    ];

    protected $appends = [
        'school_unit_label',
        'role_label',
    ];

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isVoter(): bool
    {
        return in_array($this->role, ['siswa', 'guru'], true);
    }

    public function isClassRep(): bool
    {
        return $this->role === 'siswa' && (bool) $this->is_class_rep;
    }

    public function hasCompletedVoting(): bool
    {
        if (! $this->isVoter()) {
            return false;
        }

        if ($this->isClassRep()) {
            return (bool) $this->has_voted_osis && (bool) $this->has_voted_mpk;
        }

        return (bool) $this->has_voted_osis;
    }

    public function getSchoolUnitLabelAttribute(): string
    {
        return match ($this->school_unit) {
            'amaliah_1' => 'SMK Amaliah 1',
            'amaliah_2' => 'SMK Amaliah 2',
            'all' => 'SMK Amaliah 1 & 2',
            default => strtoupper((string) $this->school_unit),
        };
    }

    public function getRoleLabelAttribute(): string
    {
        if ($this->isClassRep()) {
            return 'Perwakilan Kelas';
        }

        return match ($this->role) {
            'admin' => 'Panitia / Admin',
            'guru' => 'Guru & Staf',
            'siswa' => 'Siswa',
            default => ucfirst((string) $this->role),
        };
    }
}
