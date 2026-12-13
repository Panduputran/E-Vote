import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Database,
  FileSpreadsheet,
  FileWarning,
  GitCompareArrows,
  HelpCircle,
  History,
  Keyboard,
  Layers,
  LayoutDashboard,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Table2,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Badge from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';

const APP_VERSION = 'v1.2.0';

const QUICK_NAV = [
  { id: 'workflow', label: 'Alur Kerja' },
  { id: 'modules', label: 'Direktori Modul' },
  { id: 'playbooks', label: 'Panduan Fitur Kunci' },
  { id: 'shortcuts', label: 'Shortcut Keyboard' },
  { id: 'faq', label: 'FAQ' },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Upload & Auto-Mapping Bordero',
    route: '/upload',
    routeLabel: 'Buka Upload Bordereau',
    icon: UploadCloud,
    summary:
      'Unggah berkas Excel (.xlsx, .xls), CSV, atau PDF, pilih Mitra Cedant, Lini Bisnis (Fire/Credit), periode pelaporan, serta mode Overwrite atau Append.',
    points: [
      'Calamine Engine membaca workbook besar secara cepat, melewati kop surat, dan meratakan merged header otomatis.',
      'Visual Mapping Cockpit mencocokkan kolom ke Master IPR secara otomatis; kolom wajib kosong ditandai merah tegas.',
      'Mode Overwrite otomatis membuat snapshot cadangan di ru_bordero_data_versions sebelum menimpa data periode lama.',
      'Proses berjalan asinkron di background (mendukung Pause/Resume/Cancel) dan dipantau lewat Floating Job Widget.',
    ],
  },
  {
    step: '02',
    title: 'Inspeksi Bordereau Records',
    route: '/form/form-fire',
    routeLabel: 'Buka Fire Bordereau',
    icon: Table2,
    summary:
      'Tinjau data transaksi terstandardisasi per cedant dan periode pada grid bergaya spreadsheet berkecepatan tinggi.',
    points: [
      'Gunakan tombol Panah (↑ ↓ ← →) untuk menelusuri sel dan Ctrl+F untuk langsung fokus ke kolom pencarian.',
      'Bar Cell Preview (fx) menampilkan nilai sel utuh beserta tombol salin 1-klik.',
      'Unduh seluruh data terfilter langsung melalui streaming CSV (UTF-8 BOM) yang langsung rapi di Microsoft Excel.',
    ],
  },
  {
    step: '03',
    title: 'Validasi Treaty RU & Audit Formula',
    route: '/validasi-bordero',
    routeLabel: 'Buka Bordereau Validation',
    icon: ShieldCheck,
    summary:
      'Jalankan audit kualitas data (DQ) untuk kuadran Premi dan Klaim lengkap dengan 5 KPI MetricTile dan 6 tab kerja.',
    points: [
      'Tinjau tab All Records, IPR Format, DQ Metrics, Data Correction (non-destruktif), dan Staging Reconciliation.',
      'Kelola kandidat Treaty Code (QS & Surplus) per UW Year beserta kolom penentu (determinant columns) dan ekspor ke .xlsx.',
      'Jalankan pekerjaan validasi SAS Viya secara asinkron dengan proteksi Global Mutex Lock via Floating Validation Widget.',
    ],
  },
  {
    step: '04',
    title: 'Rekonsiliasi Cash Call & Premi Match Diff',
    route: '/validasi-bordero',
    routeLabel: 'Buka Validasi Klaim',
    icon: GitCompareArrows,
    summary:
      'Audit akumulasi Claims Cash Call, periksa perbedaan nomor polis klaim terhadap premi, dan lompat langsung ke sumber datanya.',
    points: [
      'Modal Cash Call menampilkan Claim Amt per baris (OR+QS untuk QS; OR+Surplus untuk SPL), Paid SOA, dan Grand Total di kedua tabel.',
      'Modal Premi Match membandingkan atribut Claim vs Premi berdampingan dengan sorotan beda karakter & pencarian kandidat polis terdekat.',
      'Klik baris transaksi atau chip periode Cash Call untuk langsung membuka Bordereau Records dengan filter cedant, periode (TW↔Q), dan pencarian otomatis terpasang.',
    ],
  },
  {
    step: '05',
    title: 'Monitoring Eksekutif, SOA Missing & LPC',
    route: '/overview/summary-2',
    routeLabel: 'Buka Summary 2',
    icon: LayoutDashboard,
    summary:
      'Pantau kesehatan portofolio tervalidasi, kelengkapan pengiriman Statement of Account (SOA), serta status Loss Participation Clause (LPC).',
    points: [
      'Summary 2 (/overview/summary-2) dan Summary 1 (/overview/summary-1) menyajikan tren premi/klaim, % share cedant, dan breakdown mata uang.',
      'Dashboard SOA Missing (/soa-missing) menampilkan 3 perspektif: Summary, Cedant, dan Detail Treaty dengan ekspor .xlsx/.csv.',
      'Dashboard LPC (/lpc-monitoring) menyediakan daftar treaty lengkap dengan modal drill-down periode missing per treaty.',
    ],
  },
  {
    step: '06',
    title: 'Audit Trail & 1-Click Rollback',
    route: '/history',
    routeLabel: 'Buka Processing History',
    icon: History,
    summary:
      'Telusuri log eksekusi ETL, tinjau konfigurasi mapping historis, dan pulihkan snapshot data periode lama kapan saja.',
    points: [
      'Processing History mencatat operator pengunggah, durasi, jumlah baris, konfigurasi JSON mapping, dan log teknis.',
      'Tab Data Versions menampilkan snapshot pre-overwrite & manual backup beserta pratinjau baris sebelum restore.',
      'Eksekusi 1-Click Rollback mengembalikan tabel transaksi ke versi snapshot terpilih tanpa kehilangan integritas data.',
    ],
  },
];

