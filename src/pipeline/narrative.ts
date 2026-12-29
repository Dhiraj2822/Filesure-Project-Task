import { formatMoney } from '../utils/format';
import type {
  AnomalyItem,
  DisplayUnit,
  FinancialSummary,
  NarrativeResult,
  TimelineResult,
} from './types';

/**
 * Generates deterministic, verifiable plain-English story takeaways from processed data.
 * Never invents explanations or modifies reported figures.
 */
export function buildNarrative(params: {
  companyName: string;
  financials: FinancialSummary;
  timeline: TimelineResult;
  anomalies: AnomalyItem[];
  unit: DisplayUnit;
}): NarrativeResult {
  const { companyName, financials, timeline, anomalies, unit } = params;
  const takeaways: string[] = [];
  const yearNotes: Record<string, string> = {};

  const criticalCount = anomalies.filter((a) => a.severity === 'critical').length;
  const first = financials.firstYear;
  const latest = financials.latestYear;

  let headline = `${companyName} — Filing history summary`;
  if (first && latest && latest.revenueInr !== null) {
    headline = `${companyName} spans FY ${first.financialYear} to FY ${latest.financialYear}, with latest reported revenue of ${formatMoney(latest.revenueInr, unit)}.`;
  } else if (first && !latest) {
    headline = `${companyName} has ${financials.recordedYearsCount} recorded financial year(s).`;
  } else if (financials.recordedYearsCount === 0) {
    headline = `${companyName} has no financial Accounts records in this dataset.`;
  }

  if (first && latest && first.financialYear !== latest.financialYear) {
    const latestProf = formatMoney(latest.profitInr, unit);
    const marginText =
      latest.netMarginPercent !== null ? ` (${latest.netMarginPercent.toFixed(1)}% net margin)` : '';
    takeaways.push(
      `Latest reported Accounts (FY ${latest.financialYear}): ${formatMoney(latest.revenueInr, unit)} revenue and ${latestProf} profit${marginText}.`
    );
  }

  if (financials.lossYears.length > 0) {
    takeaways.push(
      `Reported net losses in FY ${financials.lossYears.join(' and FY ')}; other recorded years were profitable.`
    );
  }

  if (financials.missingYears.length > 0) {
    takeaways.push(
      `FY ${financials.missingYears.join(', FY ')} Accounts are missing and shown as gaps (never treated as zero).`
    );
  }

  if (criticalCount > 0) {
    takeaways.push(
      `${criticalCount} critical data-quality flag${criticalCount === 1 ? '' : 's'} detected — reported figures are preserved verbatim for review.`
    );
  }

  if (timeline.shareholderHistory.length >= 2) {
    const sFirst = timeline.shareholderHistory[0]!;
    const sLast = timeline.shareholderHistory[timeline.shareholderHistory.length - 1]!;
    if (sLast.count !== sFirst.count) {
      takeaways.push(
        `Shareholders grew from ${sFirst.count} (FY ${sFirst.financialYear}) to ${sLast.count} (FY ${sLast.financialYear}); intervening annual returns are incomplete.`
      );
    }
  }

  // Year-by-year concise factual notes
  for (const y of financials.years) {
    if (y.isMissing) {
      yearNotes[y.financialYear] = 'No Accounts filing recorded for this year.';
      continue;
    }

    const parts: string[] = [];
    if (y.isPartialYear) parts.push('Partial first year after incorporation.');
    if (y.profitInr !== null && y.profitInr < 0) parts.push('Reported a net loss.');
    if (y.profitChange.type === 'turnaround') parts.push('Returned to profitability.');
    if (y.profitChange.type === 'swing-to-loss') parts.push('Swung from profit to loss.');
    if (y.revision) parts.push(`Using revised filing (${y.revision.revised.id ?? 'revised'}).`);
    if (y.revenueChange.type === 'non-consecutive') {
      parts.push(`Prior year (${y.revenueChange.previousFinancialYear}) is missing.`);
    }

    const hasUnitFlag = anomalies.some(
      (a) => a.category === 'suspected-unit-error' && a.financialYear === y.financialYear
    );
    if (hasUnitFlag) {
      parts.push('Flagged for extreme magnitude shift (possible unit mislabeling).');
    }

    yearNotes[y.financialYear] =
      parts.length > 0 ? parts.join(' ') : 'Profitable year with normal filing sequence.';
  }

  return { headline, takeaways, yearNotes };
}
