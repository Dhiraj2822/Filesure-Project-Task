import { useState } from 'react';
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
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import type { AnomalyItem, DisplayUnit, FinancialSummary } from '../pipeline/types';
import {
  DISPLAY_UNIT_SHORT,
  formatMoney,
  formatProfitOrLoss,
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
  activeRow: ChartDatum | null;
  unit: DisplayUnit;
  mode: 'revenue' | 'profit';
}

function ChartTooltip({ active, activeRow, unit, mode }: CustomTooltipProps) {
  if (!active || !activeRow || activeRow.isMissing) return null;

  const pl = formatProfitOrLoss(activeRow.profitInr, unit);

  return (
    <div className="pointer-events-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-slate-900">FY {activeRow.fy}</p>
      {mode === 'revenue' ? (
        <p className="mt-1 text-slate-700">
          Revenue: <span className="font-semibold">{formatMoney(activeRow.revenueInr, unit)}</span>
        </p>
      ) : (
        <p className="mt-1 text-slate-700">
          {pl.label}:{' '}
          <span className={`font-semibold ${pl.kind === 'loss' ? 'text-rose-700' : 'text-teal-700'}`}>
            {pl.amount}
          </span>
        </p>
      )}
      {activeRow.hasUnitFlag && (
        <p className="mt-1 flex items-center gap-1 font-medium text-rose-700">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          Check financial units
        </p>
      )}
      {activeRow.isPartial && (
        <p className="mt-0.5 text-slate-500">Partial first year</p>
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
  const [hoveredRevenueFy, setHoveredRevenueFy] = useState<string | null>(null);
  const [hoveredProfitFy, setHoveredProfitFy] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);

  const unitFlaggedYears = new Set(
    anomalies
      .filter((a) => a.category === 'suspected-unit-error' && a.financialYear)
      .map((a) => a.financialYear!)
  );

  if (financials.years.length === 0) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">Financial Performance</h2>
        <p className="mt-1 text-xs text-slate-500">
          No reported accounts were found in this file, so charts cannot be shown yet.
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
  const hoveredRevenueRow = hoveredRevenueFy
    ? chartData.find((d) => d.fy === hoveredRevenueFy) ?? null
    : null;
  const hoveredProfitRow = hoveredProfitFy
    ? chartData.find((d) => d.fy === hoveredProfitFy) ?? null
    : null;

  return (
    <section className="space-y-3">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4">
        {/* Revenue Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-2.5 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Revenue by Year ({unitTag})
              </h2>
              <p className="text-xs text-slate-500">
                Missing years are left blank instead of zero.
              </p>
            </div>
            {unitFlaggedYears.size > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                Check units
              </span>
            )}
          </div>
          <div className="h-56 w-full sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 6, left: -4, bottom: 2 }}
                onMouseLeave={() => setHoveredRevenueFy(null)}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="fy"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatAxisTick(v, unit)}
                  width={50}
                />
                <Tooltip
                  cursor={false}
                  content={
                    <ChartTooltip
                      active={hoveredRevenueRow !== null}
                      activeRow={hoveredRevenueRow}
                      unit={unit}
                      mode="revenue"
                    />
                  }
                />
                <Bar
                  dataKey="revenue"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={40}
                  isAnimationActive={false}
                  onMouseLeave={() => setHoveredRevenueFy(null)}
                >
                  {chartData.map((entry) => {
                    const isHovered = hoveredRevenueFy === entry.fy;
                    const hasOtherHover = hoveredRevenueFy !== null && !isHovered;
                    const baseFill = entry.hasUnitFlag ? '#e11d48' : '#334155';
                    const baseOpacity = entry.isPartial ? 0.72 : 1;
                    return (
                      <Cell
                        key={entry.fy}
                        fill={baseFill}
                        fillOpacity={hasOtherHover ? baseOpacity * 0.45 : baseOpacity}
                        stroke={isHovered ? '#0f172a' : 'none'}
                        strokeWidth={isHovered ? 1.5 : 0}
                        className={entry.isMissing ? undefined : 'cursor-pointer'}
                        onMouseEnter={() => {
                          if (!entry.isMissing) setHoveredRevenueFy(entry.fy);
                        }}
                        onMouseLeave={() => setHoveredRevenueFy(null)}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-700" /> Revenue
            </span>
            {unitFlaggedYears.size > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" /> Unusual figure (check units)
              </span>
            )}
            {financials.missingYears.length > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-amber-500 bg-amber-50" />
                Missing: FY {financials.missingYears.join(', ')}
              </span>
            )}
          </div>
        </div>

        {/* Profit / Loss Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-2.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Profit & Loss by Year ({unitTag})
            </h2>
            <p className="text-xs text-slate-500">
              Bars below zero show a loss for that year.
            </p>
          </div>
          <div className="h-56 w-full sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 6, left: -4, bottom: 2 }}
                onMouseLeave={() => setHoveredProfitFy(null)}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="fy"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatAxisTick(v, unit)}
                  width={50}
                />
                <ReferenceLine y={0} stroke="#64748b" strokeWidth={1} />
                <Tooltip
                  cursor={false}
                  content={
                    <ChartTooltip
                      active={hoveredProfitRow !== null}
                      activeRow={hoveredProfitRow}
                      unit={unit}
                      mode="profit"
                    />
                  }
                />
                <Bar
                  dataKey="profit"
                  radius={[4, 4, 4, 4]}
                  maxBarSize={40}
                  isAnimationActive={false}
                  onMouseLeave={() => setHoveredProfitFy(null)}
                >
                  {chartData.map((entry) => {
                    const isHovered = hoveredProfitFy === entry.fy;
                    const hasOtherHover = hoveredProfitFy !== null && !isHovered;
                    const baseFill = entry.hasUnitFlag
                      ? '#d97706'
                      : (entry.profit ?? 0) < 0
                        ? '#e11d48'
                        : '#0d9488';
                    return (
                      <Cell
                        key={entry.fy}
                        fill={baseFill}
                        fillOpacity={hasOtherHover ? 0.45 : 1}
                        stroke={isHovered ? '#0f172a' : 'none'}
                        strokeWidth={isHovered ? 1.5 : 0}
                        className={entry.isMissing ? undefined : 'cursor-pointer'}
                        onMouseEnter={() => {
                          if (!entry.isMissing) setHoveredProfitFy(entry.fy);
                        }}
                        onMouseLeave={() => setHoveredProfitFy(null)}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-teal-600" /> Profit
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" /> Loss
            </span>
            {unitFlaggedYears.size > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-600" /> Unusual figure (check units)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Year-by-Year Numbers Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <button
          type="button"
          onClick={() => setShowTable((prev) => !prev)}
          aria-expanded={showTable}
          className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 sm:px-5"
        >
          <span>{showTable ? 'Hide' : 'View'} year-by-year numbers</span>
          {showTable ? (
            <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
          )}
        </button>

        {showTable && (
          <div className="overflow-x-auto border-t border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-4 py-2.5">FY</th>
                  <th className="whitespace-nowrap px-4 py-2.5">Revenue</th>
                  <th className="whitespace-nowrap px-4 py-2.5">Change</th>
                  <th className="whitespace-nowrap px-4 py-2.5">Profit / Loss</th>
                  <th className="whitespace-nowrap px-4 py-2.5">Source Unit</th>
                  <th className="px-4 py-2.5">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {financials.years.map((y) => {
                  const flagged = unitFlaggedYears.has(y.financialYear);
                  const priorUnreliable = Boolean(
                    y.revenueChange.previousFinancialYear &&
                      unitFlaggedYears.has(y.revenueChange.previousFinancialYear)
                  );
                  const pl = formatProfitOrLoss(y.profitInr, unit);
                  const changeText = y.isMissing
                    ? '—'
                    : priorUnreliable
                      ? 'Unreliable (check prior year)'
                      : y.revenueChange.label;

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
                      <td
                        className={`whitespace-nowrap px-4 py-2.5 ${
                          priorUnreliable ? 'font-medium text-amber-700' : 'text-slate-600'
                        }`}
                      >
                        {changeText}
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-2.5 font-medium ${
                          pl.kind === 'loss'
                            ? 'text-rose-700'
                            : y.isMissing
                              ? 'text-amber-800'
                              : 'text-emerald-700'
                        }`}
                      >
                        {y.isMissing ? 'Missing' : pl.combined}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 capitalize text-slate-600">
                        {y.filing?.rawUnit ?? '—'}
                      </td>
                      <td className="min-w-[180px] px-4 py-2.5 text-slate-600">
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
        )}
      </div>
    </section>
  );
}