const MODULE_DIRECTORY = [
  {
    group: 'Overview',
    items: [
      {
        label: 'Monitoring Data (Default Landing)',
        path: '/analytics',
        icon: BarChart3,
        access: 'Semua Pengguna',
        description: 'Throughput operasional ETL multi-interval (Daily, Weekly, Monthly, All Time) dan katalog dataset aktif.',
      },
      {
        label: 'Dashboard — Summary 2',
        path: '/overview/summary-2',
        icon: LayoutDashboard,
        access: 'Semua Pengguna',
        description: 'Ringkasan analitik eksekutif premi & klaim tervalidasi, tren periode, % share cedant, dan breakdown mata uang.',
      },
      {
        label: 'Dashboard — Summary 1',
        path: '/overview/summary-1',
        icon: LayoutDashboard,
        access: 'Semua Pengguna',
        description: 'Rekonsiliasi ringkasan SOA per cedant, treaty, dan mata uang dengan filter lintas dimensi.',
      },
    ],
  },
  {
    group: 'Bordereau',
    items: [
      {
        label: 'Upload Bordereau',
        path: '/upload',
        icon: UploadCloud,
        access: 'Semua Pengguna',
        description: 'Unggah multi-berkas Excel/CSV/PDF, Mapping Cockpit IPR, preset mapping, dan pemrosesan asinkron.',
      },
      {
        label: 'Fire Bordereau & Credit Bordereau',
        path: '/form/form-fire',
        secondaryPath: '/form/form-kredit',
        icon: Table2,
        access: 'Semua Pengguna',
        description: 'Viewer tabel transaksi standar IPR dengan navigasi spreadsheet, deep-link filter, dan streaming CSV.',
      },
      {
        label: 'Bordereau Validation',
        path: '/validasi-bordero',
        icon: ShieldCheck,
        access: 'Semua Pengguna',
        description: 'Audit Premi & Klaim 6-tab, Claims Cash Call, Premi Match Diff, koreksi IPR, Staging Recon, dan SAS Viya.',
      },
      {
        label: 'Submission Matrix',
        path: '/submission-matrix',
        icon: FileSpreadsheet,
        access: 'Semua Pengguna',
        description: 'Matriks kepatuhan pengiriman bordero kuartalan (Q1–Q4) per mitra cedant, tahun, dan LOB.',
      },
      {
        label: 'Processing History',
        path: '/history',
        icon: History,
        access: 'Semua Pengguna',
        description: 'Riwayat eksekusi ETL, detail 3-tab, pratinjau snapshot arsip, dan pemulihan data 1-klik.',
      },
    ],
  },
  {
    group: 'Monitoring',
    items: [
      {
        label: 'Dashboard SOA Missing',
        path: '/soa-missing',
        icon: FileWarning,
        access: 'Semua Pengguna',
        description: 'Monitoring kelengkapan Statement of Account perspektif Summary, Cedant, dan Treaty Detail + ekspor.',
      },
      {
        label: 'Dashboard LPC',
        path: '/lpc-monitoring',
        icon: FileSpreadsheet,
        access: 'Semua Pengguna',
        description: 'Pemantauan Loss Participation Clause beserta drill-down detail periode missing per treaty.',
      },
    ],
  },
  {
    group: 'Standards & Administration',
    items: [
      {
        label: 'IPR Dictionary',
        path: '/form-ipr',
        icon: BookOpen,
        access: 'Semua Pengguna',
        description: 'Kamus atribut 4 kuadran IPR (52 Fire Prem, 43 Fire Claim, 50 Credit Prem, 10 Credit Claim) & komparasi cedant.',
      },
      {
        label: 'User Management',
        path: '/users',
        icon: Users,
        access: 'Admin Only',
        adminOnly: true,
        description: 'Kelola akun operator, peran RBAC (ADMIN / USER), dan aktivasi akses workspace.',
      },
    ],
  },
];

