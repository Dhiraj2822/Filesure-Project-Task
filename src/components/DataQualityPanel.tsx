import { useState } from 'react';
import { AlertCircle, AlertTriangle, ChevronDown, ChevronUp, Info } from 'lucide-react';
import type {
  AnomalyItem,
  DisplayUnit,
  FilingLineageRecord,
  Severity,
} from '../pipeline/types';
import { formatDate, formatMoney } from '../utils/format';

interface DataQualityPanelProps {
  anomalies: AnomalyItem[];
  lineage: FilingLineageRecord[];
  unit: DisplayUnit;
}

const SEVERITY_BADGE: Record<Severity, { label: string; className: string; icon: typeof Info }> = {
  critical: {
    label: 'Critical',
    className: 'bg-rose-100 text-rose-800',
    icon: AlertTriangle,
  },
  warning: {
    label: 'Warning',
    className: 'bg-amber-100 text-amber-800',
    icon: AlertCircle,
  },
  info: {
    label: 'Info / Handled',
    className: 'bg-slate-100 text-slate-700',
    icon: Info,
  },
};

const DISPOSITION_LABEL: Record<FilingLineageRecord['disposition'], { text: string; style: string }> = {
  canonical: { text: 'Active', style: 'bg-emerald-50 text-emerald-700' },
  'confirmed-duplicate': { text: 'Duplicate (archived)', style: 'bg-slate-100 text-slate-600' },
  'potential-duplicate': { text: 'Conflict (review)', style: 'bg-amber-50 text-amber-800' },
  'superseded-revision': { text: 'Superseded (original)', style: 'bg-sky-50 text-sky-700' },
};

export function DataQualityPanel({ anomalies, lineage, unit }: DataQualityPanelProps) {
  const [filter, setFilter] = useState<'all' | Severity>('all');
  const [showAudit, setShowAudit] = useState(false);

  const filtered = filter === 'all' ? anomalies : anomalies.filter((a) => a.severity === filter);

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Data Quality & Transparency Report
            </h2>
            <p className="text-xs text-slate-500">
              Explains every issue found, how it was handled, and why — original values are never silently altered.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter anomalies by severity">
            {(['all', 'critical', 'warning', 'info'] as const).map((level) => {
              const count =
                level === 'all'
                  ? anomalies.length
                  : anomalies.filter((a) => a.severity === level).length;
              const active = filter === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setFilter(level)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {level} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No {filter === 'all' ? '' : `${filter} `}data-quality issues detected.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {filtered.map((item) => {
              const badge = SEVERITY_BADGE[item.severity];
              const Icon = badge.icon;
              return (
                <article
                  key={item.id}
                  className={`rounded-lg border p-3.5 text-xs ${
                    item.severity === 'critical'
                      ? 'border-rose-200 bg-rose-50/40'
                      : item.severity === 'warning'
                        ? 'border-amber-200 bg-amber-50/40'
                        : 'border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${badge.className}`}
                    >
                      <Icon className="h-3 w-3" aria-hidden="true" />
                      {badge.label}
                    </span>
                    <h3 className="font-semibold text-slate-900">{item.title}</h3>
                  </div>
                  <dl className="mt-2.5 space-y-1.5 text-slate-700">
                    <div>
                      <dt className="inline font-semibold text-slate-900">What happened: </dt>
                      <dd className="inline">{item.whatHappened}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-slate-900">How handled: </dt>
                      <dd className="inline">{item.howHandled}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-slate-900">Why: </dt>
                      <dd className="inline">{item.whyHandled}</dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>
        )}

        {/* Expandable Raw vs Normalized Audit Trail */}
        <div className="mt-5 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={() => setShowAudit((prev) => !prev)}
            aria-expanded={showAudit}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:text-indigo-900"
          >
            {showAudit ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            {showAudit ? 'Hide' : 'Show'} Raw vs. Normalized Audit Trail ({lineage.length} records)
          </button>

          {showAudit && (
            <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="whitespace-nowrap px-3 py-2">#</th>
                    <th className="whitespace-nowrap px-3 py-2">ID</th>
                    <th className="whitespace-nowrap px-3 py-2">Form</th>
                    <th className="whitespace-nowrap px-3 py-2">Raw Date</th>
                    <th className="whitespace-nowrap px-3 py-2">Normalized Date</th>
                    <th className="whitespace-nowrap px-3 py-2">FY</th>
                    <th className="whitespace-nowrap px-3 py-2">Raw Values</th>
                    <th className="whitespace-nowrap px-3 py-2">Normalized ({unit})</th>
                    <th className="whitespace-nowrap px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {lineage.map((entry) => {
                    const f = entry.filing;
                    const disp = DISPOSITION_LABEL[entry.disposition];
                    const rawSummary =
                      f.form === 'Accounts'
                        ? `${f.rawRevenue ?? '—'} / ${f.rawProfit ?? '—'} (${f.rawUnit ?? 'no unit'})`
                        : f.amountInr !== null
                          ? `₹${f.amountInr}`
                          : f.raisedInr !== null
                            ? `₹${f.raisedInr}`
                            : f.capitalInr !== null
                              ? `₹${f.capitalInr}`
                              : f.shareholders !== null
                                ? `${f.shareholders} sh.`
                                : f.directorName ?? (f.directors.length > 0 ? f.directors.join(', ') : '—');
                    const normSummary =
                      f.form === 'Accounts'
                        ? `${formatMoney(f.revenueInr, unit)} / ${formatMoney(f.profitInr, unit)}`
                        : '—';

                    return (
                      <tr key={f.sourceIndex} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-3 py-2 text-slate-400">
                          {f.sourceIndex + 1}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px]">
                          {f.id ?? '—'}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">{f.form}</td>
                        <td className="whitespace-nowrap px-3 py-2 text-slate-500">
                          {f.rawFiled ?? '—'}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">
                          {formatDate(f.filedDate)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">
                          {f.effectiveFinancialYear ?? '—'}
                          {f.financialYearSource === 'derived' && (
                            <span className="ml-1 text-[10px] text-slate-400">(d)</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-slate-500">{rawSummary}</td>
                        <td className="whitespace-nowrap px-3 py-2">{normSummary}</td>
                        <td className="whitespace-nowrap px-3 py-2">
                          <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${disp.style}`}>
                            {disp.text}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
