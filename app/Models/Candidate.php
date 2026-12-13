<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Candidate extends Model
{
    use HasFactory;

    protected $fillable = [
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
    ];

    protected $casts = [
        'candidate_number' => 'integer',
    ];

    protected $appends = [
        'photo_url',
        'school_unit_label',
        'category_label',
        'formatted_number',
    ];

    public function votes(): HasMany
    {
        return $this->hasMany(Vote::class);
    }

    public function getPhotoUrlAttribute(): ?string
    {
        if (! $this->photo_path) {
            return null;
        }

        if (str_starts_with($this->photo_path, 'http://') || str_starts_with($this->photo_path, 'https://') || str_starts_with($this->photo_path, '/')) {
            return $this->photo_path;
        }

        return Storage::url($this->photo_path);
    }

    public function getSchoolUnitLabelAttribute(): string
    {
        return match ($this->school_unit) {
            'amaliah_1' => 'SMK Amaliah 1',
            'amaliah_2' => 'SMK Amaliah 2',
            default => strtoupper((string) $this->school_unit),
        };
    }

    public function getCategoryLabelAttribute(): string
    {
        return strtoupper((string) $this->category);
    }

    public function getFormattedNumberAttribute(): string
    {
        return str_pad((string) $this->candidate_number, 2, '0', STR_PAD_LEFT);
    }
}
