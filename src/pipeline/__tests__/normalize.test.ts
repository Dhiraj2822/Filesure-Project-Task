import { describe, expect, it } from 'vitest';
import sampleData from '../../../filings.json';
import { formatMoney } from '../../utils/format';
import {
  deriveFinancialYear,
  normalizeFilings,
  parseFilingDate,
  parseMoneyUnit,
} from '../normalize';
import type { RawFiling } from '../types';

describe('parseFilingDate', () => {
  it('parses ISO and DD/MM/YYYY dates accurately', () => {
    expect(parseFilingDate('2019-10-29')).toEqual({ isoDate: '2019-10-29', format: 'iso' });
    expect(parseFilingDate('29/10/2019')).toEqual({ isoDate: '2019-10-29', format: 'dmy-slash' });
  });

  it('rejects impossible calendar dates', () => {
    expect(parseFilingDate('2023-02-30').format).toBe('invalid');
    expect(parseFilingDate('32/01/2020').format).toBe('invalid');
    expect(parseFilingDate('not-a-date').format).toBe('invalid');
  });

  it('handles missing dates', () => {
    expect(parseFilingDate(null)).toEqual({ isoDate: null, format: 'missing' });
    expect(parseFilingDate('')).toEqual({ isoDate: null, format: 'missing' });
  });
});

describe('deriveFinancialYear', () => {
  it('maps April–March Indian financial years properly', () => {
    expect(deriveFinancialYear('2016-07-11')).toBe('2016-17');
    expect(deriveFinancialYear('2017-03-31')).toBe('2016-17');
    expect(deriveFinancialYear('2017-04-01')).toBe('2017-18');
    expect(deriveFinancialYear('2020-01-20')).toBe('2019-20');
  });
});

describe('parseMoneyUnit & INR scaling', () => {
  it('normalizes rupee, lakh, and crore unit variants', () => {
    expect(parseMoneyUnit('rupees')).toBe('rupees');
    expect(parseMoneyUnit('Lakhs')).toBe('lakhs');
    expect(parseMoneyUnit('crores')).toBe('crores');
    expect(parseMoneyUnit('millions')).toBeNull();
  });

  it('converts mixed units in filings.json to canonical INR while preserving raw values', () => {
    const normalized = normalizeFilings(sampleData.filings as RawFiling[]);

    const s1014 = normalized.find((f) => f.id === 'S1014')!;
    expect(s1014.revenueInr).toBe(1_840_000);
    expect(s1014.profitInr).toBe(-310_000);
    expect(s1014.rawUnit).toBe('rupees');

    const s1204 = normalized.find((f) => f.id === 'S1204')!;
    expect(s1204.revenueInr).toBe(63_800_000);
    expect(s1204.profitInr).toBe(5_400_000);
    expect(s1204.rawUnit).toBe('crores');

    const s1239 = normalized.find((f) => f.id === 'S1239')!;
    // Preserves reported unit without silently rewriting to crores
    expect(s1239.normalizedUnit).toBe('lakhs');
    expect(s1239.revenueInr).toBe(891_000);
    expect(s1239.profitInr).toBe(77_000);

    // Checks non-ISO date detection on S1081 #1
    const s1081Dmy = normalized.find((f) => f.id === 'S1081' && f.rawFiled === '29/10/2019')!;
    expect(s1081Dmy.filedDate).toBe('2019-10-29');
    expect(s1081Dmy.dateFormat).toBe('dmy-slash');
  });

  it('flags unknown money units on Accounts filings', () => {
    const normalized = normalizeFilings([
      { id: 'U1', form: 'Accounts', filed: '2024-10-01', financial_year: '2023-24', unit: 'usd', revenue: 100, profit: 10 },
    ]);
    expect(normalized[0]!.revenueInr).toBeNull();
    expect(normalized[0]!.issues.some((i) => i.code === 'UNKNOWN_MONEY_UNIT')).toBe(true);
  });

  it('formats INR accurately across Lakhs, Crores, and Rupees', () => {
    expect(formatMoney(112_460_000, 'lakhs')).toBe('₹1,124.60 L');
    expect(formatMoney(112_460_000, 'crores')).toBe('₹11.25 Cr');
    expect(formatMoney(-310_000, 'rupees')).toBe('-₹3,10,000');
  });
});
