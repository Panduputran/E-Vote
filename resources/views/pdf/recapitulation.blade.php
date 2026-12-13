<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Berita Acara Hasil Pemilu OSIS &amp; MPK SMK Amaliah 1 &amp; 2</title>
    <style>
        @page {
            margin: 18mm 16mm 18mm 16mm;
        }
        body {
            font-family: DejaVu Sans, sans-serif;
            font-size: 10.5px;
            color: #1E293B;
            line-height: 1.45;
        }
        .header {
            border-bottom: 3px solid #17337A;
            padding-bottom: 10px;
            margin-bottom: 16px;
            text-align: center;
        }
        .header-badge {
            display: inline-block;
            background-color: #17337A;
            color: #FFFFFF;
            font-size: 8.5px;
            font-weight: bold;
            letter-spacing: 1px;
            padding: 3px 10px;
            border-radius: 10px;
            margin-bottom: 6px;
        }
        .header h1 {
            margin: 0;
            font-size: 15px;
            color: #17337A;
            text-transform: uppercase;
            letter-spacing: 0.4px;
        }
        .header h2 {
            margin: 3px 0 0 0;
            font-size: 11.5px;
            color: #1E293B;
            font-weight: bold;
        }
        .header p {
            margin: 4px 0 0 0;
            font-size: 9px;
            color: #475569;
        }
        .section-title {
            background-color: #17337A;
            color: #FFFFFF;
            font-size: 10.5px;
            font-weight: bold;
            padding: 5px 10px;
            margin: 14px 0 8px 0;
            border-left: 4px solid #2563EB;
        }
        .meta-box {
            background-color: #F8FAFC;
            border: 1px solid #E2E8F0;
            padding: 8px 12px;
            margin-bottom: 12px;
            font-size: 9.5px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 10px;
        }
        th {
            background-color: #EFF4FF;
            color: #17337A;
            font-weight: bold;
            text-align: left;
            padding: 6px 8px;
            border: 1px solid #CBD5E1;
            font-size: 9.5px;
        }
        td {
            padding: 5.5px 8px;
            border: 1px solid #CBD5E1;
            font-size: 9.5px;
            vertical-align: top;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .badge-winner {
            display: inline-block;
            background-color: #EFF6FF;
            color: #17337A;
            padding: 1px 6px;
            border-radius: 8px;
            font-size: 8px;
            font-weight: bold;
        }
        .badge-voted {
            color: #17337A;
            font-weight: bold;
        }
        .badge-pending {
            color: #C8232C;
            font-weight: bold;
        }
        .block-heading {
            font-size: 10px;
            font-weight: bold;
            color: #17337A;
            margin: 8px 0 4px 0;
        }
        .signature-table {
            margin-top: 24px;
            border: none;
        }
        .signature-table td {
            border: none;
            text-align: center;
            width: 33.33%;
            padding: 4px 8px;
        }
        .signature-space {
            height: 55px;
        }
        .page-break {
            page-break-before: always;
        }
        .footer-note {
            margin-top: 14px;
            font-size: 8.5px;
            color: #64748B;
            text-align: center;
            border-top: 1px dashed #CBD5E1;
            padding-top: 6px;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="header-badge">MPK CONNECT - PANITIA PEMILU RAYA</div>
        <h1>BERITA ACARA REKAPITULASI HASIL E-VOTING</h1>
        <h2>{{ $setting->election_title }}</h2>
        <p>SMK AMALIAH 1 &amp; SMK AMALIAH 2 CIAWI | Dicetak pada: {{ $generatedAt }}</p>
    </div>

    <div class="meta-box">
        Pada hari ini, tanggal <strong>{{ $dateLabel }}</strong>, Panitia Pemilihan Umum Raya OSIS &amp; MPK SMK Amaliah 1 &amp; 2 telah melaksanakan rekapitulasi hasil pemungutan suara elektronik (E-Voting) secara sah, langsung, umum, bebas, rahasia, jujur, dan adil (LUBER JURDIL) dengan rincian hasil sebagai berikut:
    </div>

    <div class="section-title">I. HASIL PEROLEHAN SUARA SAH PER KATEGORI &amp; UNIT SEKOLAH</div>

    @foreach($liveCountBlocks as $block)
        <div class="block-heading">{{ $block['title'] }} (Total Suara Sah: {{ $block['total_votes'] }})</div>
        <table>
            <thead>
                <tr>
                    <th class="text-center" style="width: 9%;">No. Urut</th>
                    <th style="width: 47%;">Pasangan Calon (Ketua &amp; Wakil Ketua)</th>
                    @if($block['category'] === 'osis')
                        <th class="text-center" style="width: 11%;">Siswa</th>
                        <th class="text-center" style="width: 11%;">Guru</th>
                    @endif
                    <th class="text-center" style="width: 11%;">Total Suara</th>
                    <th class="text-center" style="width: 11%;">Persentase</th>
                </tr>
            </thead>
            <tbody>
                @forelse($block['candidates'] as $c)
                    <tr>
                        <td class="text-center font-bold">{{ $c['formatted_number'] }}</td>
                        <td>
                            <strong>{{ $c['chairman_name'] }}</strong>@if(!empty($c['chairman_class'])) ({{ $c['chairman_class'] }})@endif<br>
                            &amp; <strong>{{ $c['vice_chairman_name'] }}</strong>@if(!empty($c['vice_chairman_class'])) ({{ $c['vice_chairman_class'] }})@endif
                            @if($c['is_leading'])
                                <span class="badge-winner">UNGGUL</span>
                            @endif
                        </td>
                        @if($block['category'] === 'osis')
                            <td class="text-center">{{ $c['siswa_votes'] }}</td>
                            <td class="text-center">{{ $c['guru_votes'] }}</td>
                        @endif
                        <td class="text-center font-bold">{{ $c['votes'] }}</td>
                        <td class="text-center font-bold">{{ number_format($c['percentage'], 1) }}%</td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="{{ $block['category'] === 'osis' ? 6 : 4 }}" class="text-center">Belum ada pasangan calon terdaftar.</td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    @endforeach

    <div class="section-title">II. STATISTIK PARTISIPASI PEMILIH</div>
    <table>
        <thead>
            <tr>
                <th>Unit Sekolah</th>
                <th class="text-center">Total Pemilih</th>
                <th class="text-center">Sudah Memilih</th>
                <th class="text-center">Belum Memilih</th>
                <th class="text-center">Kehadiran</th>
                <th class="text-center">Siswa</th>
                <th class="text-center">Guru</th>
                <th class="text-center">MPK (Perwakilan)</th>
            </tr>
        </thead>
        <tbody>
            @foreach(['amaliah_1', 'amaliah_2'] as $unitKey)
                @php($u = $participation[$unitKey])
                <tr>
                    <td class="font-bold">{{ $u['label'] }}</td>
                    <td class="text-center">{{ $u['total'] }}</td>
                    <td class="text-center font-bold">{{ $u['voted'] }}</td>
                    <td class="text-center">{{ $u['not_voted'] }}</td>
                    <td class="text-center font-bold">{{ number_format($u['percentage'], 1) }}%</td>
                    <td class="text-center">{{ $u['siswa']['voted'] }}/{{ $u['siswa']['total'] }}</td>
                    <td class="text-center">{{ $u['guru']['voted'] }}/{{ $u['guru']['total'] }}</td>
                    <td class="text-center">{{ $u['class_reps']['voted'] }}/{{ $u['class_reps']['total'] }}</td>
                </tr>
            @endforeach
            <tr style="background-color: #F8FAFC;">
                <td class="font-bold">TOTAL GABUNGAN</td>
                <td class="text-center font-bold">{{ $participation['overall']['total'] }}</td>
                <td class="text-center font-bold">{{ $participation['overall']['voted'] }}</td>
                <td class="text-center font-bold">{{ $participation['overall']['not_voted'] }}</td>
                <td class="text-center font-bold">{{ number_format($participation['overall']['percentage'], 1) }}%</td>
                <td class="text-center" colspan="2">-</td>
                <td class="text-center font-bold">{{ $participation['overall']['class_reps_voted'] }}/{{ $participation['overall']['class_reps_total'] }}</td>
            </tr>
        </tbody>
    </table>

    <div class="section-title">III. STATUS KEHADIRAN PERWAKILAN KELAS (SURAT SUARA MPK)</div>
    <table>
        <thead>
            <tr>
                <th class="text-center" style="width: 6%;">No</th>
                <th style="width: 18%;">Unit Sekolah</th>
                <th style="width: 16%;">Kelas</th>
                <th style="width: 28%;">Nama Perwakilan Kelas</th>
                <th style="width: 14%;">NISN</th>
                <th class="text-center" style="width: 18%;">Status MPK</th>
            </tr>
        </thead>
        <tbody>
            @forelse($classReps as $idx => $rep)
                <tr>
                    <td class="text-center">{{ $idx + 1 }}</td>
                    <td>{{ $rep['school_unit_label'] }}</td>
                    <td class="font-bold">{{ $rep['class_name'] }}</td>
                    <td>{{ $rep['name'] }}</td>
                    <td>{{ $rep['identifier'] }}</td>
                    <td class="text-center">
                        @if($rep['has_voted_mpk'])
                            <span class="badge-voted">Sudah Memilih</span>
                        @else
                            <span class="badge-pending">Belum Memilih</span>
                        @endif
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="6" class="text-center">Belum ada perwakilan kelas terdaftar.</td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <table class="signature-table">
        <tr>
            <td>
                Mengetahui,<br>
                <strong>Pembina OSIS &amp; MPK</strong>
                <div class="signature-space"></div>
                ____________________________<br>
                NIP/NUPTK. ..............................
            </td>
            <td>
                Disahkan oleh,<br>
                <strong>Kepala Sekolah</strong>
                <div class="signature-space"></div>
                ____________________________<br>
                NIP/NUPTK. ..............................
            </td>
            <td>
                Ciawi, {{ $dateLabel }}<br>
                <strong>Ketua Panitia Pemilu</strong>
                <div class="signature-space"></div>
                ____________________________<br>
                NIS. ..............................
            </td>
        </tr>
    </table>

    <div class="footer-note">
        Dokumen ini dihasilkan secara otomatis oleh Sistem E-Voting OSIS &amp; MPK SMK Amaliah 1 &amp; 2 (MPK Connect). Kerahasiaan pilihan setiap pemilih dijamin oleh sistem anonimisasi suara.
    </div>
</body>
</html>
