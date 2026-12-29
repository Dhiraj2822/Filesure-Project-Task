import {
  AlertTriangle,
  Building2,
  Coins,
  FileCheck2,
  Landmark,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import type { BusinessEventType, TimelineResult } from '../pipeline/types';
import { formatDate } from '../utils/format';

interface BusinessTimelineProps {
  timeline: TimelineResult;
}

const EVENT_ICON: Record<BusinessEventType, typeof Building2> = {
  incorporation: Building2,
  director_joined: UserPlus,
  director_left: UserMinus,
  share_allotment: Coins,
  loan_registered: Landmark,
  loan_repaid: Landmark,
  annual_return: FileCheck2,
};

const EVENT_COLOR: Record<BusinessEventType, string> = {
  incorporation: 'bg-indigo-100 text-indigo-700',
  director_joined: 'bg-emerald-100 text-emerald-700',
  director_left: 'bg-amber-100 text-amber-800',
  share_allotment: 'bg-sky-100 text-sky-700',
  loan_registered: 'bg-slate-200 text-slate-700',
  loan_repaid: 'bg-teal-100 text-teal-700',
  annual_return: 'bg-violet-100 text-violet-700',
};

export function BusinessTimeline({ timeline }: BusinessTimelineProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Business Journey & Key Events</h2>
          <p className="text-xs text-slate-500">
            Ordered chronologically by reported filing date. Events preserve original dates even when flagged.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {timeline.currentDirectors.length > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
              <Users className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Active board: <strong>{timeline.currentDirectors.join(', ')}</strong>
            </span>
          )}
        </div>
      </div>

      {timeline.events.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">
          No business events (incorporation, directors, share allotments, loans, or annual returns) were found in this dataset.
        </p>
      ) : (
        <ol className="relative mt-4 space-y-4 border-l border-slate-200 pl-6">
          {timeline.events.map((ev) => {
            const Icon = EVENT_ICON[ev.type];
            const color = EVENT_COLOR[ev.type];
            return (
              <li key={ev.id} className="relative">
                <span
                  className={`absolute -left-[35px] top-0.5 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white ${color}`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>

                <div
                  className={`rounded-lg border p-3 ${
                    ev.hasChronologyConflict
                      ? 'border-rose-200 bg-rose-50/50'
                      : 'border-slate-100 bg-slate-50/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{ev.title}</span>
                      {ev.filingId && (
                        <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 ring-1 ring-slate-200">
                          {ev.filingId}
                        </span>
                      )}
                      {ev.hasChronologyConflict && (
                        <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800">
                          <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                          Date conflict
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {formatDate(ev.filedDate)}
                      {ev.financialYear && (
                        <span className="ml-1.5 text-[11px] text-slate-400">
                          (FY {ev.financialYear}
                          {ev.financialYearSource === 'derived' ? ', derived' : ''})
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{ev.description}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
