import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, UploadCloud, X } from 'lucide-react';
import defaultFilings from '../filings.json';
import { BusinessTimeline } from './components/BusinessTimeline';
import { DataQualityPanel } from './components/DataQualityPanel';
import { FinancialCharts } from './components/FinancialCharts';
import { HeaderBar } from './components/HeaderBar';
import { StorySummary } from './components/StorySummary';
import { processJsonString, processParsedJson } from './pipeline';
import type { DisplayUnit, LogLevel, UploadLogEntry } from './pipeline/types';
import { validateJsonFile } from './pipeline/validate';
import {
  clearUploadedDataset,
  loadUploadedDataset,
  saveUploadedDataset,
} from './storage/indexedDb';

const DEFAULT_FILE_NAME = 'filings.json';
const FALLBACK_FILE_NAME = 'Unnamed file';

function makeLog(level: LogLevel, message: string): UploadLogEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    level,
    message,
  };
}

const NOTICE_STYLE: Record<LogLevel, { bg: string; icon: typeof Info }> = {
  info: { bg: 'border-slate-200 bg-white text-slate-700', icon: Info },
  success: { bg: 'border-emerald-200 bg-emerald-50 text-emerald-800', icon: CheckCircle2 },
  warning: { bg: 'border-amber-200 bg-amber-50 text-amber-800', icon: AlertCircle },
  error: { bg: 'border-rose-200 bg-rose-50 text-rose-800', icon: AlertCircle },
};

