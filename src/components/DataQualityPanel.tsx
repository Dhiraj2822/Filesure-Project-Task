import { useState } from 'react';
import { AlertCircle, AlertTriangle, ChevronDown, ChevronRight, ChevronUp, Info } from 'lucide-react';
import type {
  AnomalyItem,
  DisplayUnit,
  FilingLineageRecord,
  RevisionComparison,
  Severity,
} from '../pipeline/types';
import { formatDate, formatMoney, formatProfitOrLoss } from '../utils/format';

interface DataQualityPanelProps {
  anomalies: AnomalyItem[];
  lineage: FilingLineageRecord[];
  revisions: RevisionComparison[];
  unit: DisplayUnit;
}

const SEVERITY_LABEL: Record<Severity, { label: string; badge: string; icon: typeof Info }> = {
  critical: { label: 'Important', badge: 'bg-rose-100 text-rose-800', icon: AlertTriangle },
  warning: { label: 'Missing / Check', badge: 'bg-amber-100 text-amber-800', icon: AlertCircle },
  info: { label: 'Note', badge: 'bg-slate-100 text-slate-700', icon: Info },
};

const DISPOSITION_LABEL: Record<FilingLineageRecord['disposition'], { text: string; style: string }> = {
  canonical: { text: 'Used', style: 'bg-emerald-50 text-emerald-700' },
  'confirmed-duplicate': { text: 'Duplicate copy', style: 'bg-slate-100 text-slate-600' },
  'potential-duplicate': { text: 'Needs review', style: 'bg-amber-50 text-amber-800' },
  'superseded-revision': { text: 'Original (Audit only)', style: 'bg-sky-50 text-sky-800' },
};

export function DataQualityPanel({ anomalies, lineage, revisions, unit }: DataQualityPanelProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showFilings, setShowFilings] = useState(false);

  const revisedSourceIndexes = new Set(revisions.map((r) => r.revised.sourceIndex));

  const toggleItem = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="things-to-check"
      className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Things to Check{anomalies.length > 0 ? ` (${anomalies.length})` : ''}
        </h2>
        <p className="text-xs text-slate-500">
          Tap any item below to see what was found and what was done about it.
        </p>
      </div>

      {anomalies.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">
          No issues or missing details were found in these company filings.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100">
          {anomalies.map((item) => {
            const meta = SEVERITY_LABEL[item.severity];
            const Icon = meta.icon;
            const isOpen = expandedId === item.id;
            const rev = item.revisionDetails;

            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start gap-2.5 py-2.5 text-left transition hover:bg-slate-50/80 sm:px-2"
                >
                  <span
                    className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${meta.badge}`}
                  >
                    <Icon className="h-3 w-3" aria-hidden="true" />
                    {meta.label}
                  </span>
                  <span className="min-w-0 flex-1 text-xs font-medium text-slate-900 sm:text-[13px]">
                    {item.title}
                  </span>
                  {isOpen ? (
                    <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  )}
                </button>

                {isOpen && (
                  <div className="mb-3 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 sm:mx-2">
                    <dl className="space-y-1.5">
                      <div>
                        <dt className="inline font-semibold text-slate-900">What we found: </dt>
                        <dd className="inline">{item.whatHappened}</dd>
                      </div>
                      {(item.financialYear || item.filingIds.length > 0) && (
                        <div>
                          <dt className="inline font-semibold text-slate-900">Affected: </dt>
                          <dd className="inline">
                            {item.financialYear ? `FY ${item.financialYear}` : ''}
                            {item.financialYear && item.filingIds.length > 0 ? ' · ' : ''}
                            {item.filingIds.length > 0 ? `Filing ${item.filingIds.join(', ')}` : ''}
                          </dd>
                        </div>
                      )}
                      <div>
                        <dt className="inline font-semibold text-slate-900">What we did: </dt>
                        <dd className="inline">{item.howHandled}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-slate-900">Why: </dt>
                        <dd className="inline">{item.whyHandled}</dd>
                      </div>
                    </dl>

                    {rev && (
                      <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                        <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900">
                              Original filing{rev.originalId ? ` (${rev.originalId})` : ''}
                            </span>
                            <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-800">
                              Kept for audit
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500">
                            Filed {formatDate(rev.originalFiledDate)}
                          </p>
                          <p className="mt-1 text-slate-700">
                            Revenue: <strong>{formatMoney(rev.originalRevenueInr, unit)}</strong>
                            {' · '}
                            {formatProfitOrLoss(rev.originalProfitInr, unit).combined}
                          </p>
                        </div>

                        <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900">
                              Revised filing{rev.revisedId ? ` (${rev.revisedId})` : ''}
                            </span>
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-800">
                              Used in financial view
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500">
                            Filed {formatDate(rev.revisedFiledDate)}
                          </p>
                          <p className="mt-1 text-slate-700">
                            Revenue: <strong>{formatMoney(rev.revisedRevenueInr, unit)}</strong>
                            {' · '}
                            {formatProfitOrLoss(rev.revisedProfitInr, unit).combined}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* Collapsible Company Filings Table */}
      <div className="mt-4 border-t border-slate-200 pt-3">
        <button
          type="button"
          onClick={() => setShowFilings((prev) => !prev)}
          aria-expanded={showFilings}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:text-indigo-900"
        >
          {showFilings ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          {showFilings ? 'Hide' : 'View'} Company Filings ({lineage.length} entries)
        </button>

        {showFilings && (
          <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-3 py-2">#</th>
                  <th className="whitespace-nowrap px-3 py-2">ID</th>
                  <th className="whitespace-nowrap px-3 py-2">Filing</th>
                  <th className="whitespace-nowrap px-3 py-2">Date</th>
                  <th className="whitespace-nowrap px-3 py-2">FY</th>
                  <th className="whitespace-nowrap px-3 py-2">Reported Figures</th>
                  <th className="whitespace-nowrap px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {lineage.map((entry) => {
                  const f = entry.filing;
                  const isRevisedWinner =
                    entry.disposition === 'canonical' && revisedSourceIndexes.has(f.sourceIndex);
                  const disp = isRevisedWinner
                    ? { text: 'Used (Revised)', style: 'bg-emerald-50 text-emerald-700' }
                    : DISPOSITION_LABEL[entry.disposition];
                  const pl = formatProfitOrLoss(f.profitInr, unit);
                  const figureSummary =
                    f.form === 'Accounts'
                      ? `${formatMoney(f.revenueInr, unit)} / ${pl.combined}`
                      : f.amountInr !== null
                        ? formatMoney(f.amountInr, unit)
                        : f.raisedInr !== null
                          ? formatMoney(f.raisedInr, unit)
                          : f.capitalInr !== null
                            ? formatMoney(f.capitalInr, unit)
                            : f.shareholders !== null
                              ? `${f.shareholders} shareholders`
                              : f.directorName ?? (f.directors.length > 0 ? f.directors.join(', ') : '—');

                  return (
                    <tr key={f.sourceIndex} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-3 py-2 text-slate-400">
                        {f.sourceIndex + 1}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px]">
                        {f.id ?? '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">{f.form}</td>
                      <td className="whitespace-nowrap px-3 py-2">
                        {formatDate(f.filedDate)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        {f.effectiveFinancialYear ?? '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">{figureSummary}</td>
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
    </section>
  );
}
