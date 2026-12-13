// src/utils/fileUtils.js

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}

export function getExt(name) {
  return name.split('.').pop().toUpperCase();
}

const MONTH_MAP = {
  'JAN': 'JAN', 'JANUARI': 'JAN', 'JANUARY': 'JAN',
  'FEB': 'FEB', 'FEBRUARI': 'FEB', 'FEBRUARY': 'FEB',
  'MAR': 'MAR', 'MARET': 'MAR', 'MARCH': 'MAR',
  'APR': 'APR', 'APRIL': 'APR',
  'MEI': 'MEI', 'MAY': 'MEI',
  'JUN': 'JUN', 'JUNI': 'JUN', 'JUNE': 'JUN',
  'JUL': 'JUL', 'JULI': 'JUL', 'JULY': 'JUL',
  'AGT': 'AGT', 'AGUSTUS': 'AGT', 'AUG': 'AGT', 'AUGUST': 'AGT',
  'SEP': 'SEP', 'SEPT': 'SEP', 'SEPTEMBER': 'SEP',
  'OKT': 'OKT', 'OKTOBER': 'OKT', 'OCT': 'OKT', 'OCTOBER': 'OKT',
  'NOV': 'NOV', 'NOVEMBER': 'NOV',
  'DES': 'DES', 'DESEMBER': 'DES', 'DEC': 'DES', 'DECEMBER': 'DES'
};

export function detectCategory(name) {
  const raw = String(name).toLowerCase();
  if (raw.includes('claim') || raw.includes('klaim') || raw.includes('clm') || raw.includes('subro')) return 'claim';
  return 'premi';
}

export function detectPeriodAndYear(fileName) {
  const raw = String(fileName).toUpperCase();
  const category = detectCategory(fileName);
  let period = 'TW1';

  // 1. Deteksi Triwulan / Kuartal Asli (Pertahankan TW vs Q)
  const twNumMatch = raw.match(/([1-4])\s*(TW|TRIWULAN)/i);
  const twLetterMatch = raw.match(/(TW|TRIWULAN)[\s_.-]*([1-4])/i);

  const qNumMatch = raw.match(/([1-4])\s*(Q|KUARTAL)/i);
  const qLetterMatch = raw.match(/(Q|KUARTAL)[\s_.-]*([1-4])/i);

  if (twNumMatch) {
    period = `TW${twNumMatch[1]}`;
  } else if (twLetterMatch) {
    period = `TW${twLetterMatch[2]}`;
  } else if (qNumMatch) {
    period = `Q${qNumMatch[1]}`;
  } else if (qLetterMatch) {
    period = `Q${qLetterMatch[2]}`;
  } else {
    // 2. Deteksi Bulanan
    for (const [key, val] of Object.entries(MONTH_MAP)) {
      const regex = new RegExp(`(^|[\\s_.-])${key}([\\s_.-]|$)`, 'i');
      if (regex.test(raw)) {
        period = val;
        break;
      }
    }
  }

  // 3. Deteksi Tahun (Mulai 2010)
  let year = '2025';
  const generalYearMatch = raw.match(/\b(20\d{2}|19\d{2})\b/);
  if (generalYearMatch) {
    year = generalYearMatch[1];
  }

  return { category, period, year };
}

export function detectCobFromSheet(sheetName, defaultCob = "FIRE") {
  const s = String(sheetName || "").trim();
  if (!s) return defaultCob;

  // 1. Explicit FIRE / Property
  if (/\b(FIRE|PROPERTY|HARTA|KEBAKARAN|PAR|FLEXAS|IAR)\b/i.test(s)) return "FIRE";

  // 2. Explicit CREDIT / Penjaminan
  if (/\b(KREDIT|CREDIT|IGNA|JAMKRIDA|JAKRE|PENJAMINAN|ASKRINDO|JAMKRINDO|SURETY)\b/i.test(s)) return "CREDIT";

  // 3. Explicit ENGINEERING (CAR, EAR, Machinery, Engineering)
  if (/\b(ENGINEERING|CAR\/EAR|ERECTION|MACHINERY)\b/i.test(s) || /\bENG\b/i.test(s)) return "ENGINEERING";

  // 4. Marine & Aviation
  if (/\bONSHORE\b/i.test(s)) return "ONSHORE";
  if (/\bOFFSHORE\b/i.test(s)) return "OFFSHORE";
  if (/\b(AVIATION|AVN|PENERBANGAN)\b/i.test(s)) return "AVIATION";
  if (/\b(MARINE\s+HULL|HULL)\b/i.test(s)) return "HULL";
  if (/\b(MARINE\s+CARGO|CARGO)\b/i.test(s)) return "CARGO";
  if (/\bSATELLITE\b/i.test(s)) return "SATELLITE";

  // 5. Motor Vehicle (MV) - word boundary prevents matching 'movement', 'remove'
  if (/\b(MOTOR|MV|KENDARAAN|AUTOMOBILE)\b/i.test(s)) return "MV";

  // 6. Money Insurance
  if (/\b(MONEY|CASH\s+IN\s+TRANSIT|CIT|CIS)\b/i.test(s)) return "MONEY_INSURANCE";

  // 7. Bond & Subrogation
  if (/\bBOND\b/i.test(s) && /\b(SUBRO|SUBROGATION|SUBROGASI)\b/i.test(s)) return "BOND_SUBROGATION";
  if (/\bBOND\b/i.test(s)) return "BOND";

  // 8. Liability / TJH
  if (/\b(LIABILITY|TJH)\b/i.test(s)) return "LIABILITY";

  // 9. Event Cancel
  if (/\b(EVENT|EVENT\s+CANCEL)\b/i.test(s)) return "EVENT_CANCEL";

  // 10. Health
  if (/\b(HEALTH|KESEHATAN)\b/i.test(s)) return "HEALTH";

  // 11. Personal Accident (PA)
  // CRITICAL: MUST use standalone word boundary \bPA\b or explicit 'PERSONAL ACCIDENT' / 'KECELAKAAN'
  // Never match substrings of 'PAID', 'PAYMENT', 'PACKAGE', 'PARTIAL', 'PANEL', etc.
  if (/\b(PERSONAL\s+ACCIDENT|KECELAKAAN)\b/i.test(s) || /\bPA\b/i.test(s)) return "PA";

  // 12. Miscellaneous specialized lines
  if (/\b(BILLBOARD|GLASS)\b/i.test(s)) return "BILLBOARD_GLASS";
  if (/\bMPAR\b/i.test(s)) return "MPAR";
  if (/\bHIO\b/i.test(s)) return "HIO_INS";

  // 13. If sheet name is purely generic (e.g. 'Paid Claims', 'OS Claims', 'Sheet1', 'Detail'),
  // return defaultCob without guessing or overriding
  return defaultCob;
}