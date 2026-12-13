<?php

namespace Database\Seeders;

use App\Models\Candidate;
use Illuminate\Database\Seeder;

class CandidateSeeder extends Seeder
{
    /**
     * Seed the 8 official Pasangan Calon OSIS & MPK SMK Amaliah 1 & 2.
     * Kolom kelas dikosongkan terlebih dahulu sesuai instruksi.
     */
    public function run(): void
    {
        $candidates = [
            // === SMK AMALIAH 1 - OSIS ===
            [
                'school_unit' => 'amaliah_1',
                'category' => 'osis',
                'candidate_number' => 1,
                'chairman_name' => 'Mugisi Nurul Hadi',
                'chairman_class' => '',
                'vice_chairman_name' => 'Parsa Rabani',
                'vice_chairman_class' => '',
                'photo_path' => null,
                'vision' => 'Mewujudkan SMK Amaliah sebagai lingkungan pendidikan yang positif, serta menjadikan OSIS sebagai wadah pengembangan potensi, bakat, dan menjadi wadah aspirasi bagi siswa, yang berlandaskan nilai-nilai tauhid.',
                'mission' => implode("\n", [
                    'Menanam nilai nilai ketauhidan',
                    'Mendorong potensi dan bakat siswa',
                    'Meningkatkan kedisiplinan dan rasa tanggung jawab seluruh anggota osis',
                    'Menampung serta menyampaikan aspirasi siswa kepada pihak sekolah',
                    'Membangun kekompakan dan solidaritas antar anggota osis',
                ]),
                'work_programs' => implode("\n", [
                    'Jangka Pendek - AMIBA (Amaliah Minat Bakat): Ajang penampilan dan apresiasi minat serta bakat siswa SMK Amaliah yang melibatkan perwakilan setiap kelas 10 dan 11 untuk menampilkan kemampuan, kreativitas, serta potensi dalam berbagai bidang. Tujuan: menjadi wadah menyalurkan minat dan bakat serta meningkatkan rasa percaya diri dan kreativitas siswa.',
                    'Jangka Panjang - Go Green (Adopsi Tanaman): Program penghijauan sekolah dengan mengajak setiap kelas mengadopsi, menanam, dan merawat tanaman secara rutin sebagai bentuk kepedulian terhadap lingkungan. Tujuan: menciptakan lingkungan sekolah yang hijau, asri, sehat, serta menumbuhkan kepedulian siswa terhadap kelestarian lingkungan.',
                ]),
            ],
            [
                'school_unit' => 'amaliah_1',
                'category' => 'osis',
                'candidate_number' => 2,
                'chairman_name' => 'Anggita Aulia',
                'chairman_class' => '',
                'vice_chairman_name' => 'Nadya Putri Aldila',
                'vice_chairman_class' => '',
                'photo_path' => null,
                'vision' => 'Membangun OSIS sebagai pondasi yang aktif dalam bergerak, kreatif dalam berkarya, aspiratif dalam mendengar, dan profesional dalam bertanggung jawab, untuk menciptakan lingkungan yang nyaman, relevan dengan perkembangan zaman tanpa meninggalkan nilai tauhid.',
                'mission' => implode("\n", [
                    'Bangun pengurusnya sebagai pondasi',
                    'Dekat dengan siswa, membangun komunikasi 2 arah antara OSIS dan siswa melalui ruang aspirasi serta kegiatan yang melibatkan siswa secara aktif',
                    'Program kerja yang tidak monoton',
                    'Tetap punya nilai serta arah tujuan',
                ]),
                'work_programs' => implode("\n", [
                    'Exchange Culture (Pertukaran Budaya)',
                    'AKSARA (Ajang Kreasi Sastra & Rasa)',
                    'AM Go Green',
                ]),
            ],

            // === SMK AMALIAH 1 - MPK ===
            [
                'school_unit' => 'amaliah_1',
                'category' => 'mpk',
                'candidate_number' => 1,
                'chairman_name' => 'Lintang Kencana',
                'chairman_class' => '',
                'vice_chairman_name' => 'Khaizuran Bumi Khatulistiwa',
                'vice_chairman_class' => '',
                'photo_path' => null,
                'vision' => 'Mewujudkan MPK yang aspiratif, transparan, dan kolaboratif sebagai representasi siswa dalam menyalurkan aspirasi, mengawal pelaksanaan program kerja OSIS, serta membangun komunikasi yang sehat antara siswa dan pihak sekolah melalui tindakan nyata yang berlandaskan kedisiplinan, dan tanggung jawab.',
                'mission' => implode("\n", [
                    'Memperkuat mekanisme penyaluran aspirasi siswa yang mudah diakses, terbuka, berkelanjutan, dan berorientasi pada tindak lanjut yang bertanggung jawab.',
                    'Mengoptimalkan fungsi pengawasan MPK terhadap OSIS berdasarkan AD/ART dan ketentuan organisasi yang berlaku, serta meningkatkan transparansi dalam pelaksanaan tugas MPK.',
                    'Membangun komunikasi dan kolaborasi yang efektif antara MPK, OSIS, siswa, dan pihak sekolah melalui forum diskusi, serta pendekatan langsung.',
                    'Mendorong partisipasi siswa dalam penyampaian ide, saran, dan evaluasi, serta membangun budaya organisasi yang aktif, solid, dan saling menghargai dalam menyampaikan pendapat maupun mengambil keputusan.',
                    'Mengoptimalkan pemanfaatan media digital dan komunikasi visual sebagai sarana penyebaran informasi, keterbukaan kinerja organisasi, dan peningkatan akses partisipasi siswa.',
                ]),
                'work_programs' => implode("\n", [
                    'AM Insight: Majalah digital bulanan yang memuat rangkuman kegiatan sekolah, perkembangan program kerja OSIS-MPK, serta informasi dan laporan evaluasi kegiatan organisasi sebagai bentuk transparansi kepada siswa.',
                    'EVENTalk: Wadah pengumpulan aspirasi dan umpan balik siswa sebelum dan setelah kegiatan sekolah sebagai bahan pertimbangan persiapan serta evaluasi perbaikan kegiatan selanjutnya.',
                    'ASPIRASPACE: Forum pertemuan yang menjadi wadah bagi siswa untuk menyampaikan dan membahas aspirasi, permasalahan, serta kebutuhan sekolah bersama perwakilan terkait sekaligus menyampaikan perkembangan tindak lanjutnya.',
                    'AKSI (Analisis Kasus & Solusi Internal): Program pelatihan anggota organisasi melalui analisis kasus, diskusi, dan presentasi untuk mengembangkan kemampuan berpikir kritis, pemecahan masalah, public speaking, serta pengambilan keputusan.',
                ]),
            ],
            [
                'school_unit' => 'amaliah_1',
                'category' => 'mpk',
                'candidate_number' => 2,
                'chairman_name' => 'Anandita Rahayu',
                'chairman_class' => '',
                'vice_chairman_name' => 'Dirham Bashan Pradama',
                'vice_chairman_class' => '',
                'photo_path' => null,
                'vision' => "1. Menjadikan MPK sebagai organisasi yang menjadi jembatan netral antara pihak sekolah, OSIS, dan siswa/i.\n2. Menjadikan MPK sebagai pengawas kinerja OSIS yang komunikatif dan memastikan setiap program berjalan.",
                'mission' => implode("\n", [
                    'Meningkatkan antusiasme siswa/i dalam menyampaikan aspirasi, kritik dan saran sehingga menciptakan lingkungan sekolah yang lebih aktif, nyaman, dan demokratis.',
                    'Membangun kerja sama dan solidaritas antar anggota MPK dan OSIS.',
                    'Menampung serta menyampaikan aspirasi siswa secara terbuka dan transparan.',
                ]),
                'work_programs' => implode("\n", [
                    'AMASPIRATION "Express Your Voice Through Creativity": Mengadakan tantangan kreativitas dalam menyampaikan aspirasi dengan bentuk video pendek, desain poster, serta fotografi berkolaborasi dengan OSIS dalam acara classmet.',
                    'VOICE OF AMALIAH "Every Voice Matters, Every Opinion Counts": Menghadirkan perwakilan kelas untuk menyampaikan aspirasi lalu diolah secara transparan.',
                    'AM FEEDBACK "Your Feedback, Our Improvement": Setiap selesai acara besar atau di akhir semester, MPK menyebarkan kuesioner singkat kepada perwakilan kelas atau seluruh siswa untuk menilai kepuasan terhadap kinerja OSIS sebagai data objektif bahan evaluasi bersama.',
                ]),
            ],

            // === SMK AMALIAH 2 - OSIS ===
            [
                'school_unit' => 'amaliah_2',
                'category' => 'osis',
                'candidate_number' => 1,
                'chairman_name' => 'Mohammad Raima Diky Pratama',
                'chairman_class' => '',
                'vice_chairman_name' => 'Siti Fadilah',
                'vice_chairman_class' => '',
                'photo_path' => null,
                'vision' => 'Menjadikan OSIS SMK Amaliah sebagai organisasi yang TARKIES (Tanggung jawab, Aktif, Religius, Kritis, Inovatif, Edukatif, dan Solutif) sebagai dasar dalam setiap kegiatan OSIS, sehingga tercipta organisasi yang terarah, berintegritas, kolaboratif, dan berdampak nyata bagi kemajuan lingkungan sekolah.',
                'mission' => implode("\n", [
                    'Mewujudkan pengurus yang bertanggung jawab, berintegritas, dan religius agar setiap langkah dan program OSIS berjalan terarah.',
                    'Menghadirkan kegiatan yang aktif, inovatif, dan edukatif untuk mengembangkan potensi serta prestasi siswa SMK Amaliah.',
                    'Melaksanakan setiap program kerja dengan terarah, serta melakukan evaluasi agar kegiatan yang dijalankan memberikan manfaat nyata bagi lingkungan sekolah.',
                    'Menjadikan kreativitas dan pemikiran kritis sebagai budaya dengan mendorong siswa untuk berani mengeksplorasi peluang, serta mewujudkan gagasan menjadi inovasi yang berdampak.',
                ]),
                'work_programs' => implode("\n", [
                    'NUSA FEST',
                    'AM MUSIC',
                    'ONE GOOD THINK',
                    'SPACE OF INSPIRATION',
                ]),
            ],
            [
                'school_unit' => 'amaliah_2',
                'category' => 'osis',
                'candidate_number' => 2,
                'chairman_name' => 'Suci Alfiani',
                'chairman_class' => '',
                'vice_chairman_name' => 'Fiona Nurvianti',
                'vice_chairman_class' => '',
                'photo_path' => null,
                'vision' => 'Mewujudkan OSIS SMK Amaliah yang berintegritas dan bertanggung jawab untuk menciptakan lingkungan sekolah yang harmonis, berprestasi, serta berlandaskan nilai-nilai tauhid.',
                'mission' => implode("\n", [
                    'Menanamkan sikap disiplin, jujur, dan bertanggung jawab dalam setiap tindakan.',
                    'Mempererat rasa kebersamaan dan kekompakan antar warga sekolah.',
                    'Menjadi jembatan komunikasi yang baik antar warga sekolah.',
                    'Mengembangkan potensi siswa serta menanamkan 21 karakter tauhid dalam kehidupan sekolah.',
                ]),
                'work_programs' => implode("\n", [
                    'AM Podcast',
                    'Ranking 1',
                    'Mading Prestasi',
                ]),
            ],

            // === SMK AMALIAH 2 - MPK ===
            [
                'school_unit' => 'amaliah_2',
                'category' => 'mpk',
                'candidate_number' => 1,
                'chairman_name' => 'Ashifa Irawan',
                'chairman_class' => '',
                'vice_chairman_name' => 'Septiani Ramadani',
                'vice_chairman_class' => '',
                'photo_path' => null,
                'vision' => 'Menjadikan MPK sebagai tempat bagi siswa/i untuk menyampaikan pendapat, ide, dan menampung aspirasi, ikut serta membangun semangat siswa/i untuk menciptakan lingkungan sekolah yang kreatif, inovatif, dan seru dengan rasa tanggung jawab dan kerja sama.',
                'mission' => implode("\n", [
                    'Menjadikan MPK sebagai penghubung aktif antara siswa/i maupun warga sekolah untuk menyampaikan aspirasinya secara terstruktur.',
                    'Menindaklanjuti aspirasi secara transparan dan bertanggung jawab dengan pihak sekolah.',
                    'Membangun sistem aspirasi yang mudah diakses dan responsif bagi siswa/i untuk menyampaikan pendapat dan idenya.',
                    'Ikut serta mengajak dan mendorong siswa/i untuk aktif dalam kegiatan sekolah.',
                ]),
                'work_programs' => implode("\n", [
                    'MPK AWORD: Penghargaan kepada siswa/i maupun warga sekolah yang aktif menyampaikan aspirasinya kepada MPK.',
                    'MPK Pandang Dengar: Terjun langsung melihat dan mendengar apa saran yang dibutuhkan oleh siswa/i maupun warga sekolah.',
                    'MPK Listening Month: Mengundang perwakilan kelas untuk menceritakan keadaan kelas maupun aspirasi yang ingin mereka sampaikan kepada anggota MPK.',
                ]),
            ],
            [
                'school_unit' => 'amaliah_2',
                'category' => 'mpk',
                'candidate_number' => 2,
                'chairman_name' => 'Putri Cahya',
                'chairman_class' => '',
                'vice_chairman_name' => 'Siti Fanisa',
                'vice_chairman_class' => '',
                'photo_path' => null,
                'vision' => 'MPK yang dekat dengan siswa/i, dipercaya oleh sekolah, bermanfaat nyata untuk semua, sekaligus membentuk jiwa kepemimpinan yang berintegritas, bertanggung jawab, dan memberi teladan yang baik.',
                'mission' => implode("\n", [
                    'Mengembangkan kemampuan kepemimpinan siswa/i melalui pembinaan yang berkelanjutan, tidak hanya pelatihan sesaat.',
                    'Menjaga hak siswa/i sekaligus menghargai aturan sekolah.',
                    'MPK mengawasi, memberikan masukan, dan membantu mencari solusi ketika ada kendala.',
                    'Membangun komunikasi dan koordinasi yang baik antar organisasi agar tercipta kerja sama yang efektif dan saling mendukung.',
                ]),
                'work_programs' => implode("\n", [
                    'Membuat Kotak Aspirasi',
                    'Sistem Pencatatan Digital GDS',
                    'Leadership Training',
                ]),
            ],
        ];

        foreach ($candidates as $candidate) {
            Candidate::updateOrCreate(
                [
                    'school_unit' => $candidate['school_unit'],
                    'category' => $candidate['category'],
                    'candidate_number' => $candidate['candidate_number'],
                ],
                $candidate
            );
        }
    }
}
