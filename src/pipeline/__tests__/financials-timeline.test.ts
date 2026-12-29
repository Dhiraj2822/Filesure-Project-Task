import { describe, expect, it } from 'vitest';
import sampleData from '../../../filings.json';
import { deduplicateAndResolveRevisions } from '../deduplicate';
import { buildFinancialSummary } from '../financials';
import { normalizeFilings } from '../normalize';
import { buildTimeline } from '../timeline';
import type { RawFiling } from '../types';

describe('buildFinancialSummary & buildTimeline on filings.json', () => {
  const normalized = normalizeFilings(sampleData.filings as RawFiling[]);
  const dedup = deduplicateAndResolveRevisions(normalized);
  const financials = buildFinancialSummary(dedup.canonicalFilings, dedup.revisions);
  const timeline = buildTimeline(
    dedup.canonicalFilings,
    financials.years.map((y) => y.financialYear)
  );

  it('inserts FY 2020-21 as an explicit missing year (never zero)', () => {
    expect(financials.missingYears).toEqual(['2020-21']);
    expect(financials.years).toHaveLength(9); // 2016-17 through 2024-25
    const gap = financials.years.find((y) => y.financialYear === '2020-21')!;
    expect(gap.isMissing).toBe(true);
    expect(gap.revenueInr).toBeNull();
    expect(gap.profitInr).toBeNull();
  });

  it('never computes misleading YoY % from negative bases or across missing years', () => {
    const fy1718 = financials.years.find((y) => y.financialYear === '2017-18')!;
    expect(fy1718.profitChange.type).toBe('turnaround');
    expect(fy1718.profitChange.percent).toBeNull();

    const fy1920 = financials.years.find((y) => y.financialYear === '2019-20')!;
    expect(fy1920.profitChange.type).toBe('swing-to-loss');
    expect(fy1920.profitChange.percent).toBeNull();

    const fy2122 = financials.years.find((y) => y.financialYear === '2021-22')!;
    expect(fy2122.revenueChange.type).toBe('non-consecutive');
    expect(fy2122.revenueChange.percent).toBeNull();
  });

  it('marks FY 2016-17 as partial year and tracks loss years accurately', () => {
    const fy1617 = financials.years.find((y) => y.financialYear === '2016-17')!;
    expect(fy1617.isPartialYear).toBe(true);
    expect(financials.lossYears).toEqual(['2016-17', '2019-20']);
  });

  it('detects loan repayment before registration conflict and tracks board roster', () => {
    expect(timeline.currentDirectors).toEqual(['Meera Joshi', 'Farah Khan']);
    expect(timeline.loanPairs).toHaveLength(1);
    expect(timeline.loanPairs[0]!.hasChronologyConflict).toBe(true);
    expect(timeline.missingAnnualReturnYears).toEqual([
      '2018-19',
      '2019-20',
      '2020-21',
      '2021-22',
      '2023-24',
      '2024-25',
    ]);
  });

  it('handles datasets with zero financial records cleanly', () => {
    const empty = buildFinancialSummary([], []);
    expect(empty.years).toHaveLength(0);
    expect(empty.latestYear).toBeNull();
  });
});