export default function App() {
  const [unit, setUnit] = useState<DisplayUnit>('lakhs');
  const [uploadedRawJson, setUploadedRawJson] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [notice, setNotice] = useState<UploadLogEntry | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isRestoring, setIsRestoring] = useState(true);
  const dragDepthRef = useRef(0);

  const showNotice = useCallback((level: LogLevel, message: string) => {
    setNotice(makeLog(level, message));
  }, []);

  // Restore persisted upload from IndexedDB on initial load
  useEffect(() => {
    let active = true;
    loadUploadedDataset().then((stored) => {
      if (!active) return;
      if (stored) {
        const parsed = processJsonString(stored.rawJson, 'lakhs');
        if (parsed.ingestion.ok) {
          setUploadedRawJson(stored.rawJson);
          setUploadedFileName(stored.fileName || FALLBACK_FILE_NAME);
        } else {
          showNotice(
            'warning',
            `Stored file "${stored.fileName || FALLBACK_FILE_NAME}" could not be read; reverted to "${DEFAULT_FILE_NAME}".`
          );
        }
      }
      setIsRestoring(false);
    });
    return () => {
      active = false;
    };
  }, [showNotice]);

  const data = useMemo(() => {
    if (uploadedRawJson !== null) {
      return processJsonString(uploadedRawJson, unit);
    }
    return processParsedJson(defaultFilings, unit);
  }, [uploadedRawJson, unit]);

  const activeFileName = useMemo(() => {
    if (uploadedRawJson !== null) {
      return uploadedFileName && uploadedFileName.trim().length > 0
        ? uploadedFileName.trim()
        : FALLBACK_FILE_NAME;
    }
    return DEFAULT_FILE_NAME;
  }, [uploadedRawJson, uploadedFileName]);

  const datasetKey = `${activeFileName}::${data.ingestion.companyName}::${data.normalizedCount}`;

  const periodLabel = useMemo(() => {
    const first = data.financials.firstYear;
    const latest = data.financials.latestYear;
    if (first && latest) {
      return first.financialYear === latest.financialYear
        ? `FY ${first.financialYear}`
        : `FY ${first.financialYear} – FY ${latest.financialYear}`;
    }
    return null;
  }, [data.financials.firstYear, data.financials.latestYear]);

  const handleFileSelected = useCallback(
    async (file: File) => {
      const fileCheck = validateJsonFile(file);
      if (!fileCheck.valid) {
        showNotice(
          'error',
          fileCheck.error ?? 'Only .json filings files are allowed for now.'
        );
        return;
      }

      const fileName = file.name.trim() || FALLBACK_FILE_NAME;

      let text: string;
      try {
        text = await file.text();
      } catch {
        showNotice(
          'error',
          `We couldn't open "${fileName}". Please try choosing the file again.`
        );
        return;
      }

      const processed = processJsonString(text, unit);
      if (!processed.ingestion.ok) {
        showNotice(
          'error',
          `Couldn't open "${fileName}". ${processed.ingestion.fatalError ?? 'Please upload a valid company filings (.json) file.'}`
        );
        return;
      }

      setUploadedRawJson(text);
      setUploadedFileName(fileName);

      const saved = await saveUploadedDataset({
        fileName,
        rawJson: text,
        companyName: processed.ingestion.companyName,
        recordCount: processed.ingestion.filings.length,
        uploadedAt: new Date().toISOString(),
      });

      if (saved.ok) {
        showNotice(
          'success',
          `Opened "${fileName}" (${processed.ingestion.filings.length} filings). Saved in this browser so it stays after refresh.`
        );
      } else {
        showNotice(
          'warning',
          `Opened "${fileName}", though it may not stay saved after refreshing in this browser.`
        );
      }
    },
    [showNotice, unit]
  );

  const handleResetToDefault = useCallback(async () => {
    await clearUploadedDataset();
    setUploadedRawJson(null);
    setUploadedFileName(null);
    showNotice('info', `Switched back to "${DEFAULT_FILE_NAME}".`);
  }, [showNotice]);

  // Allow 1-step drag-and-drop anywhere on the dashboard window
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileSelected(file);
    }
  };

  return (
    <div
      className="relative min-h-screen bg-slate-50 text-slate-900"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Drag-and-drop overlay (only visible while dragging a file over the page) */}
      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/35 backdrop-blur-[2px]">
          <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-indigo-400 bg-white px-8 py-7 text-center shadow-xl">
            <UploadCloud className="h-10 w-10 text-indigo-600" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-slate-900">
              Drop your filings file to open it
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Only .json files are allowed for now</p>
          </div>
        </div>
      )}

      <HeaderBar
        companyName={data.ingestion.companyName}
        periodLabel={periodLabel}
        fileName={activeFileName}
        unit={unit}
        onUnitChange={setUnit}
        isCustomFile={uploadedRawJson !== null}
        onFileSelected={handleFileSelected}
        onResetToDefault={handleResetToDefault}
      />

      <main className="mx-auto max-w-6xl space-y-4 px-3 py-4 sm:space-y-5 sm:px-6 sm:py-6">
        {/* Inline dismissible upload feedback banner */}
        {notice && (() => {
          const style = NOTICE_STYLE[notice.level];
          const Icon = style.icon;
          return (
            <div
              role="status"
              aria-live="polite"
              className={`flex items-start justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs shadow-sm ${style.bg}`}
            >
              <div className="flex items-start gap-2">
                <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="break-words">{notice.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss message"
                className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })()}

        {isRestoring ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
            Loading company filings...
          </div>
        ) : !data.ingestion.ok ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
              Unable to open this file
            </div>
            <p className="mt-1">{data.ingestion.fatalError}</p>
          </div>
        ) : (
          <>
            <StorySummary
              narrative={data.narrative}
              financials={data.financials}
              anomalies={data.anomalies}
              unit={unit}
              onOpenIssues={() => {
                const el = document.getElementById('things-to-check');
                el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />

            <FinancialCharts
              key={`charts-${datasetKey}`}
              financials={data.financials}
              anomalies={data.anomalies}
              yearNotes={data.narrative.yearNotes}
              unit={unit}
            />

            <BusinessTimeline
              key={`timeline-${datasetKey}`}
              timeline={data.timeline}
              financials={data.financials}
              unit={unit}
            />

            <DataQualityPanel
              key={`quality-${datasetKey}`}
              anomalies={data.anomalies}
              lineage={data.deduplication.lineage}
              revisions={data.deduplication.revisions}
              unit={unit}
            />
          </>
        )}
      </main>
    </div>
  );
}
