<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class StudentSeeder extends Seeder
{
    /**
     * Legacy dummy siswa identifiers removed when real attendance data is seeded.
     *
     * @var array<int, string>
     */
    private const LEGACY_SAMPLE_SISWA = [
        '20261101', '20261102', '20261103',
        '20261001', '20261002', '20261003',
        '20262101', '20262102', '20262103',
        '20262001', '20262002', '20262003',
    ];

    public function run(): void
    {
        $dataPath = database_path('seeders/data/students.php');
        if (! is_file($dataPath)) {
            $this->command?->warn('File database/seeders/data/students.php tidak ditemukan. Lewati seeding siswa (gunakan fitur Import Excel di menu Data Pemilih atau salin dari students.example.php).');

            return;
        }

        /** @var array<int, array{0: string, 1: string, 2: string, 3: string}> $students */
        $students = require $dataPath;

        // Remove legacy dummy siswa accounts so class dropdowns only show real school classes
        User::query()
            ->where('role', 'siswa')
            ->whereIn('identifier', self::LEGACY_SAMPLE_SISWA)
            ->delete();

        $existingByIdentifier = User::query()
            ->where('role', 'siswa')
            ->get(['id', 'identifier', 'name', 'school_unit', 'class_name'])
            ->keyBy('identifier');

        $rounds = min(8, (int) config('hashing.bcrypt.rounds', 10));
        $now = now();
        $toInsert = [];

        foreach ($students as [$schoolUnit, $className, $nisn, $name]) {
            if ($existingByIdentifier->has($nisn)) {
                $existing = $existingByIdentifier->get($nisn);
                if (
                    $existing->name !== $name
                    || $existing->school_unit !== $schoolUnit
                    || $existing->class_name !== $className
                ) {
                    User::query()
                        ->where('id', $existing->id)
                        ->update([
                            'name' => $name,
                            'school_unit' => $schoolUnit,
                            'class_name' => $className,
                            'updated_at' => $now,
                        ]);
                }

                continue;
            }

            $toInsert[] = [
                'identifier' => $nisn,
                'name' => $name,
                'password' => Hash::make($nisn, ['rounds' => $rounds]),
                'role' => 'siswa',
                'school_unit' => $schoolUnit,
                'class_name' => $className,
                'is_class_rep' => false,
                'has_voted_osis' => false,
                'has_voted_mpk' => false,
                'voted_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ];

            if (count($toInsert) >= 200) {
                User::query()->insert($toInsert);
                $toInsert = [];
            }
        }

        if (! empty($toInsert)) {
            User::query()->insert($toInsert);
        }
    }
}
