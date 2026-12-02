import React from 'react';
import { Menu, FileUp, MessageSquareText, LayoutDashboard } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

const PAGE_TITLES = {
  dashboard: {
    title: 'Business Dashboard',
    subtitle: 'Track revenue, expenses, profit margins, and product performance.',
  },
  analyzer: {
    title: 'AI Data Analyzer',
    subtitle: 'Upload CSV or Excel records for automated dataset analysis and recommendations.',
  },
  chatbot: {
    title: 'AI Business Chatbot',
    subtitle: 'Ask questions about your business performance or general small-business strategy.',
  },
};

export function Header({ activePage, onOpenMobile, onNavigate, datasetMeta, mockMode }) {
  const info = PAGE_TITLES[activePage] || PAGE_TITLES.dashboard;

  return (
    <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200">
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobile}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
              {info.title}
            </h1>
            <p className="hidden md:block text-xs text-slate-500 truncate">{info.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <StatusBadge datasetMeta={datasetMeta} mockMode={mockMode} />

          {/* Quick dashboard navigation pills on medium+ screens */}
          <div className="hidden xl:flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                activePage === 'dashboard'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('analyzer')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                activePage === 'analyzer'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileUp className="w-3.5 h-3.5" />
              Analyzer
            </button>
            <button
              type="button"
              onClick={() => onNavigate('chatbot')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                activePage === 'chatbot'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MessageSquareText className="w-3.5 h-3.5" />
              Chatbot
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
