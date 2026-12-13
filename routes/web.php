<?php

use App\Http\Controllers\Admin\CandidateController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\RecapitulationController;
use App\Http\Controllers\Admin\VoterController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Voter\VotingController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes — E-Voting OSIS & MPK SMK Amaliah 1 & 2
|--------------------------------------------------------------------------
*/

// Landing & Voter Login + Dedicated Admin Login
Route::middleware('guest')->group(function () {
    Route::get('/', [AuthenticatedSessionController::class, 'create'])->name('home');
    Route::get('/login', [AuthenticatedSessionController::class, 'create'])->name('login');
    Route::get('/admin/login', [AuthenticatedSessionController::class, 'createAdmin'])->name('admin.login');
    Route::post('/login', [AuthenticatedSessionController::class, 'store'])->name('login.store');
});

// Logout (authenticated users)
Route::post('/logout', [AuthenticatedSessionController::class, 'destroy'])
    ->middleware('auth')
    ->name('logout');

// Voter Routes (Siswa & Guru ONLY)
Route::middleware(['auth', 'role:voter'])->group(function () {
    Route::get('/voting-booth', [VotingController::class, 'booth'])->name('voter.booth');
    Route::post('/vote', [VotingController::class, 'store'])->name('voter.vote');
    Route::get('/voting-success', [VotingController::class, 'success'])->name('voter.success');
});

// Admin / Panitia Routes (Admin ONLY — strictly forbidden for voters & public)
Route::middleware(['auth', 'role:admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', fn () => redirect()->route('admin.dashboard'));
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('/reveal', [DashboardController::class, 'reveal'])->name('reveal');
    Route::patch('/settings/toggle-voting', [DashboardController::class, 'toggleVoting'])->name('settings.toggle-voting');
    Route::patch('/settings', [DashboardController::class, 'updateSettings'])->name('settings.update');

    // Manajemen Paslon (8 Paslon OSIS & MPK)
    Route::get('/candidates', [CandidateController::class, 'index'])->name('candidates.index');
    Route::post('/candidates', [CandidateController::class, 'store'])->name('candidates.store');
    Route::post('/candidates/{candidate}', [CandidateController::class, 'update'])->name('candidates.update');
    Route::delete('/candidates/{candidate}', [CandidateController::class, 'destroy'])->name('candidates.destroy');

    // Manajemen DPT Pemilih (Siswa & Guru)
    Route::get('/voters', [VoterController::class, 'index'])->name('voters.index');
    Route::post('/voters', [VoterController::class, 'store'])->name('voters.store');
    Route::put('/voters/{voter}', [VoterController::class, 'update'])->name('voters.update');
    Route::patch('/voters/{voter}/toggle-class-rep', [VoterController::class, 'toggleClassRep'])->name('voters.toggle-class-rep');
    Route::post('/voters/{voter}/reset-vote', [VoterController::class, 'resetVote'])->name('voters.reset-vote');
    Route::delete('/voters/{voter}', [VoterController::class, 'destroy'])->name('voters.destroy');
    Route::post('/voters/import', [VoterController::class, 'import'])->name('voters.import');
    Route::get('/voters/template/{type}', [VoterController::class, 'downloadTemplate'])->name('voters.template');

    // Rekapitulasi & Berita Acara Hasil
    Route::get('/recapitulation', [RecapitulationController::class, 'index'])->name('recapitulation.index');
    Route::get('/recapitulation/export-pdf', [RecapitulationController::class, 'exportPdf'])->name('recapitulation.export-pdf');
    Route::get('/recapitulation/export-excel', [RecapitulationController::class, 'exportExcel'])->name('recapitulation.export-excel');
});
