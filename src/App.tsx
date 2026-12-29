import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import sampleFilings from '../filings.json';
import { BusinessTimeline } from './components/BusinessTimeline';
import { DataQualityPanel } from './components/DataQualityPanel';
import { FinancialCharts } from './components/FinancialCharts';
import { HeaderBar } from './components/HeaderBar';
import { StorySummary } from './components/StorySummary';
import { UploadDropzone } from './components/UploadDropzone';
import { processJsonString, processParsedJson } from './pipeline';
import type { DisplayUnit, LogLevel, UploadLogEntry } from './pipeline/types';
import { validateJsonFile } from './pipeline/validate';
import {
  clearUploadedDataset,
  loadUploadedDataset,
  saveUploadedDataset,
} from './storage/indexedDb';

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

export default function App() {
  const [unit, setUnit] = useState<DisplayUnit>('lakhs');
  const [uploadedRawJson, setUploadedRawJson] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [logs, setLogs] = useState<UploadLogEntry[]>([]);
  const [isRestoring, setIsRestoring] = useState(true);

  const appendLog = useCallback((level: LogLevel, message: string) => {
    setLogs((prev) => [makeLog(level, message), ...prev].slice(0, 25));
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
          setUploadedFileName(stored.fileName);
          appendLog(
            'info',
            `Restored "${stored.fileName}" (${stored.recordCount} records) from local browser storage.`
          );
        } else {
          appendLog(
            'warning',
            `Stored file "${stored.fileName}" could not be parsed; reverted to bundled sample data.`
          );
        }
      }
      setIsRestoring(false);
    });
    return () => {
      active = false;
    };
  }, [appendLog]);

  const data = useMemo(() => {
    if (uploadedRawJson !== null) {
      return processJsonString(uploadedRawJson, unit);
    }
    return processParsedJson(sampleFilings, unit);
  }, [uploadedRawJson, unit]);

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
        appendLog('error', fileCheck.error ?? 'Only .json files are allowed.');
        setIsUploadOpen(true);
        return;
      }

      appendLog('info', `Reading "${file.name}"...`);

      let text: string;
      try {
        text = await file.text();
      } catch {
        appendLog('error', `Failed to read "${file.name}". Please try selecting the file again.`);
        return;
      }

      const processed = processJsonString(text, unit);
      if (!processed.ingestion.ok) {
        appendLog(
          'error',
          `Validation failed for "${file.name}": ${processed.ingestion.fatalError ?? 'Invalid dataset.'}`
        );
        return;
      }

      setUploadedRawJson(text);
      setUploadedFileName(file.name);

      const saved = await saveUploadedDataset({
        fileName: file.name,
        rawJson: text,
        companyName: processed.ingestion.companyName,
        recordCount: processed.ingestion.filings.length,
        uploadedAt: new Date().toISOString(),
      });

      if (saved.ok) {
        appendLog(
          'success',
          `Loaded "${file.name}" (${processed.ingestion.filings.length} records) and saved to IndexedDB for crash/reload recovery.`
        );
      } else {
        appendLog(
          'warning',
          `Loaded "${file.name}", but local IndexedDB backup failed: ${saved.error ?? 'unavailable'}.`
        );
      }

      if (processed.ingestion.issues.length > 0) {
        appendLog(
          'warning',
          `${processed.ingestion.issues.length} schema notice(s) found — see Data Quality report below.`
        );
      }
    },
    [appendLog, unit]
  );

  const handleResetToSample = useCallback(async () => {
    await clearUploadedDataset();
    setUploadedRawJson(null);
    setUploadedFileName(null);
    appendLog('info', 'Reset to bundled sample dataset (Tarangini Packaging Private Limited).');
  }, [appendLog]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <HeaderBar
        companyName={data.ingestion.companyName}
        datasetNote={data.ingestion.datasetNote}
        periodLabel={periodLabel}
        unit={unit}
        onUnitChange={setUnit}
        sourceLabel={uploadedFileName}
        isUploaded={uploadedRawJson !== null}
        isUploadOpen={isUploadOpen}
        onToggleUpload={() => setIsUploadOpen((prev) => !prev)}
        onResetToSample={handleResetToSample}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {isUploadOpen && (
          <UploadDropzone
            onFileSelected={handleFileSelected}
            logs={logs}
            onClearLogs={() => setLogs([])}
            onClose={() => setIsUploadOpen(false)}
          />
        )}

        {isRestoring ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
            Checking local storage for saved filings...
          </div>
        ) : !data.ingestion.ok ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
              Unable to render dataset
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
            />

            <FinancialCharts
              financials={data.financials}
              anomalies={data.anomalies}
              yearNotes={data.narrative.yearNotes}
              unit={unit}
            />

            <BusinessTimeline timeline={data.timeline} />

            <DataQualityPanel
              anomalies={data.anomalies}
              lineage={data.deduplication.lineage}
              unit={unit}
            />
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        Deterministic client-side analysis · Original filings preserved verbatim · Zero external API calls
      </footer>
    </div>
  );
}
