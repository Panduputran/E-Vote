<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Candidate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CandidateController extends Controller
{
    public function index(): Response
    {
        $candidates = Candidate::query()
            ->withCount('votes')
            ->orderBy('school_unit')
            ->orderByRaw("CASE WHEN category = 'osis' THEN 1 ELSE 2 END")
            ->orderBy('candidate_number')
            ->get();

        return Inertia::render('Admin/Candidates/Index', [
            'candidates' => $candidates,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'school_unit' => ['required', Rule::in(['amaliah_1', 'amaliah_2'])],
            'category' => ['required', Rule::in(['osis', 'mpk'])],
            'candidate_number' => [
                'required',
                'integer',
                'min:1',
                'max:10',
                Rule::unique('candidates')->where(fn ($q) => $q
                    ->where('school_unit', $request->input('school_unit'))
                    ->where('category', $request->input('category'))),
            ],
            'chairman_name' => ['required', 'string', 'max:150'],
            'chairman_class' => ['nullable', 'string', 'max:50'],
            'vice_chairman_name' => ['required', 'string', 'max:150'],
            'vice_chairman_class' => ['nullable', 'string', 'max:50'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:3072'],
            'vision' => ['required', 'string'],
            'mission' => ['required', 'string'],
            'work_programs' => ['nullable', 'string'],
        ], [
            'candidate_number.unique' => 'Nomor urut paslon tersebut sudah digunakan pada unit sekolah & kategori ini.',
        ]);

        $photoPath = null;
        if ($request->hasFile('photo')) {
            $photoPath = $request->file('photo')->store('candidates', 'public');
        }

        Candidate::create([
            'school_unit' => $validated['school_unit'],
            'category' => $validated['category'],
            'candidate_number' => $validated['candidate_number'],
            'chairman_name' => $validated['chairman_name'],
            'chairman_class' => $validated['chairman_class'] ?? '',
            'vice_chairman_name' => $validated['vice_chairman_name'],
            'vice_chairman_class' => $validated['vice_chairman_class'] ?? '',
            'photo_path' => $photoPath,
            'vision' => $validated['vision'],
            'mission' => $validated['mission'],
            'work_programs' => $validated['work_programs'] ?? null,
        ]);

        return back()->with('success', 'Pasangan calon baru berhasil ditambahkan.');
    }

    public function update(Request $request, Candidate $candidate): RedirectResponse
    {
        $validated = $request->validate([
            'school_unit' => ['required', Rule::in(['amaliah_1', 'amaliah_2'])],
            'category' => ['required', Rule::in(['osis', 'mpk'])],
            'candidate_number' => [
                'required',
                'integer',
                'min:1',
                'max:10',
                Rule::unique('candidates')
                    ->ignore($candidate->id)
                    ->where(fn ($q) => $q
                        ->where('school_unit', $request->input('school_unit'))
                        ->where('category', $request->input('category'))),
            ],
            'chairman_name' => ['required', 'string', 'max:150'],
            'chairman_class' => ['nullable', 'string', 'max:50'],
            'vice_chairman_name' => ['required', 'string', 'max:150'],
            'vice_chairman_class' => ['nullable', 'string', 'max:50'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:3072'],
            'remove_photo' => ['nullable', 'boolean'],
            'vision' => ['required', 'string'],
            'mission' => ['required', 'string'],
            'work_programs' => ['nullable', 'string'],
        ], [
            'candidate_number.unique' => 'Nomor urut paslon tersebut sudah digunakan pada unit sekolah & kategori ini.',
        ]);

        $photoPath = $candidate->photo_path;

        if ($request->boolean('remove_photo') && $photoPath) {
            Storage::disk('public')->delete($photoPath);
            $photoPath = null;
        }

        if ($request->hasFile('photo')) {
            if ($photoPath) {
                Storage::disk('public')->delete($photoPath);
            }
            $photoPath = $request->file('photo')->store('candidates', 'public');
        }

        $candidate->update([
            'school_unit' => $validated['school_unit'],
            'category' => $validated['category'],
            'candidate_number' => $validated['candidate_number'],
            'chairman_name' => $validated['chairman_name'],
            'chairman_class' => $validated['chairman_class'] ?? '',
            'vice_chairman_name' => $validated['vice_chairman_name'],
            'vice_chairman_class' => $validated['vice_chairman_class'] ?? '',
            'photo_path' => $photoPath,
            'vision' => $validated['vision'],
            'mission' => $validated['mission'],
            'work_programs' => $validated['work_programs'] ?? null,
        ]);

        return back()->with('success', "Data Paslon 0{$candidate->candidate_number} berhasil diperbarui.");
    }

    public function destroy(Candidate $candidate): RedirectResponse
    {
        if ($candidate->photo_path) {
            Storage::disk('public')->delete($candidate->photo_path);
        }

        $candidate->delete();

        return back()->with('success', 'Pasangan calon berhasil dihapus.');
    }
}
