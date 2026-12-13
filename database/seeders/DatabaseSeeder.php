<?php

namespace Database\Seeders;

use App\Models\ElectionSetting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Default Election Settings
        ElectionSetting::updateOrCreate(
            ['id' => 1],
            [
                'is_voting_open' => true,
                'active_school_unit' => 'all',
                'election_title' => 'Pemilu Raya OSIS & MPK SMK Amaliah 1 & 2 Periode 2026/2027',
            ]
        );

        // 2. Panitia / Admin Account (credentials configurable via .env)
        $adminIdentifier = (string) env('ADMIN_USERNAME', 'admin');
        $adminPassword = (string) env('ADMIN_PASSWORD', 'admin123');

        User::updateOrCreate(
            ['identifier' => $adminIdentifier],
            [
                'name' => 'Panitia Pemilu OSIS & MPK',
                'password' => Hash::make($adminPassword),
                'role' => 'admin',
                'school_unit' => 'all',
                'class_name' => null,
                'is_class_rep' => false,
            ]
        );

        // 3. 8 Official Pasangan Calon OSIS & MPK
        $this->call(CandidateSeeder::class);

        // 4. Official Siswa Data from Attendance Workbooks (SMK Amaliah 1 & 2, using NISN)
        $this->call(StudentSeeder::class);

        // 5. Sample Guru Accounts (dapat diganti/diimport via menu Data Pemilih)
        $teachers = [
            ['identifier' => 'G101', 'name' => 'Drs. Hendra Wijaya, M.Pd.', 'role' => 'guru', 'school_unit' => 'amaliah_1'],
            ['identifier' => 'G102', 'name' => 'Rina Marlina, S.Kom.', 'role' => 'guru', 'school_unit' => 'amaliah_1'],
            ['identifier' => 'G201', 'name' => 'Siti Aminah, S.E., M.M.', 'role' => 'guru', 'school_unit' => 'amaliah_2'],
            ['identifier' => 'G202', 'name' => 'Agus Supriyanto, S.Pd.', 'role' => 'guru', 'school_unit' => 'amaliah_2'],
        ];

        foreach ($teachers as $teacher) {
            User::updateOrCreate(
                ['identifier' => $teacher['identifier']],
                [
                    'name' => $teacher['name'],
                    'password' => Hash::make($teacher['identifier']),
                    'role' => $teacher['role'],
                    'school_unit' => $teacher['school_unit'],
                    'class_name' => null,
                    'is_class_rep' => false,
                ]
            );
        }
    }
}
