<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ElectionSetting extends Model
{
    protected $fillable = [
        'is_voting_open',
        'active_school_unit',
        'election_title',
    ];

    protected $casts = [
        'is_voting_open' => 'boolean',
    ];

    public static function current(): self
    {
        return static::query()->firstOrCreate(
            ['id' => 1],
            [
                'is_voting_open' => true,
                'active_school_unit' => 'all',
                'election_title' => 'Pemilu Raya OSIS & MPK SMK Amaliah 1 & 2 Periode 2026/2027',
            ]
        );
    }
}
