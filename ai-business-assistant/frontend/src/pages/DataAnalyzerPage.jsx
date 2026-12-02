import React, { useRef, useState } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Rows3,
  AlertTriangle,
  DollarSign,
  TrendingUp,
  Lightbulb,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useDataset } from '../hooks/useDataset';
import { SAMPLE_CSV_TEXT } from '../services/mockData';

const ACCEPTED_EXTENSIONS = ['.csv', '.xlsx', '.xls'];
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

function formatCurrency(val) {
  return `$${Number(val || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

export function DataAnalyzerPage({ onNavigate }) {
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [validationError, setValidationError] = useState(null);

  const {
    datasetMeta,
    dashboardData,
    uploadState,
    handleUploadFile,
    fetchDashboard,
    clearDataset,
  } = useDataset();

  const validateFile = (file) => {
    if (!file) return 'Please select a file.';
    const lowerName = file.name.toLowerCase();
    const hasValidExt = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!hasValidExt) {
      return 'Invalid file type. Please upload a .csv, .xlsx, or .xls spreadsheet.';
    }
    if (file.size === 0) {
      return 'The selected file is empty (0 bytes).';
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return 'File exceeds the 25 MB limit. Please upload a smaller dataset.';
    }
    return null;
  };

  const processSelectedFile = async (file) => {
    const err = validateFile(file);
    if (err) {
      setValidationError(err);
      setSelectedFile(null);
      return;
    }

    setValidationError(null);
    setSelectedFile(file);

    try {
      await handleUploadFile(file);
    } catch {
      // Error is stored in uploadState.error
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
    e.target.value = '';
  };

  const handleTrySampleCsv = async () => {
    const sampleFile = new File([SAMPLE_CSV_TEXT], 'sample_small_business_sales.csv', {
      type: 'text/csv',
    });
    await processSelectedFile(sampleFile);
  };

  const productComparisonData = dashboardData
    ? [
        ...(dashboardData.top_products || []).map((p) => ({
          name: p.name.length > 18 ? `${p.name.slice(0, 16)}…` : p.name,
          revenue: p.revenue || 0,
          tier: 'Top',
        })),
        ...(dashboardData.low_performing_products || []).map((p) => ({
          name: p.name.length > 18 ? `${p.name.slice(0, 16)}…` : p.name,
          revenue: p.revenue || 0,
          tier: 'Low',
        })),
      ]
    : [];

  const trendData = (dashboardData?.monthly_sales || []).map((m) => ({
    month: m.month || m.label || 'Period',
    sales: m.sales ?? m.revenue ?? 0,
    expenses: m.expenses ?? 0,
  }));

  const recommendations =
    dashboardData?.recommendations && dashboardData.recommendations.length > 0
      ? dashboardData.recommendations
      : [
          'Maintain buffer stock on your top 2 revenue-generating products to avoid stockouts.',
          'Bundle low-performing items with bestsellers to accelerate inventory turnover.',
          'Review highest expense months to negotiate vendor discounts or consolidate shipping.',
        ];

  return (
    <div className="space-y-6">
      {/* Upload Card */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Upload Business Dataset</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Upload sales, expenses, revenue, or inventory records in CSV or Excel format.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTrySampleCsv}
              disabled={uploadState.uploading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Try Sample CSV
            </button>
            {datasetMeta && (
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  setValidationError(null);
                  clearDataset();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium hover:bg-slate-200 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Drag & Drop Zone */}
        <div
          onDragEnter={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDragActive(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDragActive(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDragActive(false);
          }}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`cursor-pointer rounded-xl border-2 border-dashed p-8 sm:p-10 text-center transition-colors ${
            dragActive
              ? 'border-indigo-500 bg-indigo-50/70'
              : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50/80'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileInputChange}
            className="hidden"
          />

          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
            <UploadCloud className="w-6 h-6" />
          </div>

          <p className="text-sm font-semibold text-slate-900">
            Drag and drop your file here, or <span className="text-indigo-600">browse</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Supports CSV (.csv) and Excel (.xlsx, .xls) up to 25 MB
          </p>

          {(selectedFile || datasetMeta) && (
            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 shadow-sm">
              <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
              <span>{selectedFile?.name || datasetMeta?.filename}</span>
            </div>
          )}
        </div>

        {/* Upload Progress */}
        {uploadState.uploading && (
          <div className="mt-4 p-4 rounded-xl bg-indigo-50/60 border border-indigo-100">
            <div className="flex items-center justify-between text-xs font-medium text-indigo-900 mb-2">
              <span>Uploading and analyzing dataset...</span>
              <span>{uploadState.progress}%</span>
            </div>
            <div className="w-full h-2 bg-indigo-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all duration-300 rounded-full"
                style={{ width: `${uploadState.progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Validation or Upload Errors */}
        {(validationError || uploadState.error) && (
          <div className="mt-4 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-sm text-rose-800">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Upload validation error</p>
              <p className="text-xs mt-0.5 text-rose-700">{validationError || uploadState.error}</p>
            </div>
          </div>
        )}

        {/* Success Message */}
        {uploadState.successMessage && !uploadState.uploading && datasetMeta && (
          <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5 text-sm text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-semibold">{uploadState.successMessage}</p>
                <p className="text-xs text-emerald-700">
                  Filename: <strong>{datasetMeta.filename}</strong> · Dataset ID:{' '}
                  <code className="font-mono">{datasetMeta.dataset_id}</code> · Rows:{' '}
                  <strong>{datasetMeta.total_rows?.toLocaleString()}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => fetchDashboard(datasetMeta.dataset_id)}
                className="px-3 py-1.5 rounded-lg bg-white border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100/60"
              >
                Re-analyze Data
              </button>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
              >
                Open Dashboard
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Post-Upload Analysis View */}
      {datasetMeta && dashboardData && (
        <>
          {/* Dataset Overview Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-card">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total Records</span>
                <Rows3 className="w-4 h-4 text-indigo-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {Number(datasetMeta.total_rows || 0).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-slate-500 truncate">
                {datasetMeta.columns?.length
                  ? `${datasetMeta.columns.length} columns detected`
                  : 'Structured business rows'}
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-card">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Missing Values</span>
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {Number(datasetMeta.missing_values ?? 0).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {datasetMeta.missing_values ? 'Empty cells detected' : 'Clean completeness'}
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-card">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Revenue Summary</span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {formatCurrency(dashboardData.total_revenue)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Expenses: {formatCurrency(dashboardData.total_expenses)}
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-card">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Net Profit & Margin</span>
                <TrendingUp className="w-4 h-4 text-violet-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {formatCurrency(dashboardData.net_profit)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {Number(dashboardData.profit_margin || 0).toFixed(1)}% profit margin
              </p>
            </div>
          </section>

          {/* Detected Columns Pill List (when inspected) */}
          {datasetMeta.columns && datasetMeta.columns.length > 0 && (
            <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-card">
              <h3 className="text-sm font-semibold text-slate-900 mb-2">Dataset Overview & Schema</h3>
              <div className="flex flex-wrap gap-2">
                {datasetMeta.columns.map((col) => (
                  <span
                    key={col}
                    className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-mono border border-slate-200"
                  >
                    {col}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Analysis Charts */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Sales Trends */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-card">
              <h3 className="text-sm font-semibold text-slate-900">Sales & Expense Trends</h3>
              <p className="text-xs text-slate-500 mb-4">Period-over-period movement</p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      formatter={(val, name) => [formatCurrency(val), name]}
                      contentStyle={{ borderRadius: '10px', borderColor: '#e2e8f0', fontSize: '12px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line
                      type="monotone"
                      dataKey="sales"
                      name="Sales"
                      stroke="#4f46e5"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="expenses"
                      name="Expenses"
                      stroke="#f43f5e"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Product Performance */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-card">
              <h3 className="text-sm font-semibold text-slate-900">Product Performance</h3>
              <p className="text-xs text-slate-500 mb-4">Top-selling vs low-performing revenue</p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={productComparisonData}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      tick={{ fontSize: 11, fill: '#475569' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val) => [formatCurrency(val), 'Revenue']}
                      contentStyle={{ borderRadius: '10px', borderColor: '#e2e8f0', fontSize: '12px' }}
                    />
                    <Bar dataKey="revenue" fill="#6366f1" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* AI Insights & Business Recommendations */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-card">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-slate-900">AI-Generated Insights</h3>
              </div>
              <ul className="space-y-2.5">
                {(dashboardData.insights || []).map((item, i) => (
                  <li
                    key={i}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs sm:text-sm text-slate-700 leading-relaxed"
                  >
                    {typeof item === 'string' ? item : item.text || JSON.stringify(item)}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-card flex flex-col">
              <div className="flex items-center gap-2 mb-3">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-semibold text-slate-900">Business Recommendations</h3>
              </div>
              <ul className="space-y-2.5 flex-1">
                {recommendations.map((rec, i) => (
                  <li
                    key={i}
                    className="p-3 rounded-lg bg-amber-50/60 border border-amber-100 text-xs sm:text-sm text-slate-800 leading-relaxed flex items-start gap-2"
                  >
                    <span className="font-bold text-amber-600">{i + 1}.</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => onNavigate('chatbot')}
                className="mt-4 w-full py-2.5 px-4 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors"
              >
                Ask AI Chatbot Follow-Up Questions →
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
