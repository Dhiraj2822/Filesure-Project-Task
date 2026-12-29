import type {
  FinancialSummary,
  MetricChange,
  NormalizedFiling,
  RevisionComparison,
  YearlyFinancialRecord,
} from './types';

function parseStartYear(fy: string): number | null {
  const match = /^(\d{4})-\d{2}$/.exec(fy);
  return match ? Number(match[1]) : null;
}

function formatFy(startYear: number): string {
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

function computeDaysToFile(startYear: number, filedDate: string | null): number | null {
  if (!filedDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(filedDate);
  if (!match) return null;
  const fyEndMs = Date.UTC(startYear + 1, 2, 31); // March 31 of (startYear + 1)
  const filedMs = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Math.round((filedMs - fyEndMs) / (1000 * 60 * 60 * 24));
}

function computeChange(
  current: number | null,
  previous: YearlyFinancialRecord | null,
  isProfit: boolean
): MetricChange {
  if (current === null) {
    return {
      type: 'missing-year',
      percent: null,
      deltaInr: null,
      label: 'Data unavailable',
      previousFinancialYear: previous?.financialYear ?? null,
    };
  }

  if (!previous) {
    return {
      type: 'first-year',
      percent: null,
      deltaInr: null,
      label: 'First recorded year',
      previousFinancialYear: null,
    };
  }

  const prevVal = isProfit ? previous.profitInr : previous.revenueInr;
  if (previous.isMissing || prevVal === null) {
    return {
      type: 'non-consecutive',
      percent: null,
      deltaInr: null,
      label: `Prior year (${previous.financialYear}) missing`,
      previousFinancialYear: previous.financialYear,
    };
  }

  const deltaInr = current - prevVal;

  if (prevVal === 0) {
    return {
      type: 'from-zero',
      percent: null,
      deltaInr,
      label: current === 0 ? 'Unchanged at ₹0' : 'From ₹0 base',
      previousFinancialYear: previous.financialYear,
    };
  }

  if (prevVal < 0 && current >= 0) {
    return {
      type: 'turnaround',
      percent: null,
      deltaInr,
      label: 'Turnaround to profit',
      previousFinancialYear: previous.financialYear,
    };
  }

  if (prevVal > 0 && current < 0) {
    return {
      type: 'swing-to-loss',
      percent: null,
      deltaInr,
      label: 'Swung to loss',
      previousFinancialYear: previous.financialYear,
    };
  }

  if (prevVal < 0 && current < 0) {
    return {
      type: 'swing-to-loss',
      percent: null,
      deltaInr,
      label: current > prevVal ? 'Loss narrowed' : current < prevVal ? 'Loss widened' : 'Same loss',
      previousFinancialYear: previous.financialYear,
    };
  }

  const percent = ((current - prevVal) / Math.abs(prevVal)) * 100;
  const rounded = Math.round(percent * 10) / 10;
  const sign = rounded > 0 ? '+' : '';
  return {
    type: 'percentage',
    percent: rounded,
    deltaInr,
    label: `${sign}${rounded.toFixed(1)}% YoY`,
    previousFinancialYear: previous.financialYear,
  };
}

/**
 * Builds a continuous financial-year series from canonical Accounts filings.
 * Missing years are inserted explicitly with `isMissing: true` and null figures — never zero.
 * Does NOT apply any hypothetical overrides or alter reported units.
 */
export function buildFinancialSummary(
  canonicalFilings: NormalizedFiling[],
  revisions: RevisionComparison[]
): FinancialSummary {
  const accounts = canonicalFilings.filter(
    (f) => f.form === 'Accounts' && f.effectiveFinancialYear !== null
  );

  if (accounts.length === 0) {
    return {
      years: [],
      recordedYearsCount: 0,
      missingYears: [],
      latestYear: null,
      firstYear: null,
      peakRevenueYear: null,
      lossYears: [],
    };
  }

  const incorporation = canonicalFilings.find((f) => f.form === 'Incorporation');
  const incorporationFy = incorporation?.effectiveFinancialYear ?? null;
  const isMidYearIncorp =
    incorporation?.filedDate !== null &&
    incorporation?.filedDate !== undefined &&
    !incorporation.filedDate.endsWith('-04-01');

  const accountsByStartYear = new Map<number, NormalizedFiling>();
  for (const acc of accounts) {
    const startYear = parseStartYear(acc.effectiveFinancialYear!);
    if (startYear !== null) {
      accountsByStartYear.set(startYear, acc);
    }
  }

  const revisionByFy = new Map<string, RevisionComparison>();
  for (const rev of revisions) {
    revisionByFy.set(rev.financialYear, rev);
  }

  const startYears = Array.from(accountsByStartYear.keys()).sort((a, b) => a - b);
  const minYear = startYears[0]!;
  const maxYear = startYears[startYears.length - 1]!;

  const years: YearlyFinancialRecord[] = [];
  const missingYears: string[] = [];
  const lossYears: string[] = [];

  for (let y = minYear; y <= maxYear; y++) {
    const fy = formatFy(y);
    const filing = accountsByStartYear.get(y) ?? null;
    const prev = years.length > 0 ? years[years.length - 1]! : null;

    if (!filing) {
      missingYears.push(fy);
      years.push({
        financialYear: fy,
        startYear: y,
        isMissing: true,
        filing: null,
        revision: null,
        revenueInr: null,
        profitInr: null,
        netMarginPercent: null,
        revenueChange: {
          type: 'missing-year',
          percent: null,
          deltaInr: null,
          label: 'Accounts missing',
          previousFinancialYear: prev?.financialYear ?? null,
        },
        profitChange: {
          type: 'missing-year',
          percent: null,
          deltaInr: null,
          label: 'Accounts missing',
          previousFinancialYear: prev?.financialYear ?? null,
        },
        isPartialYear: false,
        daysToFile: null,
      });
      continue;
    }

    const rev = filing.revenueInr;
    const prof = filing.profitInr;
    const netMarginPercent =
      rev !== null && prof !== null && rev > 0
        ? Math.round((prof / rev) * 1000) / 10
        : null;

    if (prof !== null && prof < 0) {
      lossYears.push(fy);
    }

    years.push({
      financialYear: fy,
      startYear: y,
      isMissing: false,
      filing,
      revision: revisionByFy.get(fy) ?? null,
      revenueInr: rev,
      profitInr: prof,
      netMarginPercent,
      revenueChange: computeChange(rev, prev, false),
      profitChange: computeChange(prof, prev, true),
      isPartialYear: isMidYearIncorp && incorporationFy === fy,
      daysToFile: computeDaysToFile(y, filing.filedDate),
    });
  }

  const recorded = years.filter((y) => !y.isMissing);
  const peakRevenueYear =
    recorded
      .filter((y) => y.revenueInr !== null)
      .sort((a, b) => (b.revenueInr ?? -Infinity) - (a.revenueInr ?? -Infinity))[0] ?? null;

  return {
    years,
    recordedYearsCount: recorded.length,
    missingYears,
    latestYear: recorded[recorded.length - 1] ?? null,
    firstYear: recorded[0] ?? null,
    peakRevenueYear,
    lossYears,
  };
}
