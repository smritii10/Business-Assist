import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  getDashboardData,
  isMockMode,
  sendChatMessage,
  setMockMode as setApiMockMode,
  uploadDataset,
} from '../services/api';
import { SAMPLE_CSV_TEXT, SAMPLE_DASHBOARD_DATA, SAMPLE_DATASET_META } from '../services/mockData';

const DatasetContext = createContext(null);

const INITIAL_CHAT_MESSAGE = {
  id: 'welcome-msg',
  role: 'assistant',
  content:
    'Hello! I am your AI Business Assistant. Ask me general small-business questions anytime, or upload a sales/expenses dataset in Data Analyzer for insights tailored to your numbers.',
  suggestions: [
    'How can I improve my profit?',
    'Why did my sales decrease?',
    'Which product generates the most revenue?',
  ],
  timestamp: new Date().toISOString(),
};

export function DatasetProvider({ children }) {
  const [mockMode, setMockModeState] = useState(isMockMode());
  const [datasetMeta, setDatasetMeta] = useState(() =>
    isMockMode() ? { ...SAMPLE_DATASET_META, uploadedAt: new Date().toISOString() } : null
  ); // { dataset_id, filename, total_rows, missing_values, columns, previewRows, isSample }
  const [dashboardData, setDashboardData] = useState(() =>
    isMockMode() ? SAMPLE_DASHBOARD_DATA : null
  );
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState(null);

  const [uploadState, setUploadState] = useState({
    uploading: false,
    progress: 0,
    error: null,
    successMessage: null,
  });

  const [chatMessages, setChatMessages] = useState([INITIAL_CHAT_MESSAGE]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState(null);

  const toggleMockMode = useCallback((nextValue) => {
    const resolved = typeof nextValue === 'boolean' ? nextValue : !mockMode;
    setApiMockMode(resolved);
    setMockModeState(resolved);
  }, [mockMode]);

  const fetchDashboard = useCallback(async (datasetId) => {
    if (!datasetId) return null;
    setDashboardLoading(true);
    setDashboardError(null);
    try {
      const data = await getDashboardData(datasetId);
      setDashboardData(data);
      return data;
    } catch (err) {
      setDashboardError(err.message || 'Failed to load dashboard data.');
      return null;
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  const handleUploadFile = useCallback(
    async (file) => {
      setUploadState({
        uploading: true,
        progress: 10,
        error: null,
        successMessage: null,
      });

      try {
        const result = await uploadDataset(file, (pct) => {
          setUploadState((prev) => ({ ...prev, progress: pct }));
        });

        const meta = {
          dataset_id: result.dataset_id,
          filename: result.filename || file.name,
          total_rows: result.total_rows ?? result._clientAnalysis?.total_rows ?? 0,
          missing_values: result.missing_values ?? result._clientAnalysis?.missing_values ?? 0,
          columns: result.columns ?? result._clientAnalysis?.columns ?? [],
          previewRows: result._clientAnalysis?.previewRows ?? [],
          isSample: false,
          uploadedAt: new Date().toISOString(),
        };

        setDatasetMeta(meta);
        setUploadState({
          uploading: false,
          progress: 100,
          error: null,
          successMessage: result.message || 'File uploaded successfully',
        });

        await fetchDashboard(result.dataset_id);
        return meta;
      } catch (err) {
        setUploadState({
          uploading: false,
          progress: 0,
          error: err.message || 'Upload failed. Please check the file and try again.',
          successMessage: null,
        });
        throw err;
      }
    },
    [fetchDashboard]
  );

  const loadSampleDemo = useCallback(async () => {
    if (mockMode) {
      const meta = {
        ...SAMPLE_DATASET_META,
        uploadedAt: new Date().toISOString(),
      };
      setDatasetMeta(meta);
      setUploadState({
        uploading: false,
        progress: 100,
        error: null,
        successMessage: 'Loaded sample small-business dataset for demonstration.',
      });
      await fetchDashboard(meta.dataset_id);
      return meta;
    }

    // If connected to real backend, upload the sample CSV file through POST /api/upload
    const sampleFile = new File([SAMPLE_CSV_TEXT], 'sample_small_business_sales.csv', {
      type: 'text/csv',
    });
    return handleUploadFile(sampleFile);
  }, [fetchDashboard, handleUploadFile, mockMode]);

  const clearDataset = useCallback(() => {
    setDatasetMeta(null);
    setDashboardData(null);
    setDashboardError(null);
    setUploadState({
      uploading: false,
      progress: 0,
      error: null,
      successMessage: null,
    });
  }, []);

  const askChatbot = useCallback(
    async (text) => {
      const trimmed = text.trim();
      if (!trimmed || chatLoading) return;

      const userMsg = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };

      setChatMessages((prev) => [...prev, userMsg]);
      setChatLoading(true);
      setChatError(null);

      try {
        const res = await sendChatMessage(datasetMeta?.dataset_id || null, trimmed);
        const assistantMsg = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: res.answer,
          suggestions: Array.isArray(res.suggestions) ? res.suggestions : [],
          datasetId: datasetMeta?.dataset_id || null,
          timestamp: new Date().toISOString(),
        };
        setChatMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        setChatError(err.message || 'Unable to get a response from the AI assistant.');
      } finally {
        setChatLoading(false);
      }
    },
    [chatLoading, datasetMeta]
  );

  const resetChat = useCallback(() => {
    setChatMessages([INITIAL_CHAT_MESSAGE]);
    setChatError(null);
  }, []);

  const value = {
    mockMode,
    toggleMockMode,
    datasetMeta,
    dashboardData,
    dashboardLoading,
    dashboardError,
    uploadState,
    setUploadState,
    handleUploadFile,
    loadSampleDemo,
    fetchDashboard,
    clearDataset,
    chatMessages,
    chatLoading,
    chatError,
    askChatbot,
    resetChat,
  };

  return <DatasetContext.Provider value={value}>{children}</DatasetContext.Provider>;
}

export function useDataset() {
  const ctx = useContext(DatasetContext);
  if (!ctx) {
    throw new Error('useDataset must be used within a DatasetProvider');
  }
  return ctx;
}
