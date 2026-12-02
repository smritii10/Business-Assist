import React from 'react';
import {
  LayoutDashboard,
  FileUp,
  MessageSquareText,
  Home,
  X,
  Database,
  Server,
} from 'lucide-react';
import { Logo } from './Logo';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Business Dashboard', icon: LayoutDashboard },
  { id: 'analyzer', label: 'AI Data Analyzer', icon: FileUp },
  { id: 'chatbot', label: 'AI Business Chatbot', icon: MessageSquareText },
];

export function Sidebar({
  activePage,
  onNavigate,
  mobileOpen,
  onCloseMobile,
  datasetMeta,
  mockMode,
  onToggleMockMode,
}) {
  const content = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-64">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
        <button
          type="button"
          onClick={() => {
            onNavigate('landing');
            onCloseMobile();
          }}
          className="text-left focus:outline-none"
        >
          <Logo />
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}

        <div className="pt-5 mt-5 border-t border-slate-200">
          <button
            type="button"
            onClick={() => {
              onNavigate('landing');
              onCloseMobile();
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <Home className="w-4 h-4 text-slate-400" />
            <span>Back to Overview</span>
          </button>
        </div>
      </nav>

      {/* Dataset Status & Backend Mode Switcher */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-3">
        <div className="rounded-lg bg-white border border-slate-200 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Database className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>Active Dataset</span>
          </div>
          {datasetMeta ? (
            <div className="mt-1.5 space-y-0.5">
              <p className="text-xs font-medium text-slate-900 truncate" title={datasetMeta.filename}>
                {datasetMeta.filename}
              </p>
              <p className="text-[11px] text-slate-500">
                {datasetMeta.total_rows?.toLocaleString() ?? '—'} rows ·{' '}
                {datasetMeta.isSample ? 'Sample' : 'Uploaded'}
              </p>
            </div>
          ) : (
            <p className="mt-1 text-[11px] text-slate-500">No dataset uploaded yet.</p>
          )}
        </div>

        <div className="rounded-lg bg-white border border-slate-200 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
              <Server className="w-3.5 h-3.5 text-slate-500" />
              <span>API Mode</span>
            </div>
            <button
              type="button"
              onClick={() => onToggleMockMode()}
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition-colors ${
                mockMode
                  ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                  : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
              }`}
              title="Toggle between Mock Data and Real Backend (VITE_API_BASE_URL)"
            >
              {mockMode ? 'Mock' : 'Live'}
            </button>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            {mockMode ? 'Using local mock service' : 'Connected to backend API'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block shrink-0">{content}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 flex h-full">{content}</div>
        </div>
      )}
    </>
  );
}
