import * as XLSX from 'xlsx';
import {
  SAMPLE_DASHBOARD_DATA,
  SAMPLE_DATASET_META,
  buildMockChatReply,
} from './mockData';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/+$/, '');
const DEFAULT_MOCK_MODE = import.meta.env.VITE_USE_MOCK_API !== 'false';

let runtimeMockMode = DEFAULT_MOCK_MODE;

// In-memory store for datasets parsed client-side during mock mode
const mockDatasetStore = new Map();
mockDatasetStore.set(SAMPLE_DATASET_META.dataset_id, {
  meta: SAMPLE_DATASET_META,
  dashboard: SAMPLE_DASHBOARD_DATA,
});

export function getApiBaseUrl() {
  return API_BASE_URL;
}

export function isMockMode() {
  return runtimeMockMode;
}

export function setMockMode(enabled) {
  runtimeMockMode = Boolean(enabled);
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeNumber(value) {
  if (typeof value === 'number' && !Number.isNaN(value)) return value;
  if (typeof value === 'string') {
    const cleaned = value.replace(/[$,%\s,]/g, '');
    const parsed = Number(cleaned);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

function findColumn(headers, candidates) {
  const lowerMap = headers.map((h) => ({ raw: h, lower: String(h).trim().toLowerCase() }));
  for (const cand of candidates) {
    const exact = lowerMap.find((h) => h.lower === cand);
    if (exact) return exact.raw;
  }
  for (const cand of candidates) {
    const partial = lowerMap.find((h) => h.lower.includes(cand));
    if (partial) return partial.raw;
  }
  return null;
}

/**
 * Inspects a CSV or Excel file locally in the browser so mock mode
 * displays real row counts, missing values, and derived metrics when possible.
 */
export async function inspectSpreadsheetFile(file) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('The uploaded workbook contains no sheets.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  if (!rows.length) {
    throw new Error('The uploaded file contains 0 data rows.');
  }

  const columns = Object.keys(rows[0]);
  let missingValues = 0;
  for (const row of rows) {
    for (const col of columns) {
      const val = row[col];
      if (val === '' || val === null || val === undefined) {
        missingValues += 1;
      }
    }
  }

  const revenueCol = findColumn(columns, ['revenue', 'sales', 'amount', 'total_sales', 'income']);
  const expenseCol = findColumn(columns, ['expenses', 'expense', 'cost', 'cogs', 'spend']);
  const productCol = findColumn(columns, ['product', 'item', 'sku', 'product_name', 'name']);
  const unitsCol = findColumn(columns, ['units_sold', 'units', 'quantity', 'qty']);
  const monthCol = findColumn(columns, ['month', 'period', 'date']);
  const categoryCol = findColumn(columns, ['category', 'department', 'group']);

  let dashboard = { ...SAMPLE_DASHBOARD_DATA };

  if (revenueCol) {
    const totalRevenue = rows.reduce((sum, r) => sum + normalizeNumber(r[revenueCol]), 0);
    const totalExpenses = expenseCol
      ? rows.reduce((sum, r) => sum + normalizeNumber(r[expenseCol]), 0)
      : Math.round(totalRevenue * 0.58);
    const netProfit = totalRevenue - totalExpenses;
    const profitMargin = totalRevenue > 0 ? Number(((netProfit / totalRevenue) * 100).toFixed(1)) : 0;

    // Group monthly sales
    const monthBuckets = new Map();
    for (const r of rows) {
      let label = monthCol ? String(r[monthCol] || 'Unknown').trim() : 'Period 1';
      if (/^\d{4}-\d{2}-\d{2}/.test(label)) {
        const d = new Date(label);
        if (!Number.isNaN(d.getTime())) {
          label = d.toLocaleString('en-US', { month: 'short' });
        }
      }
      const prev = monthBuckets.get(label) || { month: label, sales: 0, revenue: 0, expenses: 0 };
      const rev = normalizeNumber(r[revenueCol]);
      const exp = expenseCol ? normalizeNumber(r[expenseCol]) : Math.round(rev * 0.58);
      prev.sales += rev;
      prev.revenue += rev;
      prev.expenses += exp;
      monthBuckets.set(label, prev);
    }
    const monthlySales = Array.from(monthBuckets.values());

    // Sales growth from first half vs last two periods
    let salesGrowth = 0;
    if (monthlySales.length >= 2) {
      const prevM = monthlySales[monthlySales.length - 2].revenue;
      const lastM = monthlySales[monthlySales.length - 1].revenue;
      if (prevM > 0) {
        salesGrowth = Number((((lastM - prevM) / prevM) * 100).toFixed(1));
      }
    }

    // Group products
    let topProducts = SAMPLE_DASHBOARD_DATA.top_products;
    let lowProducts = SAMPLE_DASHBOARD_DATA.low_performing_products;
    if (productCol) {
      const prodMap = new Map();
      for (const r of rows) {
        const name = String(r[productCol] || 'Unnamed Item').trim();
        const prev = prodMap.get(name) || {
          name,
          category: categoryCol ? String(r[categoryCol] || 'General') : 'General',
          revenue: 0,
          units: 0,
        };
        prev.revenue += normalizeNumber(r[revenueCol]);
        prev.units += unitsCol ? normalizeNumber(r[unitsCol]) : 1;
        prodMap.set(name, prev);
      }
      const sorted = Array.from(prodMap.values()).sort((a, b) => b.revenue - a.revenue);
      topProducts = sorted.slice(0, 4);
      lowProducts = sorted.slice(-Math.min(3, sorted.length)).reverse();
    }

    dashboard = {
      total_revenue: Math.round(totalRevenue),
      total_expenses: Math.round(totalExpenses),
      net_profit: Math.round(netProfit),
      profit_margin: profitMargin,
      sales_growth: salesGrowth,
      monthly_sales: monthlySales.length ? monthlySales : SAMPLE_DASHBOARD_DATA.monthly_sales,
      top_products: topProducts,
      low_performing_products: lowProducts,
      insights: [
        `Parsed ${rows.length.toLocaleString()} rows across ${columns.length} columns from "${file.name}".`,
        topProducts[0]
          ? `Top product "${topProducts[0].name}" generated $${Math.round(topProducts[0].revenue).toLocaleString()} in revenue.`
          : 'Revenue data successfully aggregated across records.',
        `Overall profit margin is ${profitMargin}% with ${missingValues} missing cell value(s) detected.`,
        lowProducts[0]
          ? `"${lowProducts[0].name}" is the lowest-earning item ($${Math.round(lowProducts[0].revenue).toLocaleString()}) and may benefit from repricing or bundling.`
          : 'Review low-turnover products to optimize working capital.',
      ],
      recommendations: [
        topProducts[0]
          ? `Protect inventory levels for "${topProducts[0].name}" to maintain top-line momentum.`
          : 'Prioritize stock availability for your highest-margin items.',
        missingValues > 0
          ? `Clean ${missingValues} missing cell value(s) before exporting final tax or accounting reports.`
          : 'Dataset completeness is 100% — no missing values found.',
        profitMargin < 25
          ? 'Profit margin is below 25%; audit supplier and shipping expenses for quick wins.'
          : 'Healthy profit margin — consider reinvesting surplus into high-growth product lines.',
      ],
    };
  }

  return {
    totalRows: rows.length,
    missingValues,
    columns,
    previewRows: rows.slice(0, 5),
    dashboard,
  };
}

/**
 * Endpoint 1: Upload Dataset
 * POST /api/upload (multipart/form-data)
 * Expected response: { dataset_id, filename, message, total_rows }
 */
export async function uploadDataset(file, onProgress) {
  if (!file) {
    throw new Error('Please select a CSV or Excel file to upload.');
  }

  if (runtimeMockMode) {
    if (onProgress) onProgress(25);
    await delay(300);
    const inspected = await inspectSpreadsheetFile(file);
    if (onProgress) onProgress(70);
    await delay(350);
    const datasetId = `dataset_${Date.now().toString().slice(-5)}`;
    const meta = {
      dataset_id: datasetId,
      filename: file.name,
      total_rows: inspected.totalRows,
      missing_values: inspected.missingValues,
      columns: inspected.columns,
      previewRows: inspected.previewRows,
      isSample: false,
    };
    mockDatasetStore.set(datasetId, {
      meta,
      dashboard: inspected.dashboard,
    });
    if (onProgress) onProgress(100);
    return {
      dataset_id: datasetId,
      filename: file.name,
      message: 'File uploaded successfully',
      total_rows: inspected.totalRows,
      _clientAnalysis: meta,
    };
  }

  // Real backend integration: POST /api/upload
  if (onProgress) onProgress(30);
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/api/upload`, {
    method: 'POST',
    body: formData,
  });

  if (onProgress) onProgress(85);
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.detail || errorBody.message || `Upload failed (${response.status})`);
  }

  const data = await response.json();
  if (onProgress) onProgress(100);
  return data;
}

/**
 * Endpoint 2: Get Dashboard Data
 * GET /api/dashboard/{dataset_id}
 * Expected response:
 * { total_revenue, total_expenses, net_profit, profit_margin, sales_growth,
 *   monthly_sales, top_products, low_performing_products, insights }
 */
export async function getDashboardData(datasetId) {
  if (!datasetId) {
    throw new Error('A dataset_id is required to fetch dashboard data.');
  }

  if (runtimeMockMode) {
    await delay(350);
    const stored = mockDatasetStore.get(datasetId);
    if (stored) {
      return stored.dashboard;
    }
    return SAMPLE_DASHBOARD_DATA;
  }

  const response = await fetch(`${API_BASE_URL}/api/dashboard/${encodeURIComponent(datasetId)}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.detail || errorBody.message || `Failed to load dashboard (${response.status})`);
  }

  return response.json();
}

/**
 * Endpoint 3: Chat With AI
 * POST /api/chat
 * Request: { dataset_id, message }
 * Expected response: { answer, suggestions }
 */
export async function sendChatMessage(datasetId, message) {
  if (!message || !message.trim()) {
    throw new Error('Please enter a message.');
  }

  if (runtimeMockMode) {
    await delay(550);
    const stored = datasetId ? mockDatasetStore.get(datasetId) : null;
    return buildMockChatReply(message, datasetId, stored ? stored.dashboard : SAMPLE_DASHBOARD_DATA);
  }

  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      dataset_id: datasetId || null,
      message: message.trim(),
    }),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.detail || errorBody.message || `Chat request failed (${response.status})`);
  }

  return response.json();
}
