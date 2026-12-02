import React, { useState } from 'react';
import { DatasetProvider } from './hooks/useDataset';
import { Layout } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { DataAnalyzerPage } from './pages/DataAnalyzerPage';
import { ChatbotPage } from './pages/ChatbotPage';

function AppShell() {
  const [activePage, setActivePage] = useState('landing'); // 'landing' | 'dashboard' | 'analyzer' | 'chatbot'

  if (activePage === 'landing') {
    return (
      <LandingPage
        onGetStarted={() => setActivePage('dashboard')}
        onGoToAnalyzer={() => setActivePage('analyzer')}
      />
    );
  }

  return (
    <Layout activePage={activePage} onNavigate={setActivePage}>
      {activePage === 'dashboard' && <DashboardPage onNavigate={setActivePage} />}
      {activePage === 'analyzer' && <DataAnalyzerPage onNavigate={setActivePage} />}
      {activePage === 'chatbot' && <ChatbotPage onNavigate={setActivePage} />}
    </Layout>
  );
}

export default function App() {
  return (
    <DatasetProvider>
      <AppShell />
    </DatasetProvider>
  );
}
