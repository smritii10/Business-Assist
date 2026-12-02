import React from 'react';
import { CheckCircle2, AlertCircle, Database } from 'lucide-react';

export function StatusBadge({ datasetMeta, mockMode }) {
  if (!datasetMeta) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
        <Database className="w-3.5 h-3.5 text-slate-400" />
        <span>No dataset loaded</span>
        <span className="text-slate-300">|</span>
        <span className={mockMode ? 'text-amber-600' : 'text-emerald-600'}>
          {mockMode ? 'Mock API' : 'Live API'}
        </span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-white text-slate-700 border border-slate-200 shadow-sm max-w-full">
      {datasetMeta.isSample ? (
        <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
      ) : (
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
      )}
      <span className="truncate max-w-[160px] sm:max-w-[220px]" title={datasetMeta.filename}>
        {datasetMeta.filename}
      </span>
      {datasetMeta.isSample && (
        <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold uppercase tracking-wide shrink-0">
          Sample Data
        </span>
      )}
      <span className="hidden sm:inline text-slate-300">|</span>
      <span className="hidden sm:inline text-slate-500 shrink-0">
        ID: <code className="font-mono text-slate-700">{datasetMeta.dataset_id}</code>
      </span>
    </div>
  );
}
