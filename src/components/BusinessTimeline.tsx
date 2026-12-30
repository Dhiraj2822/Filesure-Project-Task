import {
  AlertTriangle,
  Building2,
  CalendarX2,
  Coins,
  FileCheck2,
  Landmark,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import type { DisplayUnit, FinancialSummary, TimelineResult } from '../pipeline/types';
import { formatDate, formatMoney, formatNumber, formatProfitOrLoss } from '../utils/format';

interface BusinessTimelineProps {
  timeline: TimelineResult;
  financials: FinancialSummary;
  unit: DisplayUnit;
}

interface TimelineRow {
  id: string;
  sortKey: string;
  dateLabel: string;
  title: string;
  detail: string;
  icon: typeof Building2;
  iconBg: string;
  isFlagged?: boolean;
}

/**
 * Builds a concise, natural-language chronological journey combining key business events
 * and important financial milestones, grouping same-day board changes together.
 */
function buildJourneyRows(
  timeline: TimelineResult,
  financials: FinancialSummary,
  unit: DisplayUnit
): TimelineRow[] {
  const rows: TimelineRow[] = [];

  // Group director changes happening on the same date into one readable sentence
  const directorByDate = new Map<string, { joined: string[]; left: string[] }>();

  for (const ev of timeline.events) {
    if (ev.type === 'director_joined' || ev.type === 'director_left') {
      const dateKey = ev.filedDate ?? 'undated';
      const bucket = directorByDate.get(dateKey) ?? { joined: [], left: [] };
      if (ev.type === 'director_joined' && ev.directorName) bucket.joined.push(ev.directorName);
      if (ev.type === 'director_left' && ev.directorName) bucket.left.push(ev.directorName);
      directorByDate.set(dateKey, bucket);
      continue;
    }

    if (ev.type === 'incorporation') {
      const dirs =
        ev.directors.length > 0 ? ` with ${ev.directors.join(' and ')} as initial directors` : '';
      const cap =
        ev.amountInr !== null ? ` and capital of ${formatMoney(ev.amountInr, unit)}` : '';
      rows.push({
        id: ev.id,
        sortKey: ev.filedDate ?? '0000-00-00',
        dateLabel: formatDate(ev.filedDate),
        title: 'Company started',
        detail: `The company was incorporated${dirs}${cap}.`,
        icon: Building2,
        iconBg: 'bg-indigo-100 text-indigo-700',
      });
    } else if (ev.type === 'share_allotment') {
      const shareText =
        ev.shares !== null ? `${formatNumber(ev.shares)} new shares` : 'additional shares';
      const raised = ev.amountInr !== null ? ` and raised ${formatMoney(ev.amountInr, unit)}` : '';
      rows.push({
        id: ev.id,
        sortKey: ev.filedDate ?? '9999-99-99',
        dateLabel: formatDate(ev.filedDate),
        title: 'Additional shares issued',
        detail: `The company allotted ${shareText}${raised}.`,
        icon: Coins,
        iconBg: 'bg-sky-100 text-sky-700',
      });
    } else if (ev.type === 'loan_registered') {
      const amt = ev.amountInr !== null ? formatMoney(ev.amountInr, unit) : 'an unlisted amount';
      rows.push({
        id: ev.id,
        sortKey: ev.filedDate ?? '9999-99-99',
        dateLabel: formatDate(ev.filedDate),
        title: 'Loan registered',
        detail: `A loan of ${amt} was registered with ${ev.lender ?? 'an unnamed lender'}.`,
        icon: Landmark,
        iconBg: 'bg-slate-200 text-slate-700',
        isFlagged: ev.hasChronologyConflict,
      });
    } else if (ev.type === 'loan_repaid') {
      const amt = ev.amountInr !== null ? formatMoney(ev.amountInr, unit) : 'an unlisted amount';
      const base = `A repayment of ${amt} to ${ev.lender ?? 'an unnamed lender'} was recorded.`;
      rows.push({
        id: ev.id,
        sortKey: ev.filedDate ?? '9999-99-99',
        dateLabel: formatDate(ev.filedDate),
        title: 'Loan repaid',
        detail: ev.hasChronologyConflict
          ? `${base} Its date is earlier than the loan registration date and should be checked.`
          : base,
        icon: Landmark,
        iconBg: ev.hasChronologyConflict
          ? 'bg-rose-100 text-rose-700'
          : 'bg-teal-100 text-teal-700',
        isFlagged: ev.hasChronologyConflict,
      });
    } else if (ev.type === 'annual_return') {
      const sh =
        ev.shareholders !== null
          ? `, recording ${formatNumber(ev.shareholders)} shareholder${ev.shareholders === 1 ? '' : 's'}`
          : '';
      rows.push({
        id: ev.id,
        sortKey: ev.filedDate ?? '9999-99-99',
        dateLabel: formatDate(ev.filedDate),
        title: `Annual return filed (FY ${ev.financialYear ?? 'unknown'})`,
        detail: `Annual compliance return was filed for FY ${ev.financialYear ?? 'unknown'}${sh}.`,
        icon: FileCheck2,
        iconBg: 'bg-violet-100 text-violet-700',
      });
    }
  }

  for (const [dateKey, change] of directorByDate.entries()) {
    let sentence = '';
    if (change.left.length > 0 && change.joined.length > 0) {
      sentence = `${change.left.join(', ')} stepped down and ${change.joined.join(', ')} joined the board on the same day.`;
    } else if (change.left.length > 0) {
      sentence = `${change.left.join(', ')} stepped down from the board.`;
    } else if (change.joined.length > 0) {
      sentence = `${change.joined.join(', ')} joined the board as a director.`;
    }
    rows.push({
      id: `dir-${dateKey}`,
      sortKey: dateKey === 'undated' ? '9999-99-99' : dateKey,
      dateLabel: dateKey === 'undated' ? 'Date unavailable' : formatDate(dateKey),
      title: 'Leadership change',
      detail: sentence,
      icon: UserCheck,
      iconBg: 'bg-emerald-100 text-emerald-700',
    });
  }

  // Add key financial milestones in natural single-sentence language
  for (let i = 0; i < financials.years.length; i++) {
    const y = financials.years[i]!;
    if (y.isMissing) {
      rows.push({
        id: `fin-gap-${y.financialYear}`,
        sortKey: `${y.startYear + 1}-03-31`,
        dateLabel: `FY ${y.financialYear}`,
        title: 'Missing accounts',
        detail: `No financial accounts were found for FY ${y.financialYear}, leaving a gap in the reported history.`,
        icon: CalendarX2,
        iconBg: 'bg-amber-100 text-amber-800',
        isFlagged: true,
      });
      continue;
    }

    const revText = formatMoney(y.revenueInr, unit);
    const pl = formatProfitOrLoss(y.profitInr, unit);

    if (i === 0) {
      const partialNote = y.isPartialYear ? ' (a partial first year)' : '';
      rows.push({
        id: `fin-first-${y.financialYear}`,
        sortKey: y.filing?.filedDate ?? `${y.startYear + 1}-03-31`,
        dateLabel: `FY ${y.financialYear}`,
        title: pl.kind === 'loss' ? 'First reported accounts (loss)' : 'First reported accounts',
        detail: `The company filed its first accounts for FY ${y.financialYear}${partialNote}, showing revenue of ${revText} and a ${pl.combined.toLowerCase()}.`,
        icon: pl.kind === 'loss' ? TrendingDown : TrendingUp,
        iconBg: pl.kind === 'loss' ? 'bg-rose-100 text-rose-700' : 'bg-teal-100 text-teal-700',
      });
    } else if (y.profitChange.type === 'turnaround') {
      rows.push({
        id: `fin-turn-${y.financialYear}`,
        sortKey: y.filing?.filedDate ?? `${y.startYear + 1}-03-31`,
        dateLabel: `FY ${y.financialYear}`,
        title: 'Returned to profit',
        detail: `After the prior year’s loss, the company returned to profit in FY ${y.financialYear} with revenue of ${revText} and a ${pl.combined.toLowerCase()}.`,
        icon: TrendingUp,
        iconBg: 'bg-teal-100 text-teal-700',
      });
    } else if (y.profitChange.type === 'swing-to-loss') {
      rows.push({
        id: `fin-loss-${y.financialYear}`,
        sortKey: y.filing?.filedDate ?? `${y.startYear + 1}-03-31`,
        dateLabel: `FY ${y.financialYear}`,
        title: 'Reported a loss',
        detail: `Following a profitable prior year, the company reported a ${pl.combined.toLowerCase()} on revenue of ${revText} in FY ${y.financialYear}.`,
        icon: TrendingDown,
        iconBg: 'bg-rose-100 text-rose-700',
      });
    }

    if (y.revision) {
      const origId = y.revision.original.id ?? 'original';
      const revId = y.revision.revised.id ?? 'revised';
      rows.push({
        id: `fin-rev-${y.financialYear}`,
        sortKey: y.revision.revised.filedDate ?? `${y.startYear + 1}-12-31`,
        dateLabel: `FY ${y.financialYear}`,
        title: `Revised accounts filed (${origId} → ${revId})`,
        detail: `The company filed revised accounts (${revId}) showing revenue of ${revText} and a ${pl.combined.toLowerCase()}. These figures are used in the current view, while the original filing (${origId}) remains available for audit.`,
        icon: FileCheck2,
        iconBg: 'bg-sky-100 text-sky-700',
      });
    }
  }

  rows.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  return rows;
}

export function BusinessTimeline({ timeline, financials, unit }: BusinessTimelineProps) {
  const rows = buildJourneyRows(timeline, financials, unit);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-2 border-b border-slate-200 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Company Journey</h2>
          <p className="text-xs text-slate-500">Key business and financial milestones in order.</p>
        </div>

        {timeline.currentDirectors.length > 0 && (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
            <Users className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
            <span>
              Directors: <strong>{timeline.currentDirectors.join(', ')}</strong>
            </span>
          </span>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">
          No company events were found in this file.
        </p>
      ) : (
        <ol className="mt-3 divide-y divide-slate-100">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <li key={row.id} className="flex items-start gap-3 py-2.5">
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${row.iconBg}`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <span className="inline-flex flex-wrap items-center gap-1.5 text-sm font-medium text-slate-900">
                      {row.title}
                      {row.isFlagged && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800">
                          <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                          Needs check
                        </span>
                      )}
                    </span>
                    <span className="text-xs text-slate-500">{row.dateLabel}</span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{row.detail}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