const OPERATIONAL_PLAYBOOKS = [
  {
    id: 'cashcall-playbook',
    title: 'Claims Cash Call, Premi Match Diff & Deep-Link Redirect',
    badge: 'Validasi Klaim',
    icon: GitCompareArrows,
    items: [
      {
        heading: 'Formula Claim Amt & Grand Total',
        body: 'Setiap baris transaksi Cash Call menghitung Claim Amt sesuai jenis treaty: OR + QS untuk Quota Share (QS) dan OR + Surplus untuk Surplus (SPL), lalu dijumlahkan pada subtotal periode dan baris Grand Total di bawah kedua tabel.',
      },
      {
        heading: 'Standar Istilah Paid SOA & Incurred Claim 100%',
        body: 'Kolom Paid Reins telah diseragamkan menjadi Paid SOA. Total Incurred Claim 100% menjumlahkan seluruh baris yang tampil pada modal agar angka grand total selalu cocok dengan daftar transaksi di layar.',
      },
      {
        heading: 'Premi Match Diff & Lompat ke Bordereau Records',
        body: 'Jika polis klaim tidak cocok persis dengan premi, panel Side-by-Side Diff menyoroti beda karakter (spasi/tanda hubung/digit) dan menampilkan kandidat polis terdekat. Klik tombol Buka Premi atau baris Cash Call untuk langsung membuka Bordereau Records terfilter.',
      },
    ],
  },
  {
    id: 'cache-versioning-playbook',
    title: '2-Tier Browser Cache (SWR) & Proteksi Rollback Data',
    badge: 'Performa & Keamanan Data',
    icon: RefreshCw,
    items: [
      {
        heading: 'Navigasi Instan dengan L1 RAM + L2 SessionStorage',
        body: 'IndoreETL menyimpan respons kueri pada cache 2-tingkat dengan mekanisme Stale-While-Revalidate (SWR). Saat berpindah halaman, data tampil instan tanpa spinner berulang dan disinkronkan di latar belakang.',
      },
      {
        heading: 'Kapan Cache Otomatis Disegarkan',
        body: 'Cache otomatis diinvalidasi saat terjadi unggah bordero baru, penerapan koreksi validasi, pemulihan rollback versi, atau klik tombol Refresh pada halaman aktif.',
      },
      {
        heading: 'Zero Data Loss pada Mode Overwrite',
        body: 'Sebelum menimpa data periode eksisting, backend otomatis mengarsipkan data lama ke katalog ru_bordero_data_versions. Anda dapat meninjau baris arsip dan menjalankan 1-Click Rollback dari menu Processing History.',
      },
    ],
  },
  {
    id: 'ipr-dictionary-playbook',
    title: 'Kamus IPR 4 Kuadran & Variasi Template Cedant',
    badge: 'Standardisasi IPR',
    icon: Database,
    items: [
      {
        heading: 'Jumlah Atribut Terverifikasi (termasuk kolom period)',
        body: 'Fire Premium: 52 kolom (36 Mandatory, 16 Optional) · Fire Claims: 43 kolom (33 Mandatory, 10 Optional) · Credit Premium: 50 kolom (3 Mandatory, 47 Optional) · Credit Claims: 10 kolom (status Unverified / legacy target fields).',
      },
      {
        heading: 'Dua Perspektif Inspeksi & Komparasi Kuartal/Sheet',
        body: 'Gunakan tab Source Excel Columns untuk melihat header mentah per cedant, atau Field Definitions untuk melihat field key, tipe data SQL, dan definisi bisnis. Buka modal Comparison untuk membandingkan variasi Tripakarta, ACA, dan Buana (Sheet QS vs SPL).',
      },
      {
        heading: 'Ekspor Referensi Siap Excel',
        body: 'Gunakan tombol Export Matrix (CSV) untuk mengunduh perspektif Excel, Field Definitions, atau Hybrid dengan encoding UTF-8 BOM.',
      },
    ],
  },
];

