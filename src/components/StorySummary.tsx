import { AlertTriangle, CalendarRange, IndianRupee, TrendingUp } from 'lucide-react';
import type {
  AnomalyItem,
  DisplayUnit,
  FinancialSummary,
  NarrativeResult,
} from '../pipeline/types';
import { formatMoney } from '../utils/format';

interface StorySummaryProps {
  narrative: NarrativeResult;
  financials: FinancialSummary;
  anomalies: AnomalyItem[];
  unit: DisplayUnit;
}

export function StorySummary({ narrative, financials, anomalies, unit }: StorySummaryProps) {
  const latest = financials.latestYear;
  const criticalCount = anomalies.filter((a) => a.severity === 'critical').length;
  const warningCount = anomalies.filter((a) => a.severity === 'warning').length;

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
          One-Minute Business Story
        </p>
        <h2 className="mt-1 text-base font-semibold text-slate-900 sm:text-lg">
          {narrative.headline}
        </h2>
        {narrative.takeaways.length > 0 && (
          <ul className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
            {narrative.takeaways.map((point, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Latest Revenue {latest ? `(FY ${latest.financialYear})` : ''}</span>
            <IndianRupee className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xl font-semibold text-slate-900">
            {latest ? formatMoney(latest.revenueInr, unit) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {latest ? latest.revenueChange.label : 'No Accounts records'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Latest Profit {latest ? `(FY ${latest.financialYear})` : ''}</span>
            <TrendingUp className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <p
            className={`mt-2 text-xl font-semibold ${
              latest?.profitInr !== null && (latest?.profitInr ?? 0) < 0
                ? 'text-rose-700'
                : 'text-emerald-700'
            }`}
          >
            {latest ? formatMoney(latest.profitInr, unit) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {latest?.netMarginPercent !== null && latest?.netMarginPercent !== undefined
              ? `${latest.netMarginPercent.toFixed(1)}% net margin`
              : latest?.profitChange.label ?? 'No Accounts records'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Accounts Coverage</span>
            <CalendarRange className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xl font-semibold text-slate-900">
            {financials.recordedYearsCount} / {financials.years.length} yrs
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {financials.missingYears.length > 0
              ? `Missing: FY ${financials.missingYears.join(', ')}`
              : 'Continuous filing sequence'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Data Quality Flags</span>
            <AlertTriangle
              className={`h-4 w-4 ${criticalCount > 0 ? 'text-rose-600' : 'text-amber-500'}`}
              aria-hidden="true"
            />
          </div>
          <p
            className={`mt-2 text-xl font-semibold ${
              criticalCount > 0 ? 'text-rose-700' : 'text-slate-900'
            }`}
          >
            {criticalCount} critical · {warningCount} warning
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {anomalies.length} total audit notices
          </p>
        </div>
      </div>
    </section>
  );
}
