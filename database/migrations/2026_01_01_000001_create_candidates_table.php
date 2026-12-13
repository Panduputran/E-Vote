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
        Schema::create('candidates', function (Blueprint $table) {
            $table->id();
            $table->enum('school_unit', ['amaliah_1', 'amaliah_2']);
            $table->enum('category', ['osis', 'mpk']);
            $table->unsignedInteger('candidate_number');
            $table->string('chairman_name');
            $table->string('chairman_class');
            $table->string('vice_chairman_name');
            $table->string('vice_chairman_class');
            $table->string('photo_path')->nullable();
            $table->text('vision');
            $table->text('mission');
            $table->text('work_programs')->nullable();
            $table->timestamps();

            $table->unique(['school_unit', 'category', 'candidate_number'], 'candidates_unit_cat_num_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('candidates');
    }
};
