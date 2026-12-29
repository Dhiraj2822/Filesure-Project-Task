import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle } from 'lucide-react';
import type { AnomalyItem, DisplayUnit, FinancialSummary } from '../pipeline/types';
import {
  DISPLAY_UNIT_SHORT,
  formatMoney,
  toDisplayValue,
} from '../utils/format';

interface FinancialChartsProps {
  financials: FinancialSummary;
  anomalies: AnomalyItem[];
  yearNotes: Record<string, string>;
  unit: DisplayUnit;
}

interface ChartDatum {
  fy: string;
  revenue: number | null;
  profit: number | null;
  revenueInr: number | null;
  profitInr: number | null;
  isMissing: boolean;
  hasUnitFlag: boolean;
  isPartial: boolean;
}

function formatAxisTick(value: number, unit: DisplayUnit): string {
  if (unit === 'rupees') {
    return new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(
      value
    );
  }
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(value);
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartDatum }>;
  unit: DisplayUnit;
  mode: 'revenue' | 'profit';
}

function ChartTooltip({ active, payload, unit, mode }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]!.payload;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-slate-900">FY {row.fy}</p>
      {row.isMissing ? (
        <p className="mt-1 text-amber-700">No Accounts filing recorded (missing year).</p>
      ) : (
        <>
          <p className="mt-1 text-slate-700">
            {mode === 'revenue' ? 'Reported Revenue: ' : 'Reported Profit: '}
            <span className="font-semibold">
              {formatMoney(mode === 'revenue' ? row.revenueInr : row.profitInr, unit)}
            </span>
          </p>
          {row.hasUnitFlag && (
            <p className="mt-1 flex items-center gap-1 font-medium text-rose-700">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              Suspected unit mismatch — reported value preserved
            </p>
          )}
          {row.isPartial && (
            <p className="mt-0.5 text-slate-500">Partial year (mid-year incorporation)</p>
          )}
        </>
      )}
    </div>
  );
}

export function FinancialCharts({
  financials,
  anomalies,
  yearNotes,
  unit,
}: FinancialChartsProps) {
  const unitFlaggedYears = new Set(
    anomalies
      .filter((a) => a.category === 'suspected-unit-error' && a.financialYear)
      .map((a) => a.financialYear!)
  );

  if (financials.years.length === 0) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Financial Performance</h2>
        <p className="mt-1 text-sm text-slate-500">
          No Accounts filings are present in this dataset, so revenue and profit charts cannot be displayed.
        </p>
      </section>
    );
  }

  const chartData: ChartDatum[] = financials.years.map((y) => ({
    fy: y.financialYear,
    revenue: y.revenueInr !== null ? toDisplayValue(y.revenueInr, unit) : null,
    profit: y.profitInr !== null ? toDisplayValue(y.profitInr, unit) : null,
    revenueInr: y.revenueInr,
    profitInr: y.profitInr,
    isMissing: y.isMissing,
    hasUnitFlag: unitFlaggedYears.has(y.financialYear),
    isPartial: y.isPartialYear,
  }));

  const unitTag = DISPLAY_UNIT_SHORT[unit];

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Revenue Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Reported Revenue by Year ({unitTag})
              </h2>
              <p className="text-xs text-slate-500">
                Missing years are left blank. Flagged anomalies remain at reported values.
              </p>
            </div>
            {unitFlaggedYears.size > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                Unit check flagged
              </span>
            )}
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="fy"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatAxisTick(v, unit)}
                  width={54}
                />
                <Tooltip content={<ChartTooltip unit={unit} mode="revenue" />} />
                <Bar dataKey="revenue" radius={[4, 4, 0, 0]} maxBarSize={42}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.fy}
                      fill={entry.hasUnitFlag ? '#e11d48' : '#334155'}
                      fillOpacity={entry.isPartial ? 0.72 : 1}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-700" /> Reported revenue
            </span>
            {unitFlaggedYears.size > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" /> Suspected unit mismatch
              </span>
            )}
            {financials.missingYears.length > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-amber-500 bg-amber-50" />
                Missing FY ({financials.missingYears.join(', ')})
              </span>
            )}
          </div>
        </div>

        {/* Profit / Loss Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Reported Profit / Loss by Year ({unitTag})
            </h2>
            <p className="text-xs text-slate-500">
              Bars below zero represent reported net losses (valid business results).
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="fy"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatAxisTick(v, unit)}
                  width={54}
                />
                <ReferenceLine y={0} stroke="#64748b" strokeWidth={1} />
                <Tooltip content={<ChartTooltip unit={unit} mode="profit" />} />
                <Bar dataKey="profit" radius={[4, 4, 4, 4]} maxBarSize={42}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.fy}
                      fill={
                        entry.hasUnitFlag
                          ? '#d97706'
                          : (entry.profit ?? 0) < 0
                            ? '#e11d48'
                            : '#0d9488'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-teal-600" /> Profit
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" /> Net loss
            </span>
            {unitFlaggedYears.size > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-600" /> Suspected unit mismatch
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Year-by-year table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-4 py-3 sm:px-5">
          <h3 className="text-sm font-semibold text-slate-900">Year-by-Year Financial Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-4 py-2.5">FY</th>
                <th className="whitespace-nowrap px-4 py-2.5">Revenue</th>
                <th className="whitespace-nowrap px-4 py-2.5">Rev. Change</th>
                <th className="whitespace-nowrap px-4 py-2.5">Profit / Loss</th>
                <th className="whitespace-nowrap px-4 py-2.5">Margin</th>
                <th className="whitespace-nowrap px-4 py-2.5">Source Unit</th>
                <th className="px-4 py-2.5">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {financials.years.map((y) => {
                const flagged = unitFlaggedYears.has(y.financialYear);
                return (
                  <tr
                    key={y.financialYear}
                    className={
                      y.isMissing
                        ? 'bg-amber-50/50'
                        : flagged
                          ? 'bg-rose-50/40'
                          : 'hover:bg-slate-50/70'
                    }
                  >
                    <td className="whitespace-nowrap px-4 py-2.5 font-semibold text-slate-900">
                      {y.financialYear}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      {y.isMissing ? (
                        <span className="font-medium text-amber-800">Missing</span>
                      ) : (
                        formatMoney(y.revenueInr, unit)
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-600">
                      {y.isMissing ? '—' : y.revenueChange.label}
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-2.5 font-medium ${
                        y.profitInr !== null && y.profitInr < 0
                          ? 'text-rose-700'
                          : y.isMissing
                            ? 'text-amber-800'
                            : 'text-emerald-700'
                      }`}
                    >
                      {y.isMissing ? 'Missing' : formatMoney(y.profitInr, unit)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-600">
                      {y.netMarginPercent !== null ? `${y.netMarginPercent.toFixed(1)}%` : '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 capitalize text-slate-600">
                      {y.filing?.rawUnit ?? '—'}
                    </td>
                    <td className="min-w-[200px] px-4 py-2.5 text-slate-600">
                      {flagged && (
                        <span className="mr-1.5 inline-flex items-center gap-0.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800">
                          <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                          Check unit
                        </span>
                      )}
                      {yearNotes[y.financialYear] ?? ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
