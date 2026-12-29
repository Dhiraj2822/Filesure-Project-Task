import type { DisplayUnit, MoneyUnit } from '../pipeline/types';

export const UNIT_MULTIPLIERS: Record<MoneyUnit, number> = {
  rupees: 1,
  lakhs: 100_000,
  crores: 10_000_000,
};

export const DISPLAY_UNIT_LABELS: Record<DisplayUnit, string> = {
  lakhs: 'Lakhs (₹ L)',
  crores: 'Crores (₹ Cr)',
  rupees: 'Rupees (₹)',
};

export const DISPLAY_UNIT_SHORT: Record<DisplayUnit, string> = {
  lakhs: 'L',
  crores: 'Cr',
  rupees: '₹',
};

export function toDisplayValue(amountInr: number, unit: DisplayUnit): number {
  return amountInr / UNIT_MULTIPLIERS[unit];
}

/**
 * Formats an INR amount in the chosen display unit (Lakhs, Crores, or Rupees)
 * using Indian number formatting (e.g. ₹1,20,00,000).
 */
export function formatMoney(
  amountInr: number | null | undefined,
  unit: DisplayUnit,
  options?: { signed?: boolean; compact?: boolean }
): string {
  if (amountInr === null || amountInr === undefined || !Number.isFinite(amountInr)) {
    return '—';
  }

  const sign = amountInr < 0 ? '-' : options?.signed && amountInr > 0 ? '+' : '';
  const absInr = Math.abs(amountInr);

  if (unit === 'rupees') {
    const formatted = new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: 0,
    }).format(Math.round(absInr));
    return `${sign}₹${formatted}`;
  }

  const scaled = absInr / UNIT_MULTIPLIERS[unit];
  const fractionDigits = options?.compact
    ? scaled >= 100
      ? 1
      : 2
    : 2;

  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: scaled === 0 ? 0 : fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(scaled);

  return `${sign}₹${formatted} ${DISPLAY_UNIT_SHORT[unit]}`;
}

export interface ProfitOrLossDisplay {
  kind: 'profit' | 'loss' | 'breakeven' | 'missing';
  label: string;
  amount: string;
  combined: string;
}

/**
 * Formats profit/loss in business-friendly terms ("Profit" vs "Loss")
 * while keeping the underlying numeric value signed for calculations.
 */
export function formatProfitOrLoss(
  amountInr: number | null | undefined,
  unit: DisplayUnit,
  options?: { compact?: boolean }
): ProfitOrLossDisplay {
  if (amountInr === null || amountInr === undefined || !Number.isFinite(amountInr)) {
    return { kind: 'missing', label: 'Unavailable', amount: '—', combined: '—' };
  }
  if (amountInr < 0) {
    const amount = formatMoney(Math.abs(amountInr), unit, options);
    return { kind: 'loss', label: 'Loss', amount, combined: `Loss of ${amount}` };
  }
  if (amountInr === 0) {
    const amount = formatMoney(0, unit, options);
    return { kind: 'breakeven', label: 'Break-even', amount, combined: amount };
  }
  const amount = formatMoney(amountInr, unit, options);
  return { kind: 'profit', label: 'Profit', amount, combined: `Profit of ${amount}` };
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-IN').format(value);
}

export function formatDate(isoDate: string | null | undefined): string {
  if (!isoDate) return 'Date unavailable';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
