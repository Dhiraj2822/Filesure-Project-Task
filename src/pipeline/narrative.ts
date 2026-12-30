import { formatMoney, formatProfitOrLoss } from '../utils/format';
import type {
  AnomalyItem,
  DisplayUnit,
  FinancialSummary,
  NarrativeResult,
  TimelineResult,
} from './types';

/**
 * Generates a cohesive, plain-English business story strictly from reported figures and events.
 * Keeps data-quality reasoning out of the story (those belong in "Things to Check")
 * and never invents explanations for financial changes.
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

  // Build connected chronological business story (no data-quality issue reasoning here)
  if (financials.recordedYearsCount === 0) {
    sentences.push(
      `${companyName} has no reported accounts in this file, so its revenue and profit journey cannot be summarized yet.`
    );
    if (timeline.events.length > 0) {
      sentences.push(
        `The file does record ${timeline.events.length} company event${timeline.events.length === 1 ? '' : 's'} shown in the timeline below.`
      );
    }
  } else if (first && latest) {
    const firstPl = formatProfitOrLoss(first.profitInr, unit);
    const firstRev = formatMoney(first.revenueInr, unit);

    // 1. Opening sentence: starting point & first result
    if (first.financialYear === latest.financialYear) {
      const plPhrase =
        firstPl.kind === 'loss'
          ? `a loss of ${firstPl.amount}`
          : firstPl.kind === 'profit'
            ? `a profit of ${firstPl.amount}`
            : firstPl.combined;
      sentences.push(
        `${companyName} has reported accounts for FY ${first.financialYear}, showing revenue of ${firstRev} and ${plPhrase}.`
      );
    } else {
      const partialClause = first.isPartialYear ? ' in a partial first year' : '';
      const firstResult =
        firstPl.kind === 'loss'
          ? `a loss of ${firstPl.amount}`
          : firstPl.kind === 'profit'
            ? `a profit of ${firstPl.amount}`
            : firstPl.combined;
      sentences.push(
        `${companyName} began reporting accounts in FY ${first.financialYear}${partialClause}, recording ${firstRev} in revenue and ${firstResult}.`
      );

      // 2. Describe revenue & profitability trajectory across recorded years (excluding flagged years from trend claim)
      const reliableYears = financials.years.filter(
        (y) => !y.isMissing && !unitFlaggedYears.has(y.financialYear) && y.revenueInr !== null
      );

      const turns: string[] = [];
      for (let i = 1; i < financials.years.length; i++) {
        const y = financials.years[i]!;
        if (y.isMissing) continue;
        if (y.financialYear === latest.financialYear && y.profitChange.type !== 'swing-to-loss') {
          continue;
        }
        if (y.profitChange.type === 'turnaround') {
          const pl = formatProfitOrLoss(y.profitInr, unit);
          turns.push(`turned profitable in FY ${y.financialYear} (${pl.amount})`);
        } else if (y.profitChange.type === 'swing-to-loss') {
          const pl = formatProfitOrLoss(y.profitInr, unit);
          turns.push(`reported a loss of ${pl.amount} in FY ${y.financialYear}`);
        }
      }

      if (turns.length === 1) {
        sentences.push(`The company ${turns[0]}.`);
      } else if (turns.length === 2) {
        sentences.push(`It ${turns[0]}, before it ${turns[1]}.`);
      } else if (turns.length >= 3) {
        const lastTurn = turns.pop()!;
        sentences.push(`Over the years, it ${turns.join(', ')}, and ${lastTurn}.`);
      }

      // Mention overall revenue movement strictly from earliest to latest reliable recorded figure
      if (reliableYears.length >= 2) {
        const earliest = reliableYears[0]!;
        const lastReliable = reliableYears[reliableYears.length - 1]!;
        if (
          earliest.revenueInr !== null &&
          lastReliable.revenueInr !== null &&
          earliest.financialYear !== lastReliable.financialYear
        ) {
          const direction =
            lastReliable.revenueInr > earliest.revenueInr
              ? 'rose from'
              : lastReliable.revenueInr < earliest.revenueInr
                ? 'declined from'
                : 'remained steady at';
          if (direction === 'remained steady at') {
            sentences.push(
              `Reported revenue ${direction} ${formatMoney(lastReliable.revenueInr, unit)} by FY ${lastReliable.financialYear}.`
            );
          } else {
            sentences.push(
              `Across its recorded accounts, revenue ${direction} ${formatMoney(earliest.revenueInr, unit)} in FY ${earliest.financialYear} to ${formatMoney(lastReliable.revenueInr, unit)} in FY ${lastReliable.financialYear}.`
            );
          }
        }
      }

      // 3. Key business milestones supported by filings (factual only — no invented explanations)
      const milestoneParts: string[] = [];
      const allotment = timeline.events.find((e) => e.type === 'share_allotment');
      if (allotment && allotment.amountInr !== null) {
        milestoneParts.push(`raised ${formatMoney(allotment.amountInr, unit)} through a share allotment`);
      }
      if (timeline.shareholderHistory.length >= 2) {
        const sFirst = timeline.shareholderHistory[0]!;
        const sLast = timeline.shareholderHistory[timeline.shareholderHistory.length - 1]!;
        if (sLast.count !== sFirst.count) {
          milestoneParts.push(
            `expanded its recorded shareholder base from ${sFirst.count} to ${sLast.count}`
          );
        }
      }
      const latestBoardChange = [...timeline.events]
        .reverse()
        .find((e) => e.type === 'director_joined' || e.type === 'director_left');
      if (latestBoardChange && timeline.currentDirectors.length > 0) {
        milestoneParts.push(
          `recorded board changes leading to its current directors (${timeline.currentDirectors.join(' and ')})`
        );
      }

      if (milestoneParts.length === 1) {
        sentences.push(`During this period, the company also ${milestoneParts[0]}.`);
      } else if (milestoneParts.length === 2) {
        sentences.push(
          `During this period, the company ${milestoneParts[0]} and ${milestoneParts[1]}.`
        );
      } else if (milestoneParts.length >= 3) {
        const lastPart = milestoneParts.pop()!;
        sentences.push(
          `During this period, the company ${milestoneParts.join(', ')}, and ${lastPart}.`
        );
      }

      // 4. Closing latest reported position
      const latestPl = formatProfitOrLoss(latest.profitInr, unit);
      const plPhrase =
        latestPl.kind === 'loss'
          ? `a loss of ${latestPl.amount}`
          : latestPl.kind === 'profit'
            ? `a profit of ${latestPl.amount}`
            : latestPl.combined;
      const marginClause =
        latest.netMarginPercent !== null && latestPl.kind === 'profit'
          ? ` (${latest.netMarginPercent.toFixed(1)}% of revenue)`
          : '';
      sentences.push(
        `In its latest reported accounts (FY ${latest.financialYear}), revenue stood at ${formatMoney(latest.revenueInr, unit)} with ${plPhrase}${marginClause}.`
      );
    }
  }

  const storyParagraph = sentences.join(' ');

  // Concise factual takeaways
  if (latest && latest.revenueInr !== null) {
    const pl = formatProfitOrLoss(latest.profitInr, unit);
    takeaways.push(
      `Latest reported accounts (FY ${latest.financialYear}): ${formatMoney(latest.revenueInr, unit)} revenue, ${pl.label.toLowerCase()} ${pl.amount}.`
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
      const origId = y.revision.original.id ?? 'original';
      const revId = y.revision.revised.id ?? 'revised';
      clauses.push(`uses revised filing ${revId} (original ${origId} kept for audit)`);
    }

    if (y.revenueChange.type === 'non-consecutive' && y.revenueChange.previousFinancialYear) {
      clauses.push(`prior year FY ${y.revenueChange.previousFinancialYear} accounts are missing`);
    }

    if (unitFlaggedYears.has(y.financialYear)) {
      clauses.push('unusual figure flagged under Things to Check');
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
