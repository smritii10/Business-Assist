import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useDataset } from '../hooks/useDataset';

export function Layout({ activePage, onNavigate, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { datasetMeta, mockMode, toggleMockMode } = useDataset();

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activePage={activePage}
        onNavigate={onNavigate}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        datasetMeta={datasetMeta}
        mockMode={mockMode}
        onToggleMockMode={toggleMockMode}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activePage={activePage}
          onOpenMobile={() => setMobileOpen(true)}
          onNavigate={onNavigate}
          datasetMeta={datasetMeta}
          mockMode={mockMode}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
