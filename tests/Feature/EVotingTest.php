<?php

namespace Tests\Feature;

use App\Models\Candidate;
use App\Models\ElectionSetting;
use App\Models\User;
use App\Models\Vote;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class EVotingTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);

        // Synthetic test fixtures so feature tests contain zero real student PII/NISN
        $fixtures = [
            ['identifier' => '0000100001', 'name' => 'Siswa Uji Satu', 'school_unit' => 'amaliah_1', 'class_name' => 'X TJKT 1', 'is_class_rep' => false],
            ['identifier' => '0000100002', 'name' => 'Siswa Uji Dua', 'school_unit' => 'amaliah_1', 'class_name' => 'X TJKT 1', 'is_class_rep' => false],
            ['identifier' => '0000200001', 'name' => 'Siswa Uji Tiga', 'school_unit' => 'amaliah_2', 'class_name' => 'X AK 1', 'is_class_rep' => true],
        ];

        foreach ($fixtures as $fixture) {
            User::updateOrCreate(
                ['identifier' => $fixture['identifier']],
                [
                    'name' => $fixture['name'],
                    'password' => Hash::make($fixture['identifier']),
                    'role' => 'siswa',
                    'school_unit' => $fixture['school_unit'],
                    'class_name' => $fixture['class_name'],
                    'is_class_rep' => $fixture['is_class_rep'],
                ]
            );
        }
    }

    public function test_public_landing_page_renders_login_and_eight_candidates(): void
    {
        $response = $this->get('/');

        $response->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Auth/Login')
                ->has('candidates', 8)
            );
    }

    public function test_admin_dashboard_is_strictly_protected_from_guests_and_voters(): void
    {
        // Guest redirected to login
        $this->get('/admin/dashboard')->assertRedirect('/login');

        // Voter receives 403 Forbidden
        $siswa = User::where('identifier', '0000100001')->firstOrFail();
        $this->actingAs($siswa)
            ->get('/admin/dashboard')
            ->assertStatus(403);
    }

    public function test_regular_siswa_can_login_and_vote_osis_only_with_strict_unit_isolation(): void
    {
        $siswa = User::where('identifier', '0000100001')->firstOrFail(); // Siswa Uji Satu, X TJKT 1, amaliah_1

        // Wrong class must fail
        $this->post('/login', [
            'login_type' => 'siswa',
            'class_name' => 'XI TJKT 1',
            'name' => 'Siswa',
            'password' => '0000100001',
        ])->assertSessionHasErrors('identifier');
        $this->assertGuest();

        // Wrong first name must fail
        $this->post('/login', [
            'login_type' => 'siswa',
            'class_name' => 'X TJKT 1',
            'name' => 'Citra',
            'password' => '0000100001',
        ])->assertSessionHasErrors('identifier');
        $this->assertGuest();

        // Login using Kelas + first name only + NISN (with leading zero) as password succeeds
        $this->post('/login', [
            'login_type' => 'siswa',
            'class_name' => 'X TJKT 1',
            'name' => 'Siswa',
            'password' => '0000100001',
        ])->assertRedirect('/voting-booth');

        // Booth only shows 2 OSIS candidates from amaliah_1 and 0 MPK candidates
        $this->get('/voting-booth')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Voter/Booth')
                ->where('isClassRep', false)
                ->has('osisCandidates', 2)
                ->has('mpkCandidates', 0)
                ->where('osisCandidates.0.school_unit', 'amaliah_1')
                ->where('osisCandidates.1.school_unit', 'amaliah_1')
            );

        // Cross-unit voting attempt (amaliah_1 voter trying to vote amaliah_2 candidate) MUST FAIL
        $amaliah2Osis = Candidate::where('school_unit', 'amaliah_2')->where('category', 'osis')->firstOrFail();
        $this->post('/vote', [
            'osis_candidate_id' => $amaliah2Osis->id,
        ])->assertSessionHasErrors('osis_candidate_id');

        $this->assertDatabaseCount('votes', 0);

        // Regular siswa trying to inject an MPK vote MUST FAIL
        $amaliah1Osis = Candidate::where('school_unit', 'amaliah_1')->where('category', 'osis')->firstOrFail();
        $amaliah1Mpk = Candidate::where('school_unit', 'amaliah_1')->where('category', 'mpk')->firstOrFail();
        $this->post('/vote', [
            'osis_candidate_id' => $amaliah1Osis->id,
            'mpk_candidate_id' => $amaliah1Mpk->id,
        ])->assertSessionHasErrors('mpk_candidate_id');

        $this->assertDatabaseCount('votes', 0);

        // Valid OSIS vote succeeds
        $this->post('/vote', [
            'osis_candidate_id' => $amaliah1Osis->id,
        ])->assertRedirect('/voting-success');

        $this->assertDatabaseCount('votes', 1);
        $this->assertDatabaseHas('votes', [
            'candidate_id' => $amaliah1Osis->id,
            'school_unit' => 'amaliah_1',
            'category' => 'osis',
            'voter_type' => 'siswa',
        ]);

        $siswa->refresh();
        $this->assertTrue($siswa->has_voted_osis);
        $this->assertFalse($siswa->has_voted_mpk);
        $this->assertNotNull($siswa->voted_at);

        // Double-vote attempt MUST FAIL
        $this->post('/vote', [
            'osis_candidate_id' => $amaliah1Osis->id,
        ])->assertSessionHasErrors('vote');
        $this->assertDatabaseCount('votes', 1);

        // Success page renders receipt
        $this->get('/voting-success')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page->component('Voter/Success'));

        // Logout & re-login attempt must be rejected with friendly timestamp message
        $this->post('/logout')->assertRedirect('/login');

        $reloginResponse = $this->post('/login', [
            'login_type' => 'siswa',
            'class_name' => 'X TJKT 1',
            'name' => '',
            'password' => '0000100001',
        ]);
        $reloginResponse->assertSessionHasErrors('identifier');
        $this->assertStringContainsString(
            'Terima kasih, Anda sudah menggunakan hak suara pada pukul',
            session('errors')->first('identifier')
        );
        $this->assertGuest();
    }

    public function test_class_representative_votes_both_osis_and_mpk_in_own_unit(): void
    {
        $classRep = User::where('identifier', '0000200001')->firstOrFail();

        $this->actingAs($classRep)
            ->get('/voting-booth')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Voter/Booth')
                ->where('isClassRep', true)
                ->has('osisCandidates', 2)
                ->has('mpkCandidates', 2)
                ->where('osisCandidates.0.school_unit', 'amaliah_2')
                ->where('mpkCandidates.0.school_unit', 'amaliah_2')
            );

        $osis2 = Candidate::where('school_unit', 'amaliah_2')->where('category', 'osis')->firstOrFail();
        $mpk2 = Candidate::where('school_unit', 'amaliah_2')->where('category', 'mpk')->firstOrFail();
        $mpk1 = Candidate::where('school_unit', 'amaliah_1')->where('category', 'mpk')->firstOrFail();

        // Missing MPK ballot fails validation
        $this->actingAs($classRep)
            ->post('/vote', ['osis_candidate_id' => $osis2->id])
            ->assertSessionHasErrors('mpk_candidate_id');

        // Cross-unit MPK ballot fails validation
        $this->actingAs($classRep)
            ->post('/vote', [
                'osis_candidate_id' => $osis2->id,
                'mpk_candidate_id' => $mpk1->id,
            ])
            ->assertSessionHasErrors('mpk_candidate_id');

        // Valid dual vote succeeds
        $this->actingAs($classRep)
            ->post('/vote', [
                'osis_candidate_id' => $osis2->id,
                'mpk_candidate_id' => $mpk2->id,
            ])
            ->assertRedirect('/voting-success');

        $this->assertDatabaseCount('votes', 2);
        $this->assertDatabaseHas('votes', ['candidate_id' => $osis2->id, 'school_unit' => 'amaliah_2', 'category' => 'osis', 'voter_type' => 'siswa']);
        $this->assertDatabaseHas('votes', ['candidate_id' => $mpk2->id, 'school_unit' => 'amaliah_2', 'category' => 'mpk', 'voter_type' => 'siswa']);

        $classRep->refresh();
        $this->assertTrue($classRep->has_voted_osis);
        $this->assertTrue($classRep->has_voted_mpk);
    }

    public function test_guru_can_login_and_vote_osis_only_with_voter_type_guru(): void
    {
        // Siswa can also login with Kelas + empty name + NISN
        $this->post('/login', [
            'login_type' => 'siswa',
            'class_name' => 'X TJKT 1',
            'name' => '',
            'password' => '0000100002',
        ])->assertRedirect('/voting-booth');
        $this->post('/logout');

        // Guru login using partial first name ("Hendra" for "Drs. Hendra Wijaya, M.Pd.") + No. Urut (case-insensitive)
        $this->post('/login', [
            'login_type' => 'guru',
            'name' => 'hendra',
            'password' => 'g101',
        ])->assertRedirect('/voting-booth');

        $osis1 = Candidate::where('school_unit', 'amaliah_1')->where('category', 'osis')->firstOrFail();

        $this->post('/vote', [
            'osis_candidate_id' => $osis1->id,
        ])->assertRedirect('/voting-success');

        $this->assertDatabaseHas('votes', [
            'candidate_id' => $osis1->id,
            'school_unit' => 'amaliah_1',
            'category' => 'osis',
            'voter_type' => 'guru',
        ]);
    }

    public function test_closed_voting_blocks_voters_but_allows_admin(): void
    {
        $admin = User::where('identifier', 'admin')->firstOrFail();

        // Admin toggles voting booth closed
        $this->actingAs($admin)
            ->patch('/admin/settings/toggle-voting')
            ->assertRedirect();

        $this->assertFalse(ElectionSetting::current()->is_voting_open);

        $this->post('/logout');

        // Voter cannot login while closed
        $this->post('/login', [
            'login_type' => 'siswa',
            'class_name' => 'X TJKT 1',
            'name' => '',
            'password' => '0000100002',
        ])->assertSessionHasErrors('identifier');
        $this->assertGuest();

        // Admin can still login while closed via /admin/login
        $this->get('/admin/login')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page->component('Auth/AdminLogin'));

        $this->post('/login', [
            'login_type' => 'admin',
            'identifier' => 'admin',
            'password' => 'admin123',
        ])->assertRedirect('/admin/dashboard');

        // Reopen voting & lock booth to SMK Amaliah 2 only
        $this->patch('/admin/settings/toggle-voting')->assertRedirect();
        $this->patch('/admin/settings', ['active_school_unit' => 'amaliah_2'])->assertRedirect();
        $this->post('/logout')->assertRedirect('/admin/login');

        // Login page now only shows SMK Amaliah 2 candidates (4) and SMK Amaliah 2 classes
        $this->get('/')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Auth/Login')
                ->where('activeSchoolUnit', 'amaliah_2')
                ->has('candidates', 4)
                ->where('candidates.0.school_unit', 'amaliah_2')
                ->where('classes.0.school_unit', 'amaliah_2')
            );

        // Amaliah 1 voter is blocked when booth is set to Amaliah 2 only
        $this->post('/login', [
            'login_type' => 'siswa',
            'class_name' => 'X TJKT 1',
            'name' => 'Siswa',
            'password' => '0000100002',
        ])->assertSessionHasErrors('identifier');
        $this->assertGuest();

        // Amaliah 2 voter succeeds when booth is set to Amaliah 2
        $this->post('/login', [
            'login_type' => 'siswa',
            'class_name' => 'X AK 1',
            'name' => 'Tiga',
            'password' => '0000200001',
        ])->assertRedirect('/voting-booth');
    }

    public function test_admin_can_manage_dpt_import_csv_reset_vote_and_export_reports(): void
    {
        $admin = User::where('identifier', 'admin')->firstOrFail();

        // Dashboard monitors voter turnout per unit without spoiling candidate vote counts
        $this->actingAs($admin)
            ->get('/admin/dashboard')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Dashboard')
                ->has('participation.overall')
                ->has('participation.amaliah_1')
                ->has('participation.amaliah_2')
                ->missing('liveCountBlocks')
            );

        // Import Siswa CSV (including semicolon delimiter test)
        $csvContent = "nis;nama;kelas;unit_sekolah;ketua_kelas\n20269901;Siswa Uji Import;XI PPLG 3;amaliah_1;ya\n20269902;Siswa Reguler Import;XII AKL 2;amaliah_2;tidak\n";
        $file = UploadedFile::fake()->createWithContent('dpt_siswa.csv', $csvContent);

        $this->actingAs($admin)
            ->post('/admin/voters/import', [
                'voter_role' => 'siswa',
                'file' => $file,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('users', [
            'identifier' => '20269901',
            'school_unit' => 'amaliah_1',
            'is_class_rep' => true,
        ]);
        $this->assertDatabaseHas('users', [
            'identifier' => '20269902',
            'school_unit' => 'amaliah_2',
            'is_class_rep' => false,
        ]);

        // Reset vote works
        $voter = User::where('identifier', '0000100001')->firstOrFail();
        $voter->update(['has_voted_osis' => true, 'voted_at' => now()]);

        $this->actingAs($admin)
            ->post("/admin/voters/{$voter->id}/reset-vote")
            ->assertRedirect();

        $voter->refresh();
        $this->assertFalse($voter->has_voted_osis);
        $this->assertNull($voter->voted_at);

        // Sidang Pleno live reveal page loads in exact order: MPK A1, MPK A2, OSIS A1, OSIS A2
        $this->actingAs($admin)
            ->get('/admin/reveal')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Reveal')
                ->has('stages', 4)
                ->where('stages.0.key', 'amaliah_1_mpk')
                ->where('stages.1.key', 'amaliah_2_mpk')
                ->where('stages.2.key', 'amaliah_1_osis')
                ->where('stages.3.key', 'amaliah_2_osis')
            );

        // Recapitulation page loads
        $this->actingAs($admin)
            ->get('/admin/recapitulation')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page->component('Admin/Recapitulation/Index'));

        // Export PDF Berita Acara succeeds
        $pdfResponse = $this->actingAs($admin)->get('/admin/recapitulation/export-pdf');
        $pdfResponse->assertStatus(200);
        $this->assertStringContainsString('application/pdf', (string) $pdfResponse->headers->get('content-type'));

        // Export Excel/CSV succeeds
        $excelResponse = $this->actingAs($admin)->get('/admin/recapitulation/export-excel');
        $excelResponse->assertStatus(200);

        // Template downloads succeed (.xlsx) and round-trip .xlsx import succeeds
        $siswaTemplate = $this->actingAs($admin)->get('/admin/voters/template/siswa');
        $siswaTemplate->assertStatus(200);
        $this->assertStringContainsString(
            'spreadsheetml.sheet',
            (string) $siswaTemplate->headers->get('content-type')
        );

        $xlsxFile = UploadedFile::fake()->createWithContent('template_siswa.xlsx', $siswaTemplate->getContent());
        $this->actingAs($admin)
            ->post('/admin/voters/import', [
                'voter_role' => 'siswa',
                'file' => $xlsxFile,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('users', [
            'identifier' => '20261010',
            'school_unit' => 'amaliah_1',
            'is_class_rep' => true,
        ]);

        $this->actingAs($admin)->get('/admin/voters/template/guru')->assertStatus(200);
    }

    public function test_official_student_seeder_loads_all_classes_and_nisn_from_both_units(): void
    {
        if (! is_file(database_path('seeders/data/students.php'))) {
            $this->markTestSkipped('Private student data file not present in this checkout.');
        }

        // Excluding the 3 synthetic test fixtures added in setUp()
        $this->assertSame(
            617,
            User::where('role', 'siswa')
                ->where('school_unit', 'amaliah_1')
                ->whereNotIn('identifier', ['0000100001', '0000100002', '0000200001'])
                ->count()
        );
        $this->assertSame(
            569,
            User::where('role', 'siswa')
                ->where('school_unit', 'amaliah_2')
                ->whereNotIn('identifier', ['0000100001', '0000100002', '0000200001'])
                ->count()
        );
        $this->assertSame(
            23,
            User::where('role', 'siswa')->where('school_unit', 'amaliah_1')->distinct('class_name')->count('class_name')
        );
        $this->assertSame(
            24,
            User::where('role', 'siswa')->where('school_unit', 'amaliah_2')->distinct('class_name')->count('class_name')
        );
    }
}
