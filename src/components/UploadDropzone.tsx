import { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileJson, Info, Trash2, UploadCloud, X } from 'lucide-react';
import type { UploadLogEntry } from '../pipeline/types';

interface UploadDropzoneProps {
  onFileSelected: (file: File) => void;
  logs: UploadLogEntry[];
  onClearLogs: () => void;
  onClose: () => void;
}

const LOG_STYLES: Record<
  UploadLogEntry['level'],
  { icon: typeof Info; text: string; bg: string }
> = {
  info: { icon: Info, text: 'text-slate-700', bg: 'bg-slate-50 border-slate-200' },
  success: { icon: CheckCircle2, text: 'text-emerald-800', bg: 'bg-emerald-50 border-emerald-200' },
  warning: { icon: AlertCircle, text: 'text-amber-800', bg: 'bg-amber-50 border-amber-200' },
  error: { icon: AlertCircle, text: 'text-rose-800', bg: 'bg-rose-50 border-rose-200' },
};

export function UploadDropzone({
  onFileSelected,
  logs,
  onClearLogs,
  onClose,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (file) {
      onFileSelected(file);
    }
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <section
      aria-label="Upload company filings JSON"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Upload Filings JSON</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Accepts <code className="rounded bg-slate-100 px-1 py-0.5">.json</code> files only.
            Uploaded data is stored locally in your browser (IndexedDB) so it persists across reloads or crashes.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close upload panel"
          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`mt-4 flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${
          isDragging
            ? 'border-indigo-500 bg-indigo-50/70'
            : 'border-slate-300 bg-slate-50 hover:border-slate-400'
        }`}
      >
        <UploadCloud
          className={`h-8 w-8 ${isDragging ? 'text-indigo-600' : 'text-slate-400'}`}
          aria-hidden="true"
        />
        <p className="mt-2 text-sm font-medium text-slate-700">
          Drag and drop a <code>.json</code> file here
        </p>
        <p className="mt-0.5 text-xs text-slate-500">or choose a file from your device</p>

        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          aria-label="Choose JSON file"
          className="sr-only"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 shadow-sm hover:bg-slate-100"
        >
          <FileJson className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          Browse .json file
        </button>
      </div>

      {logs.length > 0 && (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Upload Activity Log
            </h3>
            <button
              type="button"
              onClick={onClearLogs}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Clear log
            </button>
          </div>
          <ul className="max-h-44 space-y-1.5 overflow-y-auto pr-1" role="log" aria-live="polite">
            {logs.map((entry) => {
              const style = LOG_STYLES[entry.level];
              const Icon = style.icon;
              return (
                <li
                  key={entry.id}
                  className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-xs ${style.bg} ${style.text}`}
                >
                  <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <span className="break-words">{entry.message}</span>
                    <span className="ml-2 text-[10px] opacity-70">{entry.timestamp}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
