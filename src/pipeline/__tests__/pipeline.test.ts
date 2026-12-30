import { describe, expect, it } from 'vitest';
import sampleData from '../../../filings.json';
import { processJsonString, processParsedJson } from '../index';

describe('Full pipeline integration (anomalies + narrative)', () => {
  it('flags every known data-quality issue in filings.json without modifying values', () => {
    const data = processParsedJson(sampleData, 'lakhs');

    const categories = new Set(data.anomalies.map((a) => a.category));
    expect(categories.has('suspected-unit-error')).toBe(true);
    expect(categories.has('chronology-conflict')).toBe(true);
    expect(categories.has('missing-financial-year')).toBe(true);
    expect(categories.has('missing-annual-return')).toBe(true);
    expect(categories.has('duplicate-record')).toBe(true);
    expect(categories.has('revised-filing')).toBe(true);
    expect(categories.has('date-format')).toBe(true);
    expect(categories.has('late-filing')).toBe(true);
    expect(categories.has('partial-year')).toBe(true);
    // Ordinary financial losses must NOT be classified as data-quality errors
    expect(categories.has('negative-profit')).toBe(false);

    // Revised filing explicitly exposes original and revised references
    const revItem = data.anomalies.find((a) => a.category === 'revised-filing')!;
    expect(revItem.title).toContain('S1166');
    expect(revItem.title).toContain('S1171');
    expect(revItem.revisionDetails?.originalId).toBe('S1166');
    expect(revItem.revisionDetails?.revisedId).toBe('S1171');

    // FY 2023-24 remains strictly reported value (₹8.91 L = 891,000 INR), no silent rewrite
    const fy2324 = data.financials.years.find((y) => y.financialYear === '2023-24')!;
    expect(fy2324.revenueInr).toBe(891_000);
    expect(fy2324.profitInr).toBe(77_000);

    // Story paragraph stays focused on the business journey (no data-quality issue reasoning)
    expect(data.narrative.headline).toContain('Tarangini Packaging Private Limited');
    expect(data.narrative.storyParagraph).toMatch(/began reporting accounts in FY 2016-17/i);
    expect(data.narrative.storyParagraph).toMatch(/₹1,124\.60 L/i);
    expect(data.narrative.storyParagraph).not.toMatch(/unusually low/i);
    expect(data.narrative.storyParagraph).not.toMatch(/earlier than the loan registration/i);
  });

  it('produces zero critical/warning anomalies on a clean, continuous dataset', () => {
    const clean = {
      company: 'Clean Corp',
      filings: [
        { id: 'C1', form: 'Incorporation', filed: '2020-04-01', financial_year: null, directors: ['A'], capital_inr: 100000 },
        { id: 'C2', form: 'Accounts', filed: '2021-09-30', financial_year: '2020-21', unit: 'lakhs', revenue: 100, profit: 10 },
        { id: 'C3', form: 'Annual return', filed: '2021-10-15', financial_year: '2020-21', shareholders: 1 },
        { id: 'C4', form: 'Accounts', filed: '2022-09-30', financial_year: '2021-22', unit: 'lakhs', revenue: 120, profit: 15 },
        { id: 'C5', form: 'Annual return', filed: '2022-10-15', financial_year: '2021-22', shareholders: 1 },
      ],
    };
    const data = processParsedJson(clean, 'lakhs');
    const severe = data.anomalies.filter((a) => a.severity === 'critical' || a.severity === 'warning');
    expect(severe).toHaveLength(0);
  });

  it('handles large datasets (500 records) quickly without throwing', () => {
    const filings = Array.from({ length: 500 }, (_, i) => ({
      id: `B${i + 1}`,
      form: 'Annual return',
      filed: `2024-01-${String((i % 28) + 1).padStart(2, '0')}`,
      financial_year: '2023-24',
      shareholders: 10,
    }));
    const data = processJsonString(JSON.stringify({ company: 'Big Co', filings }), 'lakhs');
    expect(data.normalizedCount).toBe(500);
    expect(data.ingestion.ok).toBe(true);
  });
});
