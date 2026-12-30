import { describe, expect, it } from 'vitest';
import sampleData from '../../../filings.json';
import { deduplicateAndResolveRevisions } from '../deduplicate';
import { normalizeFilings } from '../normalize';
import type { RawFiling } from '../types';

describe('deduplicateAndResolveRevisions', () => {
  it('resolves S1081 duplicate and S1166/S1171 revision cleanly on filings.json', () => {
    const normalized = normalizeFilings(sampleData.filings as RawFiling[]);
    const result = deduplicateAndResolveRevisions(normalized);

    expect(result.confirmedDuplicates).toHaveLength(1);
    expect(result.confirmedDuplicates[0]!.filing.id).toBe('S1081');
    // Preferred canonical S1081 uses ISO date format
    const canonicalS1081 = result.canonicalFilings.find((f) => f.id === 'S1081')!;
    expect(canonicalS1081.dateFormat).toBe('iso');

    expect(result.potentialDuplicates).toHaveLength(0);

    expect(result.revisions).toHaveLength(1);
    const rev = result.revisions[0]!;
    expect(rev.financialYear).toBe('2021-22');
    expect(rev.original.id).toBe('S1166');
    expect(rev.revised.id).toBe('S1171');
    expect(rev.revenueDeltaInr).toBe(1_000_000); // +10.0 L
    expect(rev.profitDeltaInr).toBe(-170_000); // -1.7 L

    // Total lineage preserves all 19 original records
    expect(result.lineage).toHaveLength(19);
    // 19 - 1 duplicate - 1 superseded = 17 canonical
    expect(result.canonicalFilings).toHaveLength(17);
  });

  it('flags same ID with conflicting content as potential duplicate instead of dropping', () => {
    const normalized = normalizeFilings([
      { id: 'D1', form: 'Accounts', filed: '2023-10-01', financial_year: '2022-23', unit: 'lakhs', revenue: 100, profit: 10 },
      { id: 'D1', form: 'Accounts', filed: '2023-10-01', financial_year: '2022-23', unit: 'lakhs', revenue: 150, profit: 20 },
    ]);
    const result = deduplicateAndResolveRevisions(normalized);
    expect(result.confirmedDuplicates).toHaveLength(0);
    expect(result.potentialDuplicates).toHaveLength(1);
    // Exact 1:1 count invariant — never double-counted in View Company Filings
    expect(result.lineage).toHaveLength(2);
    expect(new Set(result.lineage.map((l) => l.filing.sourceIndex)).size).toBe(2);
  });

  it('maintains exact 1:1 lineage count across empty, duplicate, and multi-revision datasets', () => {
    const empty = deduplicateAndResolveRevisions(normalizeFilings([]));
    expect(empty.lineage).toHaveLength(0);
    expect(empty.canonicalFilings).toHaveLength(0);

    const mixed = normalizeFilings([
      { id: 'A1', form: 'Incorporation', filed: '2020-04-01', financial_year: null, directors: ['X'], capital_inr: 100000 },
      { id: 'A2', form: 'Accounts', filed: '2021-09-01', financial_year: '2020-21', unit: 'lakhs', revenue: 50, profit: 5 },
      { id: 'A2', form: 'Accounts', filed: '2021-09-01', financial_year: '2020-21', unit: 'lakhs', revenue: 50, profit: 5 },
      { id: 'A3', form: 'Accounts', filed: '2021-11-01', financial_year: '2020-21', unit: 'lakhs', revenue: 55, profit: 6, note: 'Revised' },
      { id: 'A4', form: 'Annual return', filed: '2021-12-01', financial_year: '2020-21', shareholders: 2 },
    ]);
    const res = deduplicateAndResolveRevisions(mixed);
    expect(res.lineage).toHaveLength(mixed.length);
    expect(new Set(res.lineage.map((l) => l.filing.sourceIndex)).size).toBe(mixed.length);
    expect(res.confirmedDuplicates).toHaveLength(1);
    expect(res.revisions).toHaveLength(1);
  });
});
