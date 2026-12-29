import { Database, RotateCcw, Upload } from 'lucide-react';
import type { DisplayUnit } from '../pipeline/types';
import { DISPLAY_UNIT_LABELS } from '../utils/format';

interface HeaderBarProps {
  companyName: string;
  datasetNote: string | null;
  periodLabel: string | null;
  unit: DisplayUnit;
  onUnitChange: (unit: DisplayUnit) => void;
  sourceLabel: string | null;
  isUploaded: boolean;
  onToggleUpload: () => void;
  isUploadOpen: boolean;
  onResetToSample: () => void;
}

export function HeaderBar({
  companyName,
  datasetNote,
  periodLabel,
  unit,
  onUnitChange,
  sourceLabel,
  isUploaded,
  onToggleUpload,
  isUploadOpen,
  onResetToSample,
}: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
              {companyName}
            </h1>
            {periodLabel && (
              <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                {periodLabel}
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span>Company Filings Story</span>
            {isUploaded && sourceLabel ? (
              <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
                <Database className="h-3 w-3" aria-hidden="true" />
                Saved locally: {sourceLabel}
              </span>
            ) : (
              datasetNote && (
                <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-800">
                  {datasetNote}
                </span>
              )
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span>Unit</span>
            <select
              aria-label="Display financial unit"
              value={unit}
              onChange={(e) => onUnitChange(e.target.value as DisplayUnit)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {(Object.keys(DISPLAY_UNIT_LABELS) as DisplayUnit[]).map((u) => (
                <option key={u} value={u}>
                  {DISPLAY_UNIT_LABELS[u]}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={onToggleUpload}
            aria-expanded={isUploadOpen}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            {isUploadOpen ? 'Hide Upload' : 'Upload JSON'}
          </button>

          {isUploaded && (
            <button
              type="button"
              onClick={onResetToSample}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400/20"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Sample
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
