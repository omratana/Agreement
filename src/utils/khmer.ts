import { AgreementData, KHMER_MONTHS } from '../types/agreement';

const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

export function toKhmerDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => KHMER_DIGITS[Number(d)] ?? d);
}

export function fromKhmerDigits(input: string): string {
  return input.replace(/[០-៩]/g, (ch) => {
    const idx = KHMER_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

export function parseNumericFee(value: string): number | null {
  const normalized = fromKhmerDigits(value).replace(/[^\d.]/g, '');
  if (!normalized) return null;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

export function formatFeeDisplay(rawValue: string, unit: 'រៀល' | '$', useKhmerDigits = false): string {
  const trimmed = rawValue.trim();
  if (!trimmed) return '';
  // If user typed custom text including currency or non-numeric words, preserve as-is
  if (/[រៀល$a-zA-Z\u1780-\u17FF]/.test(trimmed.replace(/[០-៩]/g, ''))) {
    return trimmed;
  }
  const num = parseNumericFee(trimmed);
  if (num === null) return trimmed;
  const formatted = num.toLocaleString('en-US');
  const displayNum = useKhmerDigits ? toKhmerDigits(formatted) : formatted;
  return unit === '$' ? `$ ${displayNum}` : `${displayNum} រៀល`;
}

export function computeAdditionalFee(
  hospitalFee: string,
  nssfFee: string,
  equityFee: string,
  coverageType: 'nssf' | 'equity'
): string {
  const hosp = parseNumericFee(hospitalFee);
  if (hosp === null) return '';
  const covRaw = coverageType === 'nssf' ? nssfFee : equityFee;
  const cov = parseNumericFee(covRaw) ?? 0;
  const diff = Math.max(0, hosp - cov);
  return String(diff);
}

export function getCurrentStamp(useKhmer = false): {
  agreementTime: string;
  agreementDay: string;
  agreementMonth: string;
  agreementYear: string;
} {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const monthName = KHMER_MONTHS[now.getMonth()] ?? '';
  const yearTwo = String(now.getFullYear()).slice(-2);

  return {
    agreementTime: useKhmer ? toKhmerDigits(`${hh}:${mm}`) : `${hh}:${mm}`,
    agreementDay: useKhmer ? toKhmerDigits(day) : day,
    agreementMonth: monthName,
    agreementYear: toKhmerDigits(yearTwo),
  };
}

export interface DobAgeResult {
  age: string;
  mode: 'full' | 'month-year' | 'year-only';
  summary: string;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(year, month - 1, day);
  return (
    d.getFullYear() === year &&
    d.getMonth() === month - 1 &&
    d.getDate() === day
  );
}

/**
 * Live-parses full DOB (DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD, DDMMYYYY),
 * Month/Year (MM/YYYY), or Birth Year only (YYYY) in Latin or Khmer numerals,
 * returning the calculated age in years.
 */
export function calculateAgeFromDobInput(
  rawInput: string,
  referenceDate: Date = new Date()
): DobAgeResult | null {
  const normalized = fromKhmerDigits(rawInput).trim();
  if (!normalized) return null;

  const currentYear = referenceDate.getFullYear();
  const currentMonth = referenceDate.getMonth() + 1;
  const currentDay = referenceDate.getDate();

  // 1. Birth year only: exactly 4 digits (e.g. 1990)
  const yearOnlyMatch = normalized.match(/^(19\d{2}|20\d{2})$/);
  if (yearOnlyMatch) {
    const birthYear = Number(yearOnlyMatch[1]);
    if (birthYear >= 1900 && birthYear <= currentYear) {
      return {
        age: String(currentYear - birthYear),
        mode: 'year-only',
        summary: `ឆ្នាំកើត ${birthYear} → ${currentYear - birthYear} ឆ្នាំ`,
      };
    }
    return null;
  }

  // 2. ISO format: YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD
  const isoMatch = normalized.match(/^(\d{4})[/\-. ](\d{1,2})[/\-. ](\d{1,2})$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (year >= 1900 && year <= currentYear && isValidCalendarDate(year, month, day)) {
      let age = currentYear - year;
      if (currentMonth < month || (currentMonth === month && currentDay < day)) {
        age -= 1;
      }
      if (age >= 0) {
        const dd = String(day).padStart(2, '0');
        const mm = String(month).padStart(2, '0');
        return {
          age: String(age),
          mode: 'full',
          summary: `${dd}/${mm}/${year} → ${age} ឆ្នាំ`,
        };
      }
    }
    return null;
  }

  // 3. Day/Month/Year: DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY, DD MM YYYY
  const dmyMatch = normalized.match(/^(\d{1,2})[/\-. ](\d{1,2})[/\-. ](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    if (year >= 1900 && year <= currentYear && isValidCalendarDate(year, month, day)) {
      let age = currentYear - year;
      if (currentMonth < month || (currentMonth === month && currentDay < day)) {
        age -= 1;
      }
      if (age >= 0) {
        const dd = String(day).padStart(2, '0');
        const mm = String(month).padStart(2, '0');
        return {
          age: String(age),
          mode: 'full',
          summary: `${dd}/${mm}/${year} → ${age} ឆ្នាំ`,
        };
      }
    }
    return null;
  }

  // 4. Compact 8 digits: DDMMYYYY (e.g. 15051990) or YYYYMMDD (e.g. 19900515)
  const compactMatch = normalized.match(/^(\d{8})$/);
  if (compactMatch) {
    const digits = compactMatch[1];
    // Try DDMMYYYY first unless starts with 19/20 and MM/DD looks like YYYYMMDD
    const d1 = Number(digits.slice(0, 2));
    const m1 = Number(digits.slice(2, 4));
    const y1 = Number(digits.slice(4, 8));
    if (y1 >= 1900 && y1 <= currentYear && isValidCalendarDate(y1, m1, d1)) {
      let age = currentYear - y1;
      if (currentMonth < m1 || (currentMonth === m1 && currentDay < d1)) {
        age -= 1;
      }
      if (age >= 0) {
        return {
          age: String(age),
          mode: 'full',
          summary: `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${y1} → ${age} ឆ្នាំ`,
        };
      }
    }

    const y2 = Number(digits.slice(0, 4));
    const m2 = Number(digits.slice(4, 6));
    const d2 = Number(digits.slice(6, 8));
    if (y2 >= 1900 && y2 <= currentYear && isValidCalendarDate(y2, m2, d2)) {
      let age = currentYear - y2;
      if (currentMonth < m2 || (currentMonth === m2 && currentDay < d2)) {
        age -= 1;
      }
      if (age >= 0) {
        return {
          age: String(age),
          mode: 'full',
          summary: `${digits.slice(6, 8)}/${digits.slice(4, 6)}/${y2} → ${age} ឆ្នាំ`,
        };
      }
    }
    return null;
  }

  // 5. Month/Year: MM/YYYY or MM-YYYY
  const myMatch = normalized.match(/^(\d{1,2})[/\-. ](\d{4})$/);
  if (myMatch) {
    const month = Number(myMatch[1]);
    const year = Number(myMatch[2]);
    if (month >= 1 && month <= 12 && year >= 1900 && year <= currentYear) {
      let age = currentYear - year;
      if (currentMonth < month) {
        age -= 1;
      }
      if (age >= 0) {
        return {
          age: String(age),
          mode: 'month-year',
          summary: `${String(month).padStart(2, '0')}/${year} → ${age} ឆ្នាំ`,
        };
      }
    }
  }

  return null;
}

export interface SmartAgeResult {
  age: string;
  birthYear?: number;
  convertedFromYear: boolean;
}

/**
 * Single smart Age input:
 * - 1 to 3 digits (e.g. "35", "8"): treated directly as age in years.
 * - Exactly 4 digits representing a birth year (1900..currentYear, e.g. "1990", "១៩៩០"):
 *   automatically calculates age = currentYear - birthYear.
 */
export function resolveSmartAgeInput(
  rawInput: string,
  referenceDate: Date = new Date()
): SmartAgeResult {
  const normalized = fromKhmerDigits(rawInput).trim();
  const currentYear = referenceDate.getFullYear();

  if (/^\d{4}$/.test(normalized)) {
    const birthYear = Number(normalized);
    if (birthYear >= 1900 && birthYear <= currentYear) {
      return {
        age: String(currentYear - birthYear),
        birthYear,
        convertedFromYear: true,
      };
    }
  }

  return {
    age: rawInput,
    convertedFromYear: false,
  };
}

export function createEmptyAgreement(): AgreementData {
  const nowIso = new Date().toISOString();
  const stamp = getCurrentStamp(false);
  return {
    id: crypto.randomUUID(),
    createdAt: nowIso,
    updatedAt: nowIso,
    payerName: '',
    payerGender: '',
    payerDob: '',
    payerAge: '',
    payerIdNumber: '',
    payerPhone: '',
    village: '',
    commune: '',
    district: '',
    province: 'ព្រះសីហនុ',
    relationship: '',
    patientName: '',
    patientGender: '',
    patientDob: '',
    patientAge: '',
    nssfCardNumber: '',
    patientPhone: '',
    department: '',
    coverageType: 'nssf',
    serviceName: '',
    currencyUnit: 'រៀល',
    hospitalFee: '',
    nssfFee: '',
    equityFee: '',
    additionalFee: '',
    autoCalculateBalance: true,
    ...stamp,
    printSignerNameUnderThumbprint: true,
  };
}
