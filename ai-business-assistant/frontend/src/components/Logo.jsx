import React from 'react';

export function Logo({ size = 'md', showText = true }) {
  const iconDimensions = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${iconDimensions} rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-sm text-white shrink-0`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="w-5 h-5"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 3v18h18" />
          <path d="M7 15l4-4 3 3 5-6" />
          <circle cx="19" cy="8" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      </div>
      {showText && (
        <div className="leading-tight">
          <span className="font-bold tracking-tight text-slate-900 text-base">BizPulse</span>
          <span className="ml-1 font-semibold text-indigo-600 text-base">AI</span>
        </div>
      )}
    </div>
  );
}
