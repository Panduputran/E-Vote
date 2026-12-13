<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('identifier')->unique(); // NIS (siswa), No. Urut (guru), Username (admin)
            $table->string('name');
            $table->string('password');
            $table->enum('role', ['admin', 'siswa', 'guru'])->default('siswa');
            $table->enum('school_unit', ['amaliah_1', 'amaliah_2', 'all'])->default('amaliah_1');
            $table->string('class_name')->nullable();
            $table->boolean('is_class_rep')->default(false);
            $table->boolean('has_voted_osis')->default(false);
            $table->boolean('has_voted_mpk')->default(false);
            $table->timestamp('voted_at')->nullable();
            $table->rememberToken();
            $table->timestamps();

            $table->index(['school_unit', 'role']);
            $table->index(['school_unit', 'is_class_rep']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('users');
    }
};
