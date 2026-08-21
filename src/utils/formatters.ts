import { Currency } from '../types';

/**
 * Format numbers with thousand separators
 */
export function formatNumber(num: number | string | undefined | null): string {
  if (num === undefined || num === null || isNaN(Number(num))) return '0';
  const n = Math.round(Number(num));
  return n.toLocaleString('fa-IR');
}

/**
 * Format currency with unit (تومان یا ریال)
 */
export function formatCurrency(
  amount: number | string | undefined | null,
  currency: Currency = 'toman',
  showUnit: boolean = true
): string {
  if (amount === undefined || amount === null || isNaN(Number(amount))) {
    return showUnit ? `۰ ${currency === 'toman' ? 'تومان' : 'ریال'}` : '۰';
  }
  const n = Math.round(Number(amount));
  const formatted = n.toLocaleString('fa-IR');
  const unit = currency === 'toman' ? 'تومان' : 'ریال';
  return showUnit ? `${formatted} ${unit}` : formatted;
}

/**
 * Get current Jalali (Persian Solar) date string: 1403/06/15
 */
export function getCurrentJalaliDate(): string {
  try {
    const today = new Date();
    const formatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(today);
    const year = parts.find((p) => p.type === 'year')?.value || '1403';
    const month = parts.find((p) => p.type === 'month')?.value || '01';
    const day = parts.find((p) => p.type === 'day')?.value || '01';
    return `${year}/${month.padStart(2, '0')}/${day.padStart(2, '0')}`;
  } catch {
    return '1403/06/15';
  }
}

/**
 * Add days to current date and return Jalali date string
 */
export function getJalaliDueDate(daysToAdd: number = 30): string {
  try {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + daysToAdd);
    const formatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(targetDate);
    const year = parts.find((p) => p.type === 'year')?.value || '1403';
    const month = parts.find((p) => p.type === 'month')?.value || '01';
    const day = parts.find((p) => p.type === 'day')?.value || '01';
    return `${year}/${month.padStart(2, '0')}/${day.padStart(2, '0')}`;
  } catch {
    return '1403/07/15';
  }
}

/**
 * Parse Persian digits to English digits
 */
export function toEnglishDigits(str: string): string {
  if (!str) return '';
  const persianNumbers = [/۰/g, /۱/g, /۲/g, /۳/g, /۴/g, /۵/g, /۶/g, /۷/g, /۸/g, /۹/g];
  const arabicNumbers = [/٠/g, /١/g, /٢/g, /٣/g, /٤/g, /٥/g, /٦/g, /٧/g, /٨/g, /٩/g];
  let res = str.toString();
  for (let i = 0; i < 10; i++) {
    res = res.replace(persianNumbers[i], i.toString()).replace(arabicNumbers[i], i.toString());
  }
  return res;
}

/**
 * Convert English digits to Persian digits
 */
export function toPersianDigits(str: string | number): string {
  if (str === undefined || str === null) return '';
  const id = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return str.toString().replace(/[0-9]/g, function (w) {
    return id[+w];
  });
}

/**
 * Compare two Jalali date strings (YYYY/MM/DD)
 * Returns positive if date1 > date2, 0 if equal, negative if date1 < date2
 */
export function compareJalaliDates(date1: string, date2: string): number {
  const clean1 = toEnglishDigits(date1).replace(/[^0-9]/g, '');
  const clean2 = toEnglishDigits(date2).replace(/[^0-9]/g, '');
  return Number(clean1) - Number(clean2);
}

/**
 * Check if a due date is overdue compared to today
 */
export function isDateOverdue(dueDateStr: string): boolean {
  if (!dueDateStr) return false;
  const today = getCurrentJalaliDate();
  return compareJalaliDates(today, dueDateStr) > 0;
}

/**
 * Calculate overdue days estimate
 */
export function calculateDaysOverdue(dueDateStr: string): number {
  if (!dueDateStr) return 0;
  if (!isDateOverdue(dueDateStr)) return 0;
  // approximate comparison
  try {
    const today = getCurrentJalaliDate();
    const [y1, m1, d1] = toEnglishDigits(today).split('/').map(Number);
    const [y2, m2, d2] = toEnglishDigits(dueDateStr).split('/').map(Number);
    const days1 = y1 * 365 + m1 * 30 + d1;
    const days2 = y2 * 365 + m2 * 30 + d2;
    return Math.max(0, days1 - days2);
  } catch {
    return 1;
  }
}