const KEYBOARD_SHORTCUTS = [
  {
    keys: ['Ctrl', 'K'],
    macKeys: ['⌘', 'K'],
    scope: 'Global (Semua Halaman)',
    action: 'Buka Command Palette untuk lompat cepat ke halaman atau modul mana pun.',
  },
  {
    keys: ['Ctrl', 'J'],
    macKeys: ['⌘', 'J'],
    scope: 'Global (Semua Halaman)',
    action: 'Buka atau tutup panel Notifikasi & Aktivitas (Alerts, Activity, Status).',
  },
  {
    keys: ['Ctrl', 'B'],
    macKeys: ['⌘', 'B'],
    scope: 'Global (Semua Halaman)',
    action: 'Lipat atau perluas sidebar navigasi kiri.',
  },
  {
    keys: ['Ctrl', 'F'],
    macKeys: ['⌘', 'F'],
    scope: 'Bordereau Records (/form/*)',
    action: 'Fokus langsung ke kotak pencarian in-table untuk memfilter baris transaksi.',
  },
  {
    keys: ['↑', '↓', '←', '→'],
    scope: 'Bordereau Records & IPR Dictionary',
    action: 'Navigasi sel layaknya spreadsheet sambil memperbarui bar Cell Preview (fx).',
  },
  {
    keys: ['Esc'],
    scope: 'Modal, Drawer & Spreadsheet Grid',
    action: 'Menutup modal/drawer yang aktif atau menghapus seleksi sel pada grid.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Apa perbedaan Claim Amt dan Paid SOA pada modal Claims Cash Call?',
    a: 'Claim Amt adalah total nilai klaim per baris transaksi yang dihitung berdasarkan struktur treaty (OR + QS untuk Quota Share, atau OR + Surplus untuk Surplus) dan dijumlahkan pada subtotal periode serta Grand Total di bawah tabel. Paid SOA menampilkan nilai pembayaran berdasarkan Statement of Account (sebelumnya berlabel Paid Reins).',
  },
  {
    q: 'Bagaimana cara mengetahui penyebab nomor polis klaim tidak match dengan data premi?',
    a: 'Dari modal Cash Call atau detail klaim, klik tombol Detail Beda & Cek Premi untuk membuka ValidationPremiMatchModal. Sistem menampilkan perbandingan atribut Claim vs Premi berdampingan dengan sorotan karakter yang berbeda serta daftar kandidat polis terdekat (near-policy fallback). Anda juga dapat langsung klik Buka Premi di Bordereau Records.',
  },
  {
    q: 'Mengapa saat berpindah halaman data muncul instan tanpa loading lama? Apakah datanya selalu terbaru?',
    a: 'Ya. IndoreETL v1.2.0 menerapkan 2-Tier Browser Cache (L1 RAM + L2 sessionStorage) dengan pola Stale-While-Revalidate (SWR). Cache otomatis dibersihkan saat Anda mengunggah bordero, menerapkan koreksi validasi, atau melakukan rollback. Klik tombol Refresh di halaman jika ingin memaksa pembaruan langsung dari server.',
  },
  {
    q: 'Mengapa tombol validasi SAS Viya tidak bisa dijalankan bersamaan oleh dua operator?',
    a: 'Engine validasi SAS Viya menerapkan Global Mutex Lock di backend agar tidak terjadi tabrakan proses pada tabel validasi bersama. Pantau progres pekerjaan aktif melalui Floating Validation Widget di pojok kanan bawah hingga selesai.',
  },
  {
    q: 'Apakah data lama langsung hilang permanen saat saya memilih mode Overwrite?',
    a: 'Tidak. Sebelum menimpa data periode yang sama, sistem secara otomatis mencadangkan seluruh baris lama ke katalog ru_bordero_data_versions. Anda dapat meninjau ulang isi cadangan dan memulihkannya dengan 1 klik di menu Processing History → tab Data Versions.',
  },
  {
    q: 'Mengapa kuadran Credit Claims pada IPR Dictionary berlabel Unverified?',
    a: 'Format standar resmi Credit Claim belum tercantum pada dokumen referensi IPR final. Kolom yang tampil pada tab Credit - Claims (10 kolom termasuk period) merupakan target field legacy yang digunakan sementara sampai dokumen referensi resmi ditetapkan.',
  },
  {
    q: 'Mengapa file hasil ekspor CSV langsung terpisah rapi per kolom saat dibuka di Microsoft Excel?',
    a: 'Seluruh fitur ekspor CSV di IndoreETL menyertakan header UTF-8 BOM (\\ufeff) dan pemisah standar sehingga Excel otomatis mengenali encoding karakter dan pembagian kolom tanpa perlu impor manual.',
  },
  {
    q: 'Siapa yang dapat mengakses menu User Management (/users)?',
    a: 'Hanya pengguna dengan peran ADMIN. Operator dengan peran USER/OPERATOR memiliki akses penuh ke modul operasional ETL, Validasi, Monitoring SOA/LPC, Records, dan IPR Dictionary, namun menu administrasi pengguna disembunyikan otomatis oleh RBAC.',
  },
];

