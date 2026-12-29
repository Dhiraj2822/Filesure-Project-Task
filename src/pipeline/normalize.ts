import { UNIT_MULTIPLIERS } from '../utils/format';
import { KNOWN_FORMS } from './validate';
import type {
  DateFormatDetected,
  KnownFormType,
  MoneyUnit,
  NormalizedFiling,
  RawFiling,
  ValidationIssue,
} from './types';

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1800 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export interface ParsedDateResult {
  isoDate: string | null;
  format: DateFormatDetected;
}

/**
 * Parses YYYY-MM-DD and DD/MM/YYYY dates strictly without locale ambiguity.
 */
export function parseFilingDate(raw: unknown): ParsedDateResult {
  if (raw === null || raw === undefined || typeof raw !== 'string') {
    return { isoDate: null, format: 'missing' };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { isoDate: null, format: 'missing' };
  }

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      return { isoDate: `${year}-${pad2(month)}-${pad2(day)}`, format: 'iso' };
    }
    return { isoDate: null, format: 'invalid' };
  }

  const dmyMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      return { isoDate: `${year}-${pad2(month)}-${pad2(day)}`, format: 'dmy-slash' };
    }
    return { isoDate: null, format: 'invalid' };
  }

  return { isoDate: null, format: 'invalid' };
}

/**
 * Derives the Indian Financial Year (April 1 to March 31) label from an ISO date.
 * Example: 2020-01-20 -> "2019-20", 2016-07-11 -> "2016-17".
 */
export function deriveFinancialYear(isoDate: string | null): string | null {
  if (!isoDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const startYear = month >= 4 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

export function normalizeFinancialYear(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const shortMatch = /^(\d{4})-(\d{2})$/.exec(trimmed);
  if (shortMatch) return `${shortMatch[1]}-${shortMatch[2]}`;
  const fullMatch = /^(\d{4})-(\d{4})$/.exec(trimmed);
  if (fullMatch) {
    const endShort = fullMatch[2]!.slice(2);
    return `${fullMatch[1]}-${endShort}`;
  }
  return trimmed;
}

export function parseMoneyUnit(raw: unknown): MoneyUnit | null {
  if (typeof raw !== 'string') return null;
  const lower = raw.trim().toLowerCase();
  if (lower === 'rupee' || lower === 'rupees' || lower === 'inr' || lower === 'rs') {
    return 'rupees';
  }
  if (lower === 'lakh' || lower === 'lakhs' || lower === 'lac' || lower === 'lacs') {
    return 'lakhs';
  }
  if (lower === 'crore' || lower === 'crores' || lower === 'cr') {
    return 'crores';
  }
  return null;
}

function asFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asCleanString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeFiling(raw: RawFiling, sourceIndex: number): NormalizedFiling {
  const issues: ValidationIssue[] = [];

  const id = asCleanString(raw.id);
  const form = asCleanString(raw.form) ?? 'Unknown';
  const isKnownForm = KNOWN_FORMS.has(form as KnownFormType);

  const rawFiled = typeof raw.filed === 'string' ? raw.filed.trim() : null;
  const parsedDate = parseFilingDate(raw.filed);

  if (parsedDate.format === 'invalid') {
    issues.push({
      code: 'INVALID_DATE',
      severity: 'warning',
      recordIndex: sourceIndex,
      filingId: id ?? undefined,
      field: 'filed',
      message: `Filing ${id ?? `#${sourceIndex + 1}`} has an unrecognized or invalid date "${rawFiled ?? ''}".`,
    });
  } else if (parsedDate.format === 'dmy-slash') {
    issues.push({
      code: 'NON_ISO_DATE',
      severity: 'info',
      recordIndex: sourceIndex,
      filingId: id ?? undefined,
      field: 'filed',
      message: `Filing ${id ?? `#${sourceIndex + 1}`} used DD/MM/YYYY format ("${rawFiled}"), normalized to ISO "${parsedDate.isoDate}".`,
    });
  }

  const rawFinancialYear = asCleanString(raw.financial_year);
  const normalizedReportedFy = normalizeFinancialYear(raw.financial_year);
  const derivedFy = deriveFinancialYear(parsedDate.isoDate);

  const effectiveFinancialYear = normalizedReportedFy ?? derivedFy;
  const financialYearSource: NormalizedFiling['financialYearSource'] = normalizedReportedFy
    ? 'reported'
    : derivedFy
      ? 'derived'
      : 'unknown';

  const note = asCleanString(raw.note);

  // Accounts scaling
  const rawUnit = asCleanString(raw.unit);
  const normalizedUnit = parseMoneyUnit(raw.unit);
  const rawRevenue = asFiniteNumber(raw.revenue);
  const rawProfit = asFiniteNumber(raw.profit);

  let revenueInr: number | null = null;
  let profitInr: number | null = null;

  if (form === 'Accounts') {
    if (!normalizedUnit) {
      if (rawRevenue !== null || rawProfit !== null) {
        issues.push({
          code: 'UNKNOWN_MONEY_UNIT',
          severity: 'critical',
          recordIndex: sourceIndex,
          filingId: id ?? undefined,
          field: 'unit',
          message: `Accounts filing ${id ?? `#${sourceIndex + 1}`} has missing or unrecognized unit "${rawUnit ?? 'null'}". Values could not be converted to INR.`,
        });
      }
    } else {
      const multiplier = UNIT_MULTIPLIERS[normalizedUnit];
      revenueInr = rawRevenue !== null ? Math.round(rawRevenue * multiplier * 100) / 100 : null;
      profitInr = rawProfit !== null ? Math.round(rawProfit * multiplier * 100) / 100 : null;
    }
  }

  const directors = Array.isArray(raw.directors)
    ? raw.directors
        .filter((d): d is string => typeof d === 'string' && d.trim().length > 0)
        .map((d) => d.trim())
    : [];

  return {
    sourceIndex,
    raw,
    id,
    form,
    isKnownForm,
    rawFiled,
    filedDate: parsedDate.isoDate,
    dateFormat: parsedDate.format,
    rawFinancialYear,
    effectiveFinancialYear,
    financialYearSource,
    note,
    rawUnit,
    normalizedUnit,
    rawRevenue,
    rawProfit,
    revenueInr,
    profitInr,
    directors,
    capitalInr: asFiniteNumber(raw.capital_inr),
    shareholders: asFiniteNumber(raw.shareholders),
    shares: asFiniteNumber(raw.shares),
    raisedInr: asFiniteNumber(raw.raised_inr),
    lender: asCleanString(raw.lender),
    amountInr: asFiniteNumber(raw.amount_inr),
    directorName: asCleanString(raw.name),
    issues,
  };
}

export function normalizeFilings(rawFilings: RawFiling[]): NormalizedFiling[] {
  return rawFilings.map((raw, index) => normalizeFiling(raw, index));
}
