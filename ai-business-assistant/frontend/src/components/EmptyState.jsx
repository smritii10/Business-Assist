import React from 'react';
import { FileSpreadsheet, Upload, Sparkles } from 'lucide-react';

export function EmptyState({
  title = 'No business dataset loaded yet',
  description = 'Upload your sales, expense, revenue, or inventory CSV/Excel file to generate automatic KPIs, charts, and AI insights.',
  onUploadClick,
  onLoadSampleClick,
  loadingSample = false,
}) {
  return (
    <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 sm:p-12 text-center max-w-2xl mx-auto my-6 shadow-card">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
        <FileSpreadsheet className="w-7 h-7" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">{description}</p>

      <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
        {onUploadClick && (
          <button
            type="button"
            onClick={onUploadClick}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <Upload className="w-4 h-4" />
            Upload Business Data
          </button>
        )}
        {onLoadSampleClick && (
          <button
            type="button"
            onClick={onLoadSampleClick}
            disabled={loadingSample}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200 transition-colors disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            {loadingSample ? 'Loading Sample...' : 'Load Sample Demo Data'}
          </button>
        )}
      </div>
    </div>
  );
}
