import { formatMoney, formatProfitOrLoss } from '../utils/format';
import type {
  AnomalyItem,
  DisplayUnit,
  FinancialSummary,
  NarrativeResult,
  TimelineResult,
} from './types';

/**
 * Generates a short, connected, plain-English business story strictly from the loaded dataset.
 * Never invents reasons for business changes or modifies reported figures.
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
  const sentences: string[] = [];

  const first = financials.firstYear;
  const latest = financials.latestYear;

  const unitFlaggedYears = new Set(
    anomalies
      .filter((a) => a.category === 'suspected-unit-error' && a.financialYear)
      .map((a) => a.financialYear!)
  );

  // Opening headline
  let headline = `${companyName}`;
  if (first && latest) {
    headline =
      first.financialYear === latest.financialYear
        ? `${companyName} — FY ${first.financialYear}`
        : `${companyName} — FY ${first.financialYear} to FY ${latest.financialYear}`;
  }

  // Build connected chronological story paragraph
  if (financials.recordedYearsCount === 0) {
    sentences.push(
      `${companyName} has no reported accounts in this file, so revenue and profit trends cannot be summarized yet.`
    );
    if (timeline.events.length > 0) {
      sentences.push(
        `The file does record ${timeline.events.length} company event${timeline.events.length === 1 ? '' : 's'} shown in the timeline below.`
      );
    }
  } else if (first && latest) {
    // 1. Opening sentence: incorporation + first year result
    const incorp = timeline.events.find((e) => e.type === 'incorporation');
    const firstProfit = formatProfitOrLoss(first.profitInr, unit);
    if (firstProfit.kind === 'loss') {
      sentences.push(
        `${companyName} started reporting its accounts in FY ${first.financialYear}${first.isPartialYear && incorp ? ' (a partial first year)' : ''} with a loss of ${firstProfit.amount}.`
      );
    } else if (firstProfit.kind === 'profit') {
      sentences.push(
        `${companyName} started reporting its accounts in FY ${first.financialYear}${first.isPartialYear && incorp ? ' (a partial first year)' : ''} with revenue of ${formatMoney(first.revenueInr, unit)} and a profit of ${firstProfit.amount}.`
      );
    } else {
      sentences.push(
        `${companyName} first reported accounts for FY ${first.financialYear} with revenue of ${formatMoney(first.revenueInr, unit)}.`
      );
    }

    // 2. Subsequent key turns (losses, turnarounds, missing years) — skip first and latest
    const middleEvents: string[] = [];
    for (let i = 1; i < financials.years.length; i++) {
      const y = financials.years[i]!;
      const isLast = y.financialYear === latest.financialYear;

      if (y.isMissing) {
        middleEvents.push(`accounts for FY ${y.financialYear} were not found`);
        continue;
      }

      if (y.profitChange.type === 'turnaround' && !isLast) {
        middleEvents.push(`it returned to profit in FY ${y.financialYear}`);
      } else if (y.profitChange.type === 'swing-to-loss') {
        const lossDisp = formatProfitOrLoss(y.profitInr, unit);
        middleEvents.push(
          `it reported a ${lossDisp.kind === 'loss' ? `loss of ${lossDisp.amount}` : 'loss'} in FY ${y.financialYear}`
        );
      }
    }

    if (middleEvents.length === 1) {
      sentences.push(`Later, ${middleEvents[0]}.`);
    } else if (middleEvents.length === 2) {
      sentences.push(`Over the following years, ${middleEvents[0]}, and ${middleEvents[1]}.`);
    } else if (middleEvents.length >= 3) {
      const last = middleEvents.pop()!;
      sentences.push(`Over the following years, ${middleEvents.join(', ')}, and ${last}.`);
    }

    // 3. Notable business events (share allotment, shareholder change) — factual only
    const allotment = timeline.events.find((e) => e.type === 'share_allotment');
    if (allotment && allotment.amountInr !== null) {
      sentences.push(
        `The company also raised ${formatMoney(allotment.amountInr, unit)} through a share allotment.`
      );
    }

    if (timeline.shareholderHistory.length >= 2) {
      const sFirst = timeline.shareholderHistory[0]!;
      const sLast = timeline.shareholderHistory[timeline.shareholderHistory.length - 1]!;
      if (sLast.count !== sFirst.count) {
        sentences.push(
          `Recorded shareholders moved from ${sFirst.count} in FY ${sFirst.financialYear} to ${sLast.count} in FY ${sLast.financialYear}.`
        );
      }
    }

    // 4. Flagged unusual figures & loan date conflicts
    if (unitFlaggedYears.size > 0) {
      const flaggedList = Array.from(unitFlaggedYears).join(', FY ');
      const hasHigh = anomalies.some(
        (a) => a.category === 'suspected-unit-error' && /unusually high/i.test(a.title)
      );
      const hasLow = anomalies.some(
        (a) => a.category === 'suspected-unit-error' && /unusually low/i.test(a.title)
      );
      const descriptor = hasHigh && !hasLow ? 'unusually high' : hasLow && !hasHigh ? 'unusually low' : 'unusual';
      sentences.push(
        `Please note that the FY ${flaggedList} revenue figure looks ${descriptor} compared with surrounding years and should be checked before comparing it with the latest year.`
      );
    }

    if (timeline.loanPairs.some((p) => p.hasChronologyConflict)) {
      sentences.push(
        `A loan repayment is also dated earlier than the loan registration, which needs verification.`
      );
    }

    // 5. Latest reported position
    if (first.financialYear !== latest.financialYear || latest.revenueInr !== null) {
      const latestPl = formatProfitOrLoss(latest.profitInr, unit);
      const plPhrase =
        latestPl.kind === 'loss'
          ? `a loss of ${latestPl.amount}`
          : latestPl.kind === 'profit'
            ? `a profit of ${latestPl.amount}`
            : latestPl.combined;
      sentences.push(
        `The latest reported accounts (FY ${latest.financialYear}) show revenue of ${formatMoney(latest.revenueInr, unit)} and ${plPhrase}.`
      );
    }
  }

  const storyParagraph = sentences.join(' ');

  // Concise supporting takeaways (used for optional reference / tests)
  if (latest && latest.revenueInr !== null) {
    const pl = formatProfitOrLoss(latest.profitInr, unit);
    takeaways.push(
      `Latest reported accounts (FY ${latest.financialYear}): ${formatMoney(latest.revenueInr, unit)} revenue, ${pl.label.toLowerCase()} ${pl.amount}.`
    );
  }
  if (financials.missingYears.length > 0) {
    takeaways.push(`Accounts for FY ${financials.missingYears.join(', FY ')} were not found.`);
  }
  if (unitFlaggedYears.size > 0) {
    takeaways.push(
      `FY ${Array.from(unitFlaggedYears).join(', FY ')} shows an unusual revenue figure — possible mistake in financial units.`
    );
  }

  // Year-by-year single natural sentence notes
  for (const y of financials.years) {
    if (y.isMissing) {
      yearNotes[y.financialYear] = 'No accounts were found for this financial year.';
      continue;
    }

    const clauses: string[] = [];

    if (y.isPartialYear && y.profitInr !== null && y.profitInr < 0) {
      clauses.push('partial first year that ended with a loss');
    } else if (y.isPartialYear) {
      clauses.push('partial first year after incorporation');
    } else if (y.profitChange.type === 'turnaround') {
      clauses.push('returned to profit after the prior year’s loss');
    } else if (y.profitChange.type === 'swing-to-loss') {
      clauses.push('swung from profit to a reported loss');
    } else if (y.profitInr !== null && y.profitInr < 0) {
      clauses.push('reported a loss for the year');
    }

    if (y.revision) {
      const revId = y.revision.revised.id ? ` (${y.revision.revised.id})` : '';
      clauses.push(`uses the company’s revised filing${revId}`);
    }

    if (y.revenueChange.type === 'non-consecutive' && y.revenueChange.previousFinancialYear) {
      clauses.push(`prior year FY ${y.revenueChange.previousFinancialYear} accounts are missing`);
    }

    if (unitFlaggedYears.has(y.financialYear)) {
      clauses.push('unusual figure that should be checked against the reported units');
    }

    if (clauses.length === 0) {
      yearNotes[y.financialYear] = 'Profitable year with no major issues noted.';
    } else {
      const sentence = clauses.join('; ');
      yearNotes[y.financialYear] = `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
    }
  }

  return { headline, storyParagraph, takeaways, yearNotes };
}
