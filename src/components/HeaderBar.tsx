import { useRef } from 'react';
import { FileJson, RotateCcw, Upload } from 'lucide-react';
import type { DisplayUnit } from '../pipeline/types';
import { DISPLAY_UNIT_LABELS } from '../utils/format';

interface HeaderBarProps {
  companyName: string;
  periodLabel: string | null;
  fileName: string;
  unit: DisplayUnit;
  onUnitChange: (unit: DisplayUnit) => void;
  isCustomFile: boolean;
  onFileSelected: (file: File) => void;
  onResetToDefault: () => void;
}

export function HeaderBar({
  companyName,
  periodLabel,
  fileName,
  unit,
  onUnitChange,
  isCustomFile,
  onFileSelected,
  onResetToDefault,
}: HeaderBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-words text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
              {companyName}
            </h1>
            {periodLabel && (
              <span className="inline-flex shrink-0 items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                {periodLabel}
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex max-w-full items-center gap-1 font-mono text-[11px] text-slate-600">
              <FileJson className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="truncate">{fileName}</span>
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-start gap-2 sm:gap-3">
          <label className="flex h-8 items-center gap-2 text-xs font-medium text-slate-600">
            <span>Unit</span>
            <select
              aria-label="Display financial unit"
              value={unit}
              onChange={(e) => onUnitChange(e.target.value as DisplayUnit)}
              className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {(Object.keys(DISPLAY_UNIT_LABELS) as DisplayUnit[]).map((u) => (
                <option key={u} value={u}>
                  {DISPLAY_UNIT_LABELS[u]}
                </option>
              ))}
            </select>
          </label>

          {/* 1-step direct file picker */}
          <div className="flex flex-col items-start">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              aria-label="Upload filings file (.json only)"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onFileSelected(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 text-xs font-medium text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
            >
              <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Upload Filings
            </button>
            <span className="mt-1 whitespace-nowrap text-[10px] leading-tight text-slate-500">
              Only .json files allowed for now
            </span>
          </div>

          {isCustomFile && (
            <button
              type="button"
              onClick={onResetToDefault}
              title="Reset to default filings file"
              className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400/20"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
