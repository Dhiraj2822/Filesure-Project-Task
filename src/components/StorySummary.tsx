import { AlertTriangle, ChevronRight, IndianRupee, TrendingDown, TrendingUp } from 'lucide-react';
import type {
  AnomalyItem,
  DisplayUnit,
  FinancialSummary,
  NarrativeResult,
} from '../pipeline/types';
import { formatMoney, formatProfitOrLoss } from '../utils/format';

interface StorySummaryProps {
  narrative: NarrativeResult;
  financials: FinancialSummary;
  anomalies: AnomalyItem[];
  unit: DisplayUnit;
  onOpenIssues: () => void;
}

export function StorySummary({
  narrative,
  financials,
  anomalies,
  unit,
  onOpenIssues,
}: StorySummaryProps) {
  const latest = financials.latestYear;
  const latestPl = formatProfitOrLoss(latest?.profitInr, unit);

  const unitFlaggedYears = new Set(
    anomalies
      .filter((a) => a.category === 'suspected-unit-error' && a.financialYear)
      .map((a) => a.financialYear!)
  );

  const priorYearUnreliable = Boolean(
    latest?.revenueChange.previousFinancialYear &&
      unitFlaggedYears.has(latest.revenueChange.previousFinancialYear)
  );

  const latestRevNote = !latest
    ? 'No reported accounts yet'
    : priorYearUnreliable
      ? `Check FY ${latest.revenueChange.previousFinancialYear} before comparing`
      : latest.revenueChange.label;

  const importantIssues = anomalies.filter(
    (a) => a.severity === 'critical' || a.category === 'potential-duplicate'
  );
  const missingItems = anomalies.filter(
    (a) => a.category === 'missing-financial-year' || a.category === 'missing-annual-return'
  );
  const topIssue = importantIssues[0] ?? missingItems[0] ?? null;

  return (
    <section className="space-y-3 sm:space-y-4">
      {/* Connected one-minute story */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
          One-Minute Business Story
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-800 sm:text-[15px]">
          {narrative.storyParagraph}
        </p>
      </div>

      {/* Compact 3-item summary strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* Latest Revenue (informational, non-clickable) */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Latest Revenue {latest ? `(FY ${latest.financialYear})` : ''}</span>
            <IndianRupee className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-xl font-semibold text-slate-900">
            {latest ? formatMoney(latest.revenueInr, unit) : '—'}
          </p>
          <p
            className={`mt-1 text-xs ${
              priorYearUnreliable ? 'font-medium text-amber-700' : 'text-slate-500'
            }`}
          >
            {latestRevNote}
          </p>
        </div>

        {/* Latest Profit or Loss (informational, non-clickable) */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>
              Latest {latestPl.kind === 'loss' ? 'Loss' : 'Profit'}{' '}
              {latest ? `(FY ${latest.financialYear})` : ''}
            </span>
            {latestPl.kind === 'loss' ? (
              <TrendingDown className="h-4 w-4 text-rose-500" aria-hidden="true" />
            ) : (
              <TrendingUp className="h-4 w-4 text-teal-600" aria-hidden="true" />
            )}
          </div>
          <p
            className={`mt-1.5 text-xl font-semibold ${
              latestPl.kind === 'loss'
                ? 'text-rose-700'
                : latestPl.kind === 'profit'
                  ? 'text-emerald-700'
                  : 'text-slate-900'
            }`}
          >
            {latestPl.kind === 'loss' ? latestPl.amount : latest ? formatMoney(latest.profitInr, unit) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {latest?.netMarginPercent !== null && latest?.netMarginPercent !== undefined
              ? `${Math.abs(latest.netMarginPercent).toFixed(1)}% of revenue`
              : latest?.profitChange.label ?? 'No reported accounts yet'}
          </p>
        </div>

        {/* Clickable Things to Check card */}
        <button
          type="button"
          onClick={onOpenIssues}
          className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-slate-300 hover:bg-slate-50/70 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 sm:p-4"
        >
          <div className="flex w-full items-center justify-between text-xs font-medium text-slate-500">
            <span>Things to Check</span>
            <AlertTriangle
              className={`h-4 w-4 ${
                importantIssues.length > 0
                  ? 'text-rose-600'
                  : missingItems.length > 0
                    ? 'text-amber-500'
                    : 'text-emerald-600'
              }`}
              aria-hidden="true"
            />
          </div>
          <p className="mt-1.5 text-sm font-semibold text-slate-900">
            {topIssue
              ? topIssue.title
              : 'No important issues found'}
          </p>
          <span className="mt-1 inline-flex items-center gap-0.5 text-xs font-medium text-indigo-700 group-hover:text-indigo-900">
            {importantIssues.length + missingItems.length > 1
              ? `See all ${importantIssues.length + missingItems.length} items`
              : 'View details'}
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </button>
      </div>
    </section>
  );
}
