import { formatDate, formatMoney } from '../utils/format';
import type {
  AnomalyItem,
  DeduplicationResult,
  DisplayUnit,
  FinancialSummary,
  IngestedDataset,
  NormalizedFiling,
  Severity,
  TimelineResult,
} from './types';

const SEVERITY_ORDER: Record<Severity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

/**
 * Deterministic anomaly and data-quality detector.
 * Never alters reported values or invents replacement figures.
 */
export function detectAnomalies(params: {
  ingestion: IngestedDataset;
  normalized: NormalizedFiling[];
  deduplication: DeduplicationResult;
  financials: FinancialSummary;
  timeline: TimelineResult;
  unit: DisplayUnit;
}): AnomalyItem[] {
  const { ingestion, normalized, deduplication, financials, timeline, unit } = params;
  const anomalies: AnomalyItem[] = [];

  // 1. Ingestion validation issues (schema, unsupported forms, bad types)
  ingestion.issues.forEach((issue, idx) => {
    anomalies.push({
      id: `val-${idx}`,
      category: 'validation',
      severity: issue.severity,
      title: `Validation issue: ${issue.code.replace(/_/g, ' ').toLowerCase()}`,
      financialYear: null,
      filingIds: issue.filingId ? [issue.filingId] : [],
      whatHappened: issue.message,
      howHandled: 'Preserved in the audit trail without crashing the dashboard.',
      whyHandled: 'Transparent validation prevents silent data loss and surfaces upstream issues.',
    });
  });

  // 2. Date-format & normalization anomalies
  for (const f of normalized) {
    for (const issue of f.issues) {
      if (issue.code === 'NON_ISO_DATE') {
        anomalies.push({
          id: `date-${f.sourceIndex}`,
          category: 'date-format',
          severity: 'info',
          title: `Non-standard date format (${f.id ?? 'filing'})`,
          financialYear: f.effectiveFinancialYear,
          filingIds: f.id ? [f.id] : [],
          whatHappened: `Filing ${f.id ?? `#${f.sourceIndex + 1}`} reported date as "${f.rawFiled}" (DD/MM/YYYY) instead of ISO YYYY-MM-DD.`,
          howHandled: `Parsed into ISO date ${f.filedDate} while preserving the original string "${f.rawFiled}" in the audit trail.`,
          whyHandled: 'Uniform ISO dates are required for accurate sorting and duplicate detection.',
        });
      } else if (issue.code === 'INVALID_DATE' || issue.code === 'UNKNOWN_MONEY_UNIT') {
        anomalies.push({
          id: `norm-${issue.code}-${f.sourceIndex}`,
          category: 'validation',
          severity: issue.severity,
          title: issue.code === 'INVALID_DATE' ? 'Invalid filing date' : 'Unrecognized monetary unit',
          financialYear: f.effectiveFinancialYear,
          filingIds: f.id ? [f.id] : [],
          whatHappened: issue.message,
          howHandled: 'Left the affected normalized value empty rather than guessing.',
          whyHandled: 'Data integrity rules prohibit inventing dates or currency scales.',
        });
      }
    }
  }

  // 3. Confirmed duplicates
  for (const dup of deduplication.confirmedDuplicates) {
    const fid = dup.filing.id ?? 'unknown';
    anomalies.push({
      id: `dup-${dup.filing.sourceIndex}`,
      category: 'duplicate-record',
      severity: 'info',
      title: `Confirmed duplicate removed (${fid})`,
      financialYear: dup.filing.effectiveFinancialYear,
      filingIds: dup.filing.id ? [dup.filing.id] : [],
      whatHappened: `Filing ${fid} appeared twice with identical normalized values for FY ${dup.filing.effectiveFinancialYear ?? 'unknown'}.`,
      howHandled: 'Retained one canonical record (preferring ISO date format) and kept the duplicate copy in the audit trail.',
      whyHandled: 'Counting the same filing twice would distort timeline counts and financial totals.',
    });
  }

  // 4. Potential duplicates (same ID, conflicting values)
  for (const pot of deduplication.potentialDuplicates) {
    const fid = pot.filing.id ?? 'unknown';
    anomalies.push({
      id: `potdup-${pot.filing.sourceIndex}`,
      category: 'potential-duplicate',
      severity: 'warning',
      title: `Conflicting duplicate ID (${fid})`,
      financialYear: pot.filing.effectiveFinancialYear,
      filingIds: pot.filing.id ? [pot.filing.id] : [],
      whatHappened: pot.reason ?? `Filing ID ${fid} appeared more than once with different values.`,
      howHandled: 'Kept both records visible in the audit trail for manual review.',
      whyHandled: 'Cannot determine which record is authoritative from ID alone.',
    });
  }

  // 5. Revised filings
  for (const rev of deduplication.revisions) {
    const revDelta =
      rev.revenueDeltaInr !== null ? formatMoney(rev.revenueDeltaInr, unit, { signed: true }) : 'n/a';
    const profDelta =
      rev.profitDeltaInr !== null ? formatMoney(rev.profitDeltaInr, unit, { signed: true }) : 'n/a';

    anomalies.push({
      id: `rev-${rev.financialYear}`,
      category: 'revised-filing',
      severity: 'info',
      title: `Revised accounts used (FY ${rev.financialYear})`,
      financialYear: rev.financialYear,
      filingIds: [rev.original.id, rev.revised.id].filter((x): x is string => Boolean(x)),
      whatHappened: `FY ${rev.financialYear} has both an original filing (${rev.original.id ?? 'unknown'}, ${formatDate(rev.original.filedDate)}) and a revised filing (${rev.revised.id ?? 'unknown'}, ${formatDate(rev.revised.filedDate)}). Change: revenue ${revDelta}, profit ${profDelta}.`,
      howHandled: rev.reason,
      whyHandled: 'Explicit "Revised" statements supersede original filings when reporting a company’s official figures.',
    });
  }

  // 6. Missing financial years
  for (const fy of financials.missingYears) {
    anomalies.push({
      id: `gap-${fy}`,
      category: 'missing-financial-year',
      severity: 'warning',
      title: `Missing financial accounts (FY ${fy})`,
      financialYear: fy,
      filingIds: [],
      whatHappened: `No Accounts filing was found for FY ${fy}, creating a gap in the financial series.`,
      howHandled: 'Displayed explicitly as a missing year with no bar or data point; YoY % across the gap is suppressed.',
      whyHandled: 'Treating missing data as zero or drawing a fake trend across gaps misleads business owners.',
    });
  }

  // 7. Suspected unit mislabeling / extreme magnitude swing (STRICTLY NO hypothetical rewrite)
  const years = financials.years;
  for (let i = 0; i < years.length; i++) {
    const curr = years[i]!;
    if (curr.isMissing || curr.revenueInr === null || curr.revenueInr <= 0) continue;

    const prev = i > 0 ? years[i - 1]! : null;
    const next = i < years.length - 1 ? years[i + 1]! : null;

    const hasPrev = prev !== null && !prev.isMissing && prev.revenueInr !== null && prev.revenueInr > 0;
    const hasNext = next !== null && !next.isMissing && next.revenueInr !== null && next.revenueInr > 0;

    if (hasPrev && hasNext) {
      const prevRatio = prev!.revenueInr! / curr.revenueInr;
      const nextRatio = next!.revenueInr! / curr.revenueInr;
      // Classic 100x unit mismatch pattern (lakhs vs crores) between consecutive years
      const isExtremeDip = prevRatio >= 20 && nextRatio >= 20;
      const isExtremeSpike = curr.revenueInr / prev!.revenueInr! >= 20 && curr.revenueInr / next!.revenueInr! >= 20;

      if (isExtremeDip || isExtremeSpike) {
        const reportedUnit = curr.filing?.rawUnit ?? 'unknown unit';
        const prevRevText = formatMoney(prev!.revenueInr, unit);
        const currRevText = formatMoney(curr.revenueInr, unit);
        const nextRevText = formatMoney(next!.revenueInr, unit);

        anomalies.push({
          id: `unit-suspect-${curr.financialYear}`,
          category: 'suspected-unit-error',
          severity: 'critical',
          title: `Extreme revenue magnitude shift / suspected unit mismatch (FY ${curr.financialYear})`,
          financialYear: curr.financialYear,
          filingIds: curr.filing?.id ? [curr.filing.id] : [],
          whatHappened: `FY ${curr.financialYear} (${curr.filing?.id ?? 'filing'}) reports revenue of ${currRevText} labeled as "${reportedUnit}", compared to ${prevRevText} in FY ${prev!.financialYear} and ${nextRevText} in FY ${next!.financialYear}. A sharp ~${Math.round(Math.min(prevRatio, nextRatio))}x drop and rebound strongly resembles a unit labeling error (e.g., crores labeled as lakhs).`,
          howHandled: 'Kept the exact reported figures without altering the unit or substituting assumed values.',
          whyHandled: 'Source filings cannot be modified without confirmation from the underlying audited statement.',
        });
        continue;
      }
    }

    // General unusual YoY movement (non-unit-mismatch)
    if (curr.revenueChange.type === 'percentage' && curr.revenueChange.percent !== null) {
      if (Math.abs(curr.revenueChange.percent) >= 150 && !curr.isPartialYear && !prev?.isPartialYear) {
        anomalies.push({
          id: `move-${curr.financialYear}`,
          category: 'unusual-movement',
          severity: 'warning',
          title: `Unusual revenue movement (FY ${curr.financialYear})`,
          financialYear: curr.financialYear,
          filingIds: curr.filing?.id ? [curr.filing.id] : [],
          whatHappened: `Reported revenue changed by ${curr.revenueChange.label} compared to FY ${curr.revenueChange.previousFinancialYear}.`,
          howHandled: 'Retained reported figure and flagged for verification against source statements.',
          whyHandled: 'Large swings may reflect legitimate expansion or a reporting unit issue.',
        });
      }
    }
  }

  // 8. Chronological loan conflicts
  for (const pair of timeline.loanPairs) {
    if (pair.hasChronologyConflict && pair.registered && pair.repaid) {
      const regId = pair.registered.filingId ?? 'unknown';
      const repId = pair.repaid.filingId ?? 'unknown';
      anomalies.push({
        id: `loan-chrono-${repId}`,
        category: 'chronology-conflict',
        severity: 'critical',
        title: `Loan repaid dated before loan registered (${pair.lender})`,
        financialYear: pair.repaid.financialYear,
        filingIds: [regId, repId],
        whatHappened: `Repayment ${repId} is dated ${formatDate(pair.repaid.filedDate)}, which is earlier than registration ${regId} dated ${formatDate(pair.registered.filedDate)} for the same ${pair.lender} facility (${formatMoney(pair.amountInr, unit)}). Notice ${repId} also carries a higher filing ID sequence than ${regId}.`,
        howHandled: 'Both events are preserved at their reported dates and visually flagged with a conflict badge.',
        whyHandled: 'The true repayment date cannot be verified from the JSON alone, so no date is rewritten.',
      });
    }
  }

  // 9. Missing annual returns
  if (timeline.missingAnnualReturnYears.length > 0) {
    anomalies.push({
      id: 'missing-annual-returns',
      category: 'missing-annual-return',
      severity: 'warning',
      title: `Missing annual returns (${timeline.missingAnnualReturnYears.length} years)`,
      financialYear: null,
      filingIds: [],
      whatHappened: `No Annual return filing is present for FY ${timeline.missingAnnualReturnYears.join(', FY ')}.`,
      howHandled: 'Listed each missing compliance year clearly; shareholder count changes between recorded years are not interpolated.',
      whyHandled: 'Without intervening returns, exact annual shareholder changes cannot be confirmed.',
    });
  }

  // 10. Late filings (>270 days after March 31 FY end) & partial incorporation year
  for (const y of financials.years) {
    if (y.isMissing) continue;
    if (y.daysToFile !== null && y.daysToFile > 270) {
      anomalies.push({
        id: `late-${y.financialYear}`,
        category: 'late-filing',
        severity: 'info',
        title: `Late accounts filing (FY ${y.financialYear})`,
        financialYear: y.financialYear,
        filingIds: y.filing?.id ? [y.filing.id] : [],
        whatHappened: `FY ${y.financialYear} Accounts (${y.filing?.id ?? 'filing'}) were filed on ${formatDate(y.filing?.filedDate)} (${y.daysToFile} days after FY end on 31 Mar).`,
        howHandled: 'Retained in the financial series with a filing-timing note.',
        whyHandled: 'Delayed filings may coincide with operational stress or regulatory extensions.',
      });
    }
    if (y.isPartialYear) {
      anomalies.push({
        id: `partial-${y.financialYear}`,
        category: 'partial-year',
        severity: 'info',
        title: `Partial first operating year (FY ${y.financialYear})`,
        financialYear: y.financialYear,
        filingIds: y.filing?.id ? [y.filing.id] : [],
        whatHappened: `The company was incorporated mid-way through FY ${y.financialYear}, so this year reflects fewer than 12 months of activity.`,
        howHandled: 'Marked as a partial year in the financial table and timeline.',
        whyHandled: 'Comparing a partial first year directly to a full year can exaggerate subsequent growth.',
      });
    }
  }

  // 11. Loss-making years (informational business context — NOT treated as errors)
  if (financials.lossYears.length > 0) {
    anomalies.push({
      id: 'loss-years',
      category: 'negative-profit',
      severity: 'info',
      title: `Loss-making years recorded (${financials.lossYears.join(', ')})`,
      financialYear: null,
      filingIds: [],
      whatHappened: `Negative profit was reported in FY ${financials.lossYears.join(' and FY ')}. These are treated as valid business results, not data errors.`,
      howHandled: 'Shown below the zero axis in charts; percentage growth from negative bases is suppressed.',
      whyHandled: 'Percentage growth from a negative base can produce misleading or inverted numbers.',
    });
  }

  anomalies.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  return anomalies;
}