function KbdCombo({ keys }) {
  return (
    <span className="inline-flex items-center gap-1">
      {keys.map((key, index) => (
        <span key={`${key}-${index}`} className="inline-flex items-center gap-1">
          {index > 0 && <span className="text-[11px] text-[var(--color-ink-faint)]">+</span>}
          <kbd className="inline-flex items-center justify-center min-w-[24px] px-1.5 py-0.5 rounded-[5px] bg-[var(--color-surface-sunken)] border border-[var(--color-line-strong)] text-[11px] font-mono font-semibold text-[var(--color-ink)]">
            {key}
          </kbd>
        </span>
      ))}
    </span>
  );
}

export default function UserGuide() {
  const { isAdmin } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaqIndices, setOpenFaqIndices] = useState(() => new Set([0]));

  const query = searchQuery.trim().toLowerCase();

  const filteredSteps = useMemo(() => {
    if (!query) return WORKFLOW_STEPS;
    return WORKFLOW_STEPS.filter(
      (s) =>
        s.title.toLowerCase().includes(query) ||
        s.summary.toLowerCase().includes(query) ||
        s.points.some((p) => p.toLowerCase().includes(query))
    );
  }, [query]);

  const filteredModuleGroups = useMemo(() => {
    return MODULE_DIRECTORY.map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (!query) return true;
        return (
          group.group.toLowerCase().includes(query) ||
          item.label.toLowerCase().includes(query) ||
          item.path.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query)
        );
      }),
    })).filter((group) => group.items.length > 0);
  }, [query]);

  const filteredPlaybooks = useMemo(() => {
    if (!query) return OPERATIONAL_PLAYBOOKS;
    return OPERATIONAL_PLAYBOOKS.filter(
      (pb) =>
        pb.title.toLowerCase().includes(query) ||
        pb.badge.toLowerCase().includes(query) ||
        pb.items.some(
          (i) => i.heading.toLowerCase().includes(query) || i.body.toLowerCase().includes(query)
        )
    );
  }, [query]);

  const filteredShortcuts = useMemo(() => {
    if (!query) return KEYBOARD_SHORTCUTS;
    return KEYBOARD_SHORTCUTS.filter(
      (sc) =>
        sc.keys.join(' ').toLowerCase().includes(query) ||
        sc.scope.toLowerCase().includes(query) ||
        sc.action.toLowerCase().includes(query)
    );
  }, [query]);

  const filteredFaqs = useMemo(() => {
    return FAQ_ITEMS.map((item, idx) => ({ ...item, idx })).filter((item) => {
      if (!query) return true;
      return item.q.toLowerCase().includes(query) || item.a.toLowerCase().includes(query);
    });
  }, [query]);

  const totalMatches =
    filteredSteps.length +
    filteredModuleGroups.reduce((acc, g) => acc + g.items.length, 0) +
    filteredPlaybooks.length +
    filteredShortcuts.length +
    filteredFaqs.length;

  const toggleFaq = (idx) => {
    setOpenFaqIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(`guide-${id}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 py-6 space-y-6 font-sans text-[var(--color-ink)] saas-page-enter">
      {/* Header */}
      <PageHeader
        title="User Guide"
        description="Panduan operasional lengkap IndoreETL Treaty RU — dari Upload & Mapping IPR, Validasi & Claims Cash Call, Monitoring SOA/LPC, hingga 1-Click Rollback."
        actions={
          <div className="flex items-center gap-2">
            <Badge tone="brand">
              {APP_VERSION} Enterprise
            </Badge>
            <Link
              to="/form-ipr"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] text-[12.5px] font-semibold text-[var(--color-ink)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--color-brand)]" />
              <span>IPR Dictionary</span>
            </Link>
          </div>
        }
      />

      {/* Search & Quick Jump Bar */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-card)] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-xl">
          <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari panduan, modul, Cash Call, Paid SOA, rollback, shortcut, atau FAQ..."
            className="w-full h-9 pl-9 pr-9 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[length:var(--text-body-sm)] text-[var(--color-ink)] placeholder-[var(--color-ink-muted)] focus:outline-none focus:bg-[var(--color-surface)] focus:border-[var(--color-brand)] focus:ring-2 focus:ring-[var(--color-brand)]/20 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian panduan"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <nav aria-label="Navigasi cepat bagian panduan" className="flex items-center gap-1.5 flex-wrap">
          {QUICK_NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className="px-3 py-1.5 rounded-[var(--radius-control)] text-[12px] font-semibold text-[var(--color-ink-body)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)]/50 transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Empty Search Fallback */}
      {query && totalMatches === 0 && (
        <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-card)] p-10 text-center space-y-2">
          <HelpCircle className="w-8 h-8 text-[var(--color-ink-muted)] mx-auto" />
          <p className="text-[length:var(--text-body)] font-semibold text-[var(--color-ink)]">
            Tidak ada panduan yang cocok dengan &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="text-[length:var(--text-body-sm)] text-[var(--color-ink-muted)]">
            Coba kata kunci lain seperti <code className="font-mono">Cash Call</code>, <code className="font-mono">Rollback</code>, <code className="font-mono">SOA Missing</code>, atau <code className="font-mono">Ctrl+K</code>.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--color-brand)] text-white text-[12px] font-semibold hover:bg-[var(--color-brand-hover)] transition-colors cursor-pointer"
          >
            Reset Pencarian
          </button>
        </div>
      )}

      {/* Section 1: End-to-End Operational Workflow */}
      {filteredSteps.length > 0 && (
        <section id="guide-workflow" className="space-y-3 scroll-mt-6">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="text-[length:var(--text-h2)] font-bold text-[var(--color-ink)] tracking-tight">
                1. Alur Kerja Operasional End-to-End
              </h2>
              <p className="text-[length:var(--text-body-sm)] text-[var(--color-ink-muted)] mt-0.5">
                Urutan standar pengolahan data bordero dari berkas mentah cedant hingga analitik & audit kepatuhan.
              </p>
            </div>
            <span className="text-[12px] font-mono text-[var(--color-ink-muted)]">
              {filteredSteps.length} Tahap Utama
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredSteps.map((step) => {
              const IconComp = step.icon;
              return (
                <div
                  key={step.step}
                  className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-card)] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center justify-center w-9 h-9 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] text-[var(--color-brand)] border border-[var(--color-brand-line)]">
                        <IconComp className="w-4 h-4" />
                      </span>
                      <span className="text-[11px] font-mono font-bold tracking-wider px-2 py-0.5 rounded bg-[var(--color-surface-sunken)] border border-[var(--color-line)] text-[var(--color-ink-muted)]">
                        STEP {step.step}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-[15px] font-bold text-[var(--color-ink)] leading-snug">
                        {step.title}
                      </h3>
                      <p className="text-[12.5px] text-[var(--color-ink-muted)] mt-1 leading-relaxed">
                        {step.summary}
                      </p>
                    </div>

                    <ul className="space-y-1.5 pt-2 border-t border-[var(--color-line)]">
                      {step.points.map((point, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-[12px] text-[var(--color-ink-body)] leading-relaxed"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--color-brand)] shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-2 border-t border-[var(--color-line)] flex items-center justify-between">
                    <code className="text-[11px] font-mono text-[var(--color-ink-faint)]">
                      {step.route}
                    </code>
                    <Link
                      to={step.route}
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--color-brand)] hover:text-[var(--color-brand-hover)] hover:underline"
                    >
                      <span>{step.routeLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Section 2: Complete Module Directory */}
      {filteredModuleGroups.length > 0 && (
        <section id="guide-modules" className="space-y-3 scroll-mt-6">
          <div>
            <h2 className="text-[length:var(--text-h2)] font-bold text-[var(--color-ink)] tracking-tight">
              2. Direktori Modul & Hak Akses
            </h2>
            <p className="text-[length:var(--text-body-sm)] text-[var(--color-ink-muted)] mt-0.5">
              Selaras 1-ke-1 dengan struktur navigasi sidebar IndoreETL {APP_VERSION}.
            </p>
          </div>

          <div className="space-y-4">
            {filteredModuleGroups.map((group) => (
              <div
                key={group.group}
                className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-card)] overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-[var(--color-surface-sunken)] border-b border-[var(--color-line)] flex items-center justify-between">
                  <span className="text-[11.5px] font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
                    {group.group}
                  </span>
                  <span className="text-[11px] font-mono text-[var(--color-ink-faint)]">
                    {group.items.length} modul
                  </span>
                </div>

                <div className="divide-y divide-[var(--color-line)]">
                  {group.items.map((item) => {
                    const IconComp = item.icon;
                    const lockedForUser = Boolean(item.adminOnly && !isAdmin);
                    return (
                      <div
                        key={item.path}
                        className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] text-[var(--color-brand)] flex items-center justify-center shrink-0 mt-0.5">
                            <IconComp className="w-4 h-4" />
                          </span>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[13.5px] font-semibold text-[var(--color-ink)]">
                                {item.label}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${
                                  item.adminOnly
                                    ? 'bg-[var(--color-warning-soft)] text-[var(--color-warning)] border-[var(--color-warning)]/30'
                                    : 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)] border-[var(--color-line)]'
                                }`}
                              >
                                {item.access}
                              </span>
                            </div>
                            <p className="text-[12.5px] text-[var(--color-ink-muted)] leading-relaxed">
                              {item.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 sm:pl-4">
                          {lockedForUser ? (
                            <span className="text-[11.5px] font-medium text-[var(--color-ink-faint)] px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)]">
                              Khusus Admin
                            </span>
                          ) : (
                            <>
                              <Link
                                to={item.path}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] text-[12px] font-semibold text-[var(--color-ink)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] transition-colors"
                              >
                                <span>Buka</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                              {item.secondaryPath && (
                                <Link
                                  to={item.secondaryPath}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] border border-[var(--color-line)] bg-[var(--color-surface)] text-[12px] font-semibold text-[var(--color-ink-muted)] hover:border-[var(--color-brand)] hover:text-[var(--color-brand)] transition-colors"
                                >
                                  <span>Credit</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Section 3: Key Operational Playbooks */}
      {filteredPlaybooks.length > 0 && (
        <section id="guide-playbooks" className="space-y-3 scroll-mt-6">
          <div>
            <h2 className="text-[length:var(--text-h2)] font-bold text-[var(--color-ink)] tracking-tight">
              3. Panduan Fitur Kunci ({APP_VERSION})
            </h2>
            <p className="text-[length:var(--text-body-sm)] text-[var(--color-ink-muted)] mt-0.5">
              Penjelasan mendalam mekanisme inti validasi Cash Call, caching 2-tingkat, versioning rollback, dan kamus IPR.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {filteredPlaybooks.map((pb) => {
              const IconComp = pb.icon;
              return (
                <div
                  key={pb.id}
                  className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-card)] p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-[var(--radius-control)] bg-[var(--color-brand)] text-white flex items-center justify-center shrink-0">
                        <IconComp className="w-4 h-4" />
                      </span>
                      <h3 className="text-[14px] font-bold text-[var(--color-ink)] leading-snug">
                        {pb.title}
                      </h3>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {pb.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] border border-[var(--color-line)] space-y-1"
                      >
                        <p className="text-[12.5px] font-bold text-[var(--color-ink)]">
                          {item.heading}
                        </p>
                        <p className="text-[12px] text-[var(--color-ink-body)] leading-relaxed">
                          {item.body}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Section 4: Keyboard Shortcuts */}
      {filteredShortcuts.length > 0 && (
        <section id="guide-shortcuts" className="space-y-3 scroll-mt-6">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-[var(--color-brand)]" />
            <div>
              <h2 className="text-[length:var(--text-h2)] font-bold text-[var(--color-ink)] tracking-tight">
                4. Shortcut Keyboard Produktivitas
              </h2>
              <p className="text-[length:var(--text-body-sm)] text-[var(--color-ink-muted)]">
                Pintasan keyboard resmi yang aktif di seluruh workspace dan grid data.
              </p>
            </div>
          </div>

          <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-card)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12.5px]">
                <thead>
                  <tr className="bg-[var(--color-brand)] text-white text-[11.5px] font-bold uppercase tracking-wider">
                    <th className="py-2.5 px-4 w-48">Tombol (Win / macOS)</th>
                    <th className="py-2.5 px-4 w-64">Cakupan</th>
                    <th className="py-2.5 px-4">Fungsi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-line)]">
                  {filteredShortcuts.map((sc, idx) => (
                    <tr
                      key={idx}
                      className="hover:bg-[var(--color-surface-sunken)]/60 transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <KbdCombo keys={sc.keys} />
                          {sc.macKeys && (
                            <>
                              <span className="text-[11px] text-[var(--color-ink-faint)]">/</span>
                              <KbdCombo keys={sc.macKeys} />
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium text-[var(--color-ink-muted)]">
                        {sc.scope}
                      </td>
                      <td className="py-3 px-4 text-[var(--color-ink-body)]">
                        {sc.action}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Section 5: Interactive Accordion FAQ */}
      {filteredFaqs.length > 0 && (
        <section id="guide-faq" className="space-y-3 scroll-mt-6">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="text-[length:var(--text-h2)] font-bold text-[var(--color-ink)] tracking-tight">
                5. Pertanyaan Umum (FAQ)
              </h2>
              <p className="text-[length:var(--text-body-sm)] text-[var(--color-ink-muted)] mt-0.5">
                Jawaban cepat untuk kendala dan pertanyaan operasional sehari-hari.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOpenFaqIndices(new Set(FAQ_ITEMS.map((_, i) => i)))}
                className="text-[12px] font-semibold text-[var(--color-brand)] hover:underline cursor-pointer"
              >
                Buka Semua
              </button>
              <span className="text-[var(--color-line-strong)]">|</span>
              <button
                type="button"
                onClick={() => setOpenFaqIndices(new Set())}
                className="text-[12px] font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:underline cursor-pointer"
              >
                Tutup Semua
              </button>
            </div>
          </div>

          <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-card)] divide-y divide-[var(--color-line)] overflow-hidden">
            {filteredFaqs.map((faq) => {
              const isOpen = openFaqIndices.has(faq.idx);
              return (
                <div key={faq.idx}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleFaq(faq.idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-[var(--color-surface-sunken)]/60 transition-colors cursor-pointer"
                  >
                    <span className="text-[13.5px] font-semibold text-[var(--color-ink)] leading-snug">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[var(--color-ink-muted)] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[var(--color-brand)]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-0.5 text-[13px] text-[var(--color-ink-body)] leading-relaxed border-t border-[var(--color-line)]/50 bg-[var(--color-surface-sunken)]/30">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Footer Attribution */}
      <div className="pt-3 border-t border-[var(--color-line)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px] text-[var(--color-ink-muted)]">
        <div className="flex items-center gap-2">
          <Layers className="w-3.5 h-3.5 text-[var(--color-brand)]" />
          <span>IndoreETL Treaty RU Workspace — Release {APP_VERSION}</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/history" className="inline-flex items-center gap-1 hover:text-[var(--color-brand)] transition-colors">
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Data Rollback</span>
          </Link>
          <span>•</span>
          <Link to="/form-ipr" className="inline-flex items-center gap-1 hover:text-[var(--color-brand)] transition-colors">
            <BookOpen className="w-3.5 h-3.5" />
            <span>IPR Dictionary</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
