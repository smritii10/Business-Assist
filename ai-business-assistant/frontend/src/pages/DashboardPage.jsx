import React from 'react';
import {
  DollarSign,
  Receipt,
  TrendingUp,
  Percent,
  BarChart2,
  Award,
  AlertTriangle,
  Lightbulb,
  RefreshCw,
  Upload,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useDataset } from '../hooks/useDataset';
import { KpiCard } from '../components/KpiCard';
import { EmptyState } from '../components/EmptyState';

function formatCurrency(val) {
  const num = Number(val || 0);
  return `$${num.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-28 bg-white rounded-xl border border-slate-200 p-5" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-80 bg-white rounded-xl border border-slate-200" />
        <div className="h-80 bg-white rounded-xl border border-slate-200" />
      </div>
    </div>
  );
}

export function DashboardPage({ onNavigate }) {
  const {
    datasetMeta,
    dashboardData,
    dashboardLoading,
    dashboardError,
    fetchDashboard,
    loadSampleDemo,
  } = useDataset();

  if (dashboardLoading) {
    return <DashboardSkeleton />;
  }

  if (dashboardError) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 max-w-2xl mx-auto my-8">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-rose-900">Unable to load dashboard data</h3>
            <p className="mt-1 text-sm text-rose-700">{dashboardError}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {datasetMeta?.dataset_id && (
                <button
                  type="button"
                  onClick={() => fetchDashboard(datasetMeta.dataset_id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('analyzer')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-rose-200 text-rose-700 text-xs font-medium hover:bg-rose-100/50"
              >
                Go to Data Analyzer
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!datasetMeta || !dashboardData) {
    return (
      <EmptyState
        title="Your Business Dashboard is ready for data"
        description="Upload a CSV or Excel file containing sales, revenue, expenses, or inventory records—or load our clearly labelled sample dataset to explore the dashboard."
        onUploadClick={() => onNavigate('analyzer')}
        onLoadSampleClick={loadSampleDemo}
      />
    );
  }

  // Normalize monthly sales data so both { month, sales } and { month, revenue, expenses } work cleanly
  const monthlyChartData = (dashboardData.monthly_sales || []).map((item) => {
    const revenue = item.revenue ?? item.sales ?? 0;
    const expenses =
      item.expenses ??
      (dashboardData.total_revenue > 0
        ? Math.round(revenue * (dashboardData.total_expenses / dashboardData.total_revenue))
        : 0);
    return {
      month: item.month || item.label || 'Period',
      sales: item.sales ?? revenue,
      revenue,
      expenses,
    };
  });

  const topProducts = dashboardData.top_products || [];
  const lowProducts = dashboardData.low_performing_products || [];
  const insights = dashboardData.insights || [];

  return (
    <div className="space-y-6">
      {/* Sample data banner */}
      {datasetMeta.isSample && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-sm text-amber-900">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong>Sample Demo Data:</strong> These metrics illustrate how the dashboard works.
              Upload your own CSV or Excel file to see your real business numbers.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('analyzer')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 shrink-0 self-start sm:self-auto"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Real Data
          </button>
        </div>
      )}

      {/* KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard
          title="Total Revenue"
          value={formatCurrency(dashboardData.total_revenue)}
          subtitle="Gross sales period"
          icon={DollarSign}
          accent="indigo"
        />
        <KpiCard
          title="Total Expenses"
          value={formatCurrency(dashboardData.total_expenses)}
          subtitle="Operating & COGS"
          icon={Receipt}
          accent="rose"
        />
        <KpiCard
          title="Net Profit"
          value={formatCurrency(dashboardData.net_profit)}
          subtitle="Revenue minus expenses"
          icon={TrendingUp}
          accent="emerald"
        />
        <KpiCard
          title="Profit Margin"
          value={`${Number(dashboardData.profit_margin || 0).toFixed(1)}%`}
          subtitle="Net margin ratio"
          icon={Percent}
          accent="violet"
        />
        <KpiCard
          title="Sales Growth"
          value={`${Number(dashboardData.sales_growth || 0) >= 0 ? '+' : ''}${Number(
            dashboardData.sales_growth || 0
          ).toFixed(1)}%`}
          trend={Number(dashboardData.sales_growth || 0)}
          subtitle="Period change"
          icon={BarChart2}
          accent="amber"
        />
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Sales Chart */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Monthly Sales</h2>
              <p className="text-xs text-slate-500">Sales revenue trend across recorded months</p>
            </div>
          </div>

          {monthlyChartData.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyChartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(val) => [formatCurrency(val), 'Sales']}
                    contentStyle={{
                      borderRadius: '10px',
                      borderColor: '#e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#salesGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-12 text-center">No monthly sales records available.</p>
          )}
        </div>

        {/* Revenue vs Expenses Chart */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Revenue vs Expenses</h2>
              <p className="text-xs text-slate-500">Monthly comparison of incoming revenue and costs</p>
            </div>
          </div>

          {monthlyChartData.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyChartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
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
                    contentStyle={{
                      borderRadius: '10px',
                      borderColor: '#e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="revenue" name="Revenue" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#fb7185" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-12 text-center">No revenue/expense breakdown available.</p>
          )}
        </div>
      </section>

      {/* Products & Insights Row */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top-selling Products */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-card">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Top-Selling Products</h2>
              <p className="text-xs text-slate-500">Highest revenue contributors</p>
            </div>
          </div>

          {topProducts.length > 0 ? (
            <div className="space-y-3">
              {topProducts.map((product, idx) => (
                <div
                  key={`${product.name}-${idx}`}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border border-slate-100"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{product.name}</p>
                    <p className="text-xs text-slate-500">
                      {product.category || 'Product'}
                      {product.units != null ? ` · ${Number(product.units).toLocaleString()} units` : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {formatCurrency(product.revenue)}
                    </p>
                    {product.growth != null && (
                      <p className="text-xs font-medium text-emerald-600">+{product.growth}%</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">No product data available.</p>
          )}
        </div>

        {/* Low-performing Products */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-card">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Low-Performing Products</h2>
              <p className="text-xs text-slate-500">Items needing pricing or stock review</p>
            </div>
          </div>

          {lowProducts.length > 0 ? (
            <div className="space-y-3">
              {lowProducts.map((product, idx) => (
                <div
                  key={`${product.name}-${idx}`}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border border-slate-100"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{product.name}</p>
                    <p className="text-xs text-slate-500">
                      {product.category || 'Product'}
                      {product.units != null ? ` · ${Number(product.units).toLocaleString()} units` : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {formatCurrency(product.revenue)}
                    </p>
                    {product.growth != null && (
                      <p className="text-xs font-medium text-rose-600">{product.growth}%</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">No underperforming items flagged.</p>
          )}
        </div>

        {/* Recent Business Insights */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-card flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <Lightbulb className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent Business Insights</h2>
              <p className="text-xs text-slate-500">Automated highlights from your dataset</p>
            </div>
          </div>

          {insights.length > 0 ? (
            <ul className="space-y-2.5 flex-1">
              {insights.map((insight, idx) => (
                <li
                  key={idx}
                  className="text-xs sm:text-sm text-slate-700 leading-relaxed p-3 rounded-lg bg-indigo-50/50 border border-indigo-100/80"
                >
                  {typeof insight === 'string' ? insight : insight.text || JSON.stringify(insight)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 py-6 text-center">No insights generated yet.</p>
          )}

          <button
            type="button"
            onClick={() => onNavigate('chatbot')}
            className="mt-4 w-full py-2 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
          >
            Ask AI Chatbot about these insights →
          </button>
        </div>
      </section>
    </div>
  );
}
