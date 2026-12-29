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
 * Finds issues, missing information, and notable filing patterns in plain business English.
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

  // 1. Input format / missing field notices
  ingestion.issues.forEach((issue, idx) => {
    anomalies.push({
      id: `val-${idx}`,
      category: 'validation',
      severity: issue.severity,
      title:
        issue.code === 'UNSUPPORTED_FORM'
          ? 'Unrecognized filing type kept for review'
          : issue.code === 'MISSING_COMPANY'
            ? 'Company name was missing in this file'
            : issue.code === 'EMPTY_FILINGS'
              ? 'No company filings were found in this file'
              : 'Some filing details could not be read',
      financialYear: null,
      filingIds: issue.filingId ? [issue.filingId] : [],
      whatHappened: issue.message,
      howHandled: 'Kept the entry visible in the company filings list without changing it.',
      whyHandled: 'Keeping every record visible prevents important information from being lost.',
    });
  });

  // 2. Date-format & unit issues
  for (const f of normalized) {
    for (const issue of f.issues) {
      if (issue.code === 'NON_ISO_DATE') {
        anomalies.push({
          id: `date-${f.sourceIndex}`,
          category: 'date-format',
          severity: 'info',
          title: `Date written in a different format (${f.id ?? 'filing'})`,
          financialYear: f.effectiveFinancialYear,
          filingIds: f.id ? [f.id] : [],
          whatHappened: `Filing ${f.id ?? `#${f.sourceIndex + 1}`} listed its date as "${f.rawFiled}".`,
          howHandled: `Displayed as ${formatDate(f.filedDate)} while keeping the original text "${f.rawFiled}" in the filings list.`,
          whyHandled: 'Consistent dates are needed to place events in the right order.',
        });
      } else if (issue.code === 'INVALID_DATE' || issue.code === 'UNKNOWN_MONEY_UNIT') {
        anomalies.push({
          id: `norm-${issue.code}-${f.sourceIndex}`,
          category: 'validation',
          severity: issue.severity,
          title:
            issue.code === 'INVALID_DATE'
              ? 'Filing date could not be understood'
              : 'Financial unit could not be recognized',
          financialYear: f.effectiveFinancialYear,
          filingIds: f.id ? [f.id] : [],
          whatHappened: issue.message,
          howHandled: 'Left blank instead of guessing a value.',
          whyHandled: 'Figures and dates should only be used when clearly established.',
        });
      }
    }
  }

  // 3. Confirmed duplicate filings
  for (const dup of deduplication.confirmedDuplicates) {
    const fid = dup.filing.id ?? 'unknown';
    anomalies.push({
      id: `dup-${dup.filing.sourceIndex}`,
      category: 'duplicate-record',
      severity: 'info',
      title: `One filing appeared more than once (${fid})`,
      financialYear: dup.filing.effectiveFinancialYear,
      filingIds: dup.filing.id ? [dup.filing.id] : [],
      whatHappened: `Filing ${fid} for FY ${dup.filing.effectiveFinancialYear ?? 'unknown'} appeared twice with the exact same figures.`,
      howHandled: 'Counted it only once in summaries and kept the extra copy listed under Company Filings.',
      whyHandled: 'Counting the same filing twice would overstate activity.',
    });
  }

  // 4. Conflicting duplicate IDs
  for (const pot of deduplication.potentialDuplicates) {
    const fid = pot.filing.id ?? 'unknown';
    anomalies.push({
      id: `potdup-${pot.filing.sourceIndex}`,
      category: 'potential-duplicate',
      severity: 'warning',
      title: `Same filing ID used with different figures (${fid})`,
      financialYear: pot.filing.effectiveFinancialYear,
      filingIds: pot.filing.id ? [pot.filing.id] : [],
      whatHappened: pot.reason ?? `Filing ${fid} appeared more than once with conflicting details.`,
      howHandled: 'Kept both entries visible so you can verify which one is correct.',
      whyHandled: 'It is not clear which version should be preferred without checking the original document.',
    });
  }

  // 5. Updated / revised accounts
  for (const rev of deduplication.revisions) {
    const revDelta =
      rev.revenueDeltaInr !== null ? formatMoney(rev.revenueDeltaInr, unit, { signed: true }) : 'n/a';
    const profDelta =
      rev.profitDeltaInr !== null ? formatMoney(rev.profitDeltaInr, unit, { signed: true }) : 'n/a';

    anomalies.push({
      id: `rev-${rev.financialYear}`,
      category: 'revised-filing',
      severity: 'info',
      title: `Updated accounts were used for FY ${rev.financialYear}`,
      financialYear: rev.financialYear,
      filingIds: [rev.original.id, rev.revised.id].filter((x): x is string => Boolean(x)),
      whatHappened: `Both an earlier filing (${rev.original.id ?? 'original'}, ${formatDate(rev.original.filedDate)}) and updated accounts (${rev.revised.id ?? 'updated'}, ${formatDate(rev.revised.filedDate)}) were found. Revenue changed by ${revDelta} and profit by ${profDelta}.`,
      howHandled: 'Used the updated accounts for charts and totals, and kept the earlier filing in the filings list.',
      whyHandled: 'Updated accounts replace the earlier version when both are filed for the same year.',
    });
  }

  // 6. Missing financial years
  for (const fy of financials.missingYears) {
    anomalies.push({
      id: `gap-${fy}`,
      category: 'missing-financial-year',
      severity: 'warning',
      title: `Accounts for FY ${fy} were not found`,
      financialYear: fy,
      filingIds: [],
      whatHappened: `No accounts filing is present for FY ${fy}.`,
      howHandled: 'Shown as a blank gap in the charts and excluded from year-to-year comparisons.',
      whyHandled: 'Missing years should never be shown as zero or assumed to follow a trend.',
    });
  }

  // 7. Extreme magnitude shift / possible mistake in financial units (never rewritten)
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
      const isExtremeDip = prevRatio >= 20 && nextRatio >= 20;
      const isExtremeSpike =
        curr.revenueInr / prev!.revenueInr! >= 20 && curr.revenueInr / next!.revenueInr! >= 20;

      if (isExtremeDip || isExtremeSpike) {
        const reportedUnit = curr.filing?.rawUnit ?? 'unknown unit';
        const prevRevText = formatMoney(prev!.revenueInr, unit);
        const currRevText = formatMoney(curr.revenueInr, unit);
        const nextRevText = formatMoney(next!.revenueInr, unit);

        anomalies.push({
          id: `unit-suspect-${curr.financialYear}`,
          category: 'suspected-unit-error',
          severity: 'critical',
          title: `FY ${curr.financialYear} revenue is unusually ${isExtremeDip ? 'low' : 'high'} — possible mistake in financial units`,
          financialYear: curr.financialYear,
          filingIds: curr.filing?.id ? [curr.filing.id] : [],
          whatHappened: `FY ${curr.financialYear} (${curr.filing?.id ?? 'filing'}) shows revenue of ${currRevText} marked in "${reportedUnit}", compared with ${prevRevText} in FY ${prev!.financialYear} and ${nextRevText} in FY ${next!.financialYear}.`,
          howHandled: 'Kept the exact reported figure without changing it, and marked comparisons with the following year as unreliable.',
          whyHandled: 'This looks like a possible mistake in financial units, so it should be checked against the original accounts before relying on the comparison.',
        });
        continue;
      }
    }

    if (curr.revenueChange.type === 'percentage' && curr.revenueChange.percent !== null) {
      if (Math.abs(curr.revenueChange.percent) >= 150 && !curr.isPartialYear && !prev?.isPartialYear) {
        anomalies.push({
          id: `move-${curr.financialYear}`,
          category: 'unusual-movement',
          severity: 'warning',
          title: `Unusually large revenue change in FY ${curr.financialYear}`,
          financialYear: curr.financialYear,
          filingIds: curr.filing?.id ? [curr.filing.id] : [],
          whatHappened: `Reported revenue changed by ${curr.revenueChange.label} compared with FY ${curr.revenueChange.previousFinancialYear}.`,
          howHandled: 'Kept the reported figure and flagged it for a quick check.',
          whyHandled: 'Sharp swings can reflect a genuine change or a reporting error.',
        });
      }
    }
  }

  // 8. Loan date conflict
  for (const pair of timeline.loanPairs) {
    if (pair.hasChronologyConflict && pair.registered && pair.repaid) {
      const regId = pair.registered.filingId ?? 'unknown';
      const repId = pair.repaid.filingId ?? 'unknown';
      anomalies.push({
        id: `loan-chrono-${repId}`,
        category: 'chronology-conflict',
        severity: 'critical',
        title: `Loan repayment date is earlier than loan registration date`,
        financialYear: pair.repaid.financialYear,
        filingIds: [regId, repId],
        whatHappened: `The repayment to ${pair.lender} (${formatMoney(pair.amountInr, unit)}, filing ${repId}) is dated ${formatDate(pair.repaid.filedDate)}, which is before the loan was registered on ${formatDate(pair.registered.filedDate)} (filing ${regId}).`,
        howHandled: 'Left both dates unchanged and highlighted them on the timeline for review.',
        whyHandled: 'The actual repayment date cannot be confirmed from the file alone.',
      });
    }
  }

  // 9. Missing annual returns
  if (timeline.missingAnnualReturnYears.length > 0) {
    anomalies.push({
      id: 'missing-annual-returns',
      category: 'missing-annual-return',
      severity: 'warning',
      title: `Annual returns are missing for ${timeline.missingAnnualReturnYears.length} year${timeline.missingAnnualReturnYears.length === 1 ? '' : 's'}`,
      financialYear: null,
      filingIds: [],
      whatHappened: `No annual return filing was found for FY ${timeline.missingAnnualReturnYears.join(', FY ')}.`,
      howHandled: 'Listed these years clearly without guessing shareholder counts in between.',
      whyHandled: 'Shareholder changes between filed years cannot be confirmed without those returns.',
    });
  }

  // 10. Late filings & partial first year
  for (const y of financials.years) {
    if (y.isMissing) continue;
    if (y.daysToFile !== null && y.daysToFile > 270) {
      anomalies.push({
        id: `late-${y.financialYear}`,
        category: 'late-filing',
        severity: 'info',
        title: `FY ${y.financialYear} accounts were filed later than usual`,
        financialYear: y.financialYear,
        filingIds: y.filing?.id ? [y.filing.id] : [],
        whatHappened: `These accounts (${y.filing?.id ?? 'filing'}) were filed on ${formatDate(y.filing?.filedDate)}, about ${Math.round(y.daysToFile / 30)} months after the financial year ended.`,
        howHandled: 'Included in the financial charts with a timing note.',
        whyHandled: 'Most other filings arrived sooner, so this delay is worth noticing.',
      });
    }
    if (y.isPartialYear) {
      anomalies.push({
        id: `partial-${y.financialYear}`,
        category: 'partial-year',
        severity: 'info',
        title: `FY ${y.financialYear} was a partial first year`,
        financialYear: y.financialYear,
        filingIds: y.filing?.id ? [y.filing.id] : [],
        whatHappened: `The company started during FY ${y.financialYear}, so these accounts cover less than a full 12 months.`,
        howHandled: 'Noted in the timeline and financial summary.',
        whyHandled: 'A partial first year naturally looks smaller than a full year of business.',
      });
    }
  }

  // 11. Loss-making years (normal business results — NOT data errors)
  if (financials.lossYears.length > 0) {
    anomalies.push({
      id: 'loss-years',
      category: 'negative-profit',
      severity: 'info',
      title: `Loss reported in FY ${financials.lossYears.join(' and FY ')} (normal business result)`,
      financialYear: null,
      filingIds: [],
      whatHappened: `The company reported a loss in FY ${financials.lossYears.join(' and FY ')}. This is a real business outcome, not a mistake in the file.`,
      howHandled: 'Shown below the zero line in the Profit / Loss chart without misleading growth percentages.',
      whyHandled: 'A loss should be clearly visible as a business event rather than treated as an error.',
    });
  }

  anomalies.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  return anomalies;
}
