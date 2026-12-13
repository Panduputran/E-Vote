<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\User>
 */
class UserFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $nis = (string) fake()->unique()->numerify('2026####');

        return [
            'identifier' => $nis,
            'name' => fake()->name(),
            'password' => Hash::make($nis),
            'role' => 'siswa',
            'school_unit' => fake()->randomElement(['amaliah_1', 'amaliah_2']),
            'class_name' => fake()->randomElement(['X PPLG 1', 'XI PPLG 1', 'XI TJKT 2', 'XII AKL 1']),
            'is_class_rep' => false,
            'has_voted_osis' => false,
            'has_voted_mpk' => false,
            'voted_at' => null,
            'remember_token' => Str::random(10),
        ];
    }

    public function admin(): static
    {
        return $this->state(fn () => [
            'identifier' => 'admin_'.fake()->unique()->numerify('###'),
            'role' => 'admin',
            'school_unit' => 'all',
            'class_name' => null,
            'is_class_rep' => false,
            'password' => Hash::make('password'),
        ]);
    }

    public function guru(string $unit = 'amaliah_1'): static
    {
        $noUrut = 'G'.fake()->unique()->numerify('###');

        return $this->state(fn () => [
            'identifier' => $noUrut,
            'role' => 'guru',
            'school_unit' => $unit,
            'class_name' => null,
            'is_class_rep' => false,
            'password' => Hash::make($noUrut),
        ]);
    }

    public function classRep(string $unit = 'amaliah_1', string $className = 'XI PPLG 1'): static
    {
        $nis = (string) fake()->unique()->numerify('2026####');

        return $this->state(fn () => [
            'identifier' => $nis,
            'role' => 'siswa',
            'school_unit' => $unit,
            'class_name' => $className,
            'is_class_rep' => true,
            'password' => Hash::make($nis),
        ]);
    }
}
