<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('election_settings', 'active_school_unit')) {
            Schema::table('election_settings', function (Blueprint $table) {
                $table->enum('active_school_unit', ['all', 'amaliah_1', 'amaliah_2'])
                    ->default('all')
                    ->after('is_voting_open');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('election_settings', 'active_school_unit')) {
            Schema::table('election_settings', function (Blueprint $table) {
                $table->dropColumn('active_school_unit');
            });
        }
    }
};
