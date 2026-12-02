import React from 'react';
import {
  ArrowRight,
  BarChart3,
  FileSpreadsheet,
  MessageSquareText,
  ShieldCheck,
  TrendingUp,
  UploadCloud,
} from 'lucide-react';
import { Logo } from '../components/Logo';

const FEATURES = [
  {
    title: 'Business Dashboard',
    description:
      'Monitor total revenue, expenses, net profit, margins, and product performance at a glance with clear interactive charts.',
    icon: BarChart3,
    color: 'bg-indigo-50 text-indigo-600',
  },
  {
    title: 'AI Data Analyzer',
    description:
      'Drag and drop CSV or Excel spreadsheets to inspect missing values, sales trends, product rankings, and actionable recommendations.',
    icon: FileSpreadsheet,
    color: 'bg-emerald-50 text-emerald-600',
  },
  {
    title: 'AI Business Chatbot',
    description:
      'Ask plain-English questions about sales drops, top products, or expense drivers—backed directly by your uploaded records.',
    icon: MessageSquareText,
    color: 'bg-violet-50 text-violet-600',
  },
];

export function LandingPage({ onGetStarted, onGoToAnalyzer }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white/90 backdrop-blur border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onGoToAnalyzer}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <UploadCloud className="w-4 h-4 text-slate-500" />
              Upload Data
            </button>
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm"
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 sm:pt-20 sm:pb-24">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold mb-6">
              <TrendingUp className="w-3.5 h-3.5" />
              AI Business Assistant for Small Businesses
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
              Turn messy spreadsheets into clear business decisions.
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              BizPulse AI helps small business owners understand sales, expenses, profit margins,
              and inventory performance in seconds—without needing a data analyst.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={onGetStarted}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-sm"
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onGoToAnalyzer}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-slate-700 border border-slate-200 text-sm font-semibold hover:bg-slate-50 transition-colors shadow-sm"
              >
                <UploadCloud className="w-4 h-4 text-indigo-600" />
                Upload CSV or Excel
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Supports CSV & Excel (.xlsx, .xls)
              </span>
              <span>•</span>
              <span>Automated KPI & Margin Tracking</span>
              <span>•</span>
              <span>Natural-Language AI Q&A</span>
            </div>
          </div>

          {/* Feature Grid */}
          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-card hover:shadow-card-hover transition-shadow"
                >
                  <div
                    className={`w-11 h-11 rounded-xl ${feature.color} flex items-center justify-center mb-4`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="text-base font-semibold text-slate-900">{feature.title}</h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>BizPulse AI — Hackathon Prototype</span>
          <span>Built for small business owners</span>
        </div>
      </footer>
    </div>
  );
}
