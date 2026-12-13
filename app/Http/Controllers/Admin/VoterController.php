<?php

namespace App\Http\Controllers\Admin;

use App\Exports\VotersTemplateExport;
use App\Http\Controllers\Controller;
use App\Imports\VotersImport;
use App\Models\User;
use App\Services\SpreadsheetService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class VoterController extends Controller
{
    public function __construct(
        private readonly SpreadsheetService $spreadsheet
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->input('search', ''));
        $unit = (string) $request->input('school_unit', '');
        $roleFilter = (string) $request->input('role', '');
        $status = (string) $request->input('status', '');

        $query = User::query()->whereIn('role', ['siswa', 'guru']);

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('identifier', 'like', "%{$search}%")
                    ->orWhere('class_name', 'like', "%{$search}%");
            });
        }

        if (in_array($unit, ['amaliah_1', 'amaliah_2'], true)) {
            $query->where('school_unit', $unit);
        }

        if ($roleFilter === 'siswa') {
            $query->where('role', 'siswa');
        } elseif ($roleFilter === 'guru') {
            $query->where('role', 'guru');
        } elseif ($roleFilter === 'class_rep') {
            $query->where('role', 'siswa')->where('is_class_rep', true);
        }

        if ($status === 'voted') {
            $query->where('has_voted_osis', true);
        } elseif ($status === 'not_voted') {
            $query->where('has_voted_osis', false);
        }

        $voters = $query
            ->orderBy('school_unit')
            ->orderBy('role')
            ->orderBy('class_name')
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (User $u) => [
                'id' => $u->id,
                'identifier' => $u->identifier,
                'name' => $u->name,
                'role' => $u->role,
                'role_label' => $u->role_label,
                'school_unit' => $u->school_unit,
                'school_unit_label' => $u->school_unit_label,
                'class_name' => $u->class_name,
                'is_class_rep' => $u->is_class_rep,
                'has_voted_osis' => $u->has_voted_osis,
                'has_voted_mpk' => $u->has_voted_mpk,
                'has_completed' => $u->hasCompletedVoting(),
                'voted_at' => $u->voted_at?->timezone('Asia/Jakarta')->format('d M Y, H:i'),
            ]);

        $baseDpt = User::query()->whereIn('role', ['siswa', 'guru']);
        $summary = [
            'total' => (clone $baseDpt)->count(),
            'voted' => (clone $baseDpt)->where('has_voted_osis', true)->count(),
            'class_reps' => (clone $baseDpt)->where('role', 'siswa')->where('is_class_rep', true)->count(),
            'guru' => (clone $baseDpt)->where('role', 'guru')->count(),
            'amaliah_1' => (clone $baseDpt)->where('school_unit', 'amaliah_1')->count(),
            'amaliah_2' => (clone $baseDpt)->where('school_unit', 'amaliah_2')->count(),
        ];

        return Inertia::render('Admin/Voters/Index', [
            'voters' => $voters,
            'summary' => $summary,
            'filters' => [
                'search' => $search,
                'school_unit' => $unit,
                'role' => $roleFilter,
                'status' => $status,
            ],
            'xlsxSupported' => true,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'identifier' => ['required', 'string', 'max:50', 'unique:users,identifier'],
            'name' => ['required', 'string', 'max:150'],
            'role' => ['required', Rule::in(['siswa', 'guru'])],
            'school_unit' => ['required', Rule::in(['amaliah_1', 'amaliah_2'])],
            'class_name' => ['nullable', 'string', 'max:50', 'required_if:role,siswa'],
            'is_class_rep' => ['boolean'],
        ], [
            'identifier.unique' => 'NISN / Nomor Urut Guru tersebut sudah terdaftar di daftar pemilih.',
            'class_name.required_if' => 'Kelas wajib diisi untuk pemilih siswa.',
        ]);

        $identifier = trim($validated['identifier']);

        User::create([
            'identifier' => $identifier,
            'name' => trim($validated['name']),
            'password' => Hash::make($identifier),
            'role' => $validated['role'],
            'school_unit' => $validated['school_unit'],
            'class_name' => $validated['role'] === 'siswa' ? trim((string) ($validated['class_name'] ?? '')) : null,
            'is_class_rep' => $validated['role'] === 'siswa' && (bool) ($validated['is_class_rep'] ?? false),
        ]);

        return back()->with('success', "Pemilih {$validated['name']} berhasil ditambahkan ke daftar pemilih.");
    }

    public function update(Request $request, User $voter): RedirectResponse
    {
        abort_if($voter->isAdmin(), 403, 'Akun admin tidak dapat diubah melalui menu data pemilih.');

        $validated = $request->validate([
            'identifier' => ['required', 'string', 'max:50', Rule::unique('users', 'identifier')->ignore($voter->id)],
            'name' => ['required', 'string', 'max:150'],
            'role' => ['required', Rule::in(['siswa', 'guru'])],
            'school_unit' => ['required', Rule::in(['amaliah_1', 'amaliah_2'])],
            'class_name' => ['nullable', 'string', 'max:50', 'required_if:role,siswa'],
            'is_class_rep' => ['boolean'],
        ], [
            'identifier.unique' => 'NISN / Nomor Urut Guru tersebut sudah digunakan pemilih lain.',
        ]);

        $newIdentifier = trim($validated['identifier']);
        $payload = [
            'identifier' => $newIdentifier,
            'name' => trim($validated['name']),
            'role' => $validated['role'],
            'school_unit' => $validated['school_unit'],
            'class_name' => $validated['role'] === 'siswa' ? trim((string) ($validated['class_name'] ?? '')) : null,
            'is_class_rep' => $validated['role'] === 'siswa' && (bool) ($validated['is_class_rep'] ?? false),
        ];

        if ($newIdentifier !== $voter->identifier) {
            $payload['password'] = Hash::make($newIdentifier);
        }

        $voter->update($payload);

        return back()->with('success', "Data pemilih {$voter->name} berhasil diperbarui.");
    }

    public function toggleClassRep(User $voter): RedirectResponse
    {
        abort_if($voter->role !== 'siswa', 422, 'Hanya siswa yang dapat ditandai sebagai Perwakilan Kelas.');

        $voter->update([
            'is_class_rep' => ! $voter->is_class_rep,
        ]);

        $status = $voter->is_class_rep ? 'ditandai sebagai Perwakilan Kelas (Pemilih MPK)' : 'dibatalkan sebagai Perwakilan Kelas';

        return back()->with('success', "{$voter->name} berhasil {$status}.");
    }

    public function resetVote(User $voter): RedirectResponse
    {
        abort_if($voter->isAdmin(), 403);

        $voter->forceFill([
            'has_voted_osis' => false,
            'has_voted_mpk' => false,
            'voted_at' => null,
        ])->save();

        return back()->with('success', "Status memilih untuk {$voter->name} ({$voter->identifier}) telah direset. Pemilih dapat login kembali.");
    }

    public function destroy(User $voter): RedirectResponse
    {
        abort_if($voter->isAdmin(), 403, 'Akun admin tidak dapat dihapus.');

        $name = $voter->name;
        $voter->delete();

        return back()->with('success', "Data pemilih {$name} berhasil dihapus dari daftar pemilih.");
    }

    public function import(Request $request): RedirectResponse
    {
        @set_time_limit(300);

        $validated = $request->validate([
            'voter_role' => ['required', Rule::in(['siswa', 'guru'])],
            'school_unit' => ['nullable', Rule::in(['amaliah_1', 'amaliah_2'])],
            'file' => ['required', 'file', 'mimes:csv,txt,xlsx', 'max:10240'],
        ], [
            'file.required' => 'Silakan pilih file Excel (.xlsx) atau CSV (.csv) terlebih dahulu.',
            'file.mimes' => 'Format file harus .xlsx atau .csv.',
        ]);

        $file = $request->file('file');
        $extension = strtolower($file->getClientOriginalExtension());

        try {
            $parsed = $this->spreadsheet->readVoterRows(
                $file->getRealPath(),
                $extension,
                $validated['voter_role'],
                $validated['school_unit'] ?? null
            );
        } catch (\Throwable $e) {
            return back()->with('error', 'Gagal membaca file: '.$e->getMessage());
        }

        $importer = new VotersImport($validated['voter_role']);
        $importer->importRows($parsed['rows']);

        $prefix = $parsed['mode'] === 'attendance'
            ? "Import absensi selesai dari {$parsed['sheets_imported']} sheet kelas"
            : 'Import data pemilih selesai';

        $message = "{$prefix}: {$importer->imported} ditambahkan, {$importer->updated} diperbarui";
        if ($importer->skipped > 0) {
            $message .= ", {$importer->skipped} baris dilewati.";
        } else {
            $message .= '.';
        }

        return back()->with('success', $message);
    }

    public function downloadTemplate(Request $request, string $type): HttpResponse|StreamedResponse
    {
        abort_unless(in_array($type, ['siswa', 'guru'], true), 404);

        $export = new VotersTemplateExport($type);
        $format = strtolower((string) $request->query('format', 'xlsx'));

        if ($format === 'csv') {
            return response()->streamDownload(function () use ($export) {
                $handle = fopen('php://output', 'w');
                fwrite($handle, "\xEF\xBB\xBF");
                fputcsv($handle, $export->headings());
                foreach ($export->rows() as $row) {
                    fputcsv($handle, $row);
                }
                fclose($handle);
            }, "template_dpt_{$type}_amaliah.csv", [
                'Content-Type' => 'text/csv; charset=UTF-8',
            ]);
        }

        $binary = $this->spreadsheet->buildXlsxBinary(
            $export->headings(),
            $export->rows(),
            'Template_'.ucfirst($type)
        );

        return response($binary, 200, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => "attachment; filename=\"template_dpt_{$type}_amaliah.xlsx\"",
            'Content-Length' => strlen($binary),
        ]);
    }
}
