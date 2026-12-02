// Clearly labelled sample & mock data used ONLY when mock mode is enabled
// or before the backend at VITE_API_BASE_URL is connected.

export const SAMPLE_DATASET_META = {
  dataset_id: 'sample_retail_2026',
  filename: 'sample_small_business_sales.csv',
  total_rows: 248,
  missing_values: 4,
  columns: ['date', 'month', 'product', 'category', 'units_sold', 'revenue', 'expenses', 'inventory_left'],
  isSample: true,
};

export const SAMPLE_DASHBOARD_DATA = {
  total_revenue: 148650,
  total_expenses: 89420,
  net_profit: 59230,
  profit_margin: 39.8,
  sales_growth: 14.2,
  monthly_sales: [
    { month: 'Jan', sales: 18400, revenue: 18400, expenses: 12100 },
    { month: 'Feb', sales: 19850, revenue: 19850, expenses: 12900 },
    { month: 'Mar', sales: 22400, revenue: 22400, expenses: 13800 },
    { month: 'Apr', sales: 21100, revenue: 21100, expenses: 14600 },
    { month: 'May', sales: 24900, revenue: 24900, expenses: 15200 },
    { month: 'Jun', sales: 26300, revenue: 26300, expenses: 14920 },
    { month: 'Jul', sales: 15700, revenue: 15700, expenses: 11900 },
  ],
  top_products: [
    { name: 'Artisan Espresso Blend (1kg)', category: 'Beverages', revenue: 38400, units: 1280, growth: 18.4 },
    { name: 'Cold Brew Concentrate Pack', category: 'Beverages', revenue: 29750, units: 850, growth: 15.1 },
    { name: 'Organic Matcha Tin', category: 'Tea & Matcha', revenue: 24200, units: 605, growth: 21.0 },
    { name: 'Stainless Travel Tumbler', category: 'Merchandise', revenue: 19800, units: 660, growth: 9.6 },
  ],
  low_performing_products: [
    { name: 'Ceramic Pour-Over Dripper', category: 'Hardware', revenue: 3120, units: 78, growth: -14.5 },
    { name: 'Spiced Chai Syrup (500ml)', category: 'Add-ons', revenue: 4050, units: 135, growth: -8.2 },
    { name: 'Reusable Cloth Filter Set', category: 'Accessories', revenue: 2190, units: 146, growth: -11.0 },
  ],
  insights: [
    'Beverage subscriptions and 1kg Espresso packs drive 46% of total gross revenue with steady month-over-month repeat orders.',
    'July revenue dipped 40.3% from June peak due to lower mid-summer foot traffic and 11 days of stockout on Cold Brew Packs.',
    'April expenses rose 5.8% while sales softened, compressing monthly profit margin from 38.4% to 30.8%.',
    'Hardware & Accessories represent less than 4% of revenue while holding 22% of slow-moving inventory value.',
  ],
  recommendations: [
    'Increase safety stock for Cold Brew Concentrate Pack before peak summer months to eliminate stockout losses.',
    'Bundle Ceramic Pour-Over Drippers with Artisan Espresso Blend at a 10% starter discount to clear slow-moving inventory.',
    'Audit April–May supplier shipping fees; consolidating weekly deliveries could cut operating expenses by an estimated 6–8%.',
    'Promote Organic Matcha Tin (+21% growth) on your homepage and checkout upsells.',
  ],
};

export const SUGGESTED_CHAT_QUESTIONS = [
  'Why did my sales decrease?',
  'Which product generates the most revenue?',
  'What are my highest expenses?',
  'Which products are performing poorly?',
  'How can I improve my profit?',
  'Compare my sales across different months.',
];

export const SAMPLE_CSV_TEXT = `date,month,product,category,units_sold,revenue,expenses,inventory_left
2026-01-15,Jan,Artisan Espresso Blend (1kg),Beverages,190,5700,3200,45
2026-01-20,Jan,Cold Brew Concentrate Pack,Beverages,120,4200,2500,30
2026-02-12,Feb,Artisan Espresso Blend (1kg),Beverages,210,6300,3400,40
2026-02-18,Feb,Organic Matcha Tin,Tea & Matcha,95,3800,2100,28
2026-03-10,Mar,Artisan Espresso Blend (1kg),Beverages,240,7200,3700,32
2026-03-22,Mar,Stainless Travel Tumbler,Merchandise,130,3900,2200,55
2026-04-14,Apr,Cold Brew Concentrate Pack,Beverages,150,5250,3600,18
2026-04-25,Apr,Ceramic Pour-Over Dripper,Hardware,18,720,980,64
2026-05-09,May,Artisan Espresso Blend (1kg),Beverages,275,8250,4100,24
2026-05-21,May,Organic Matcha Tin,Tea & Matcha,140,5600,2800,19
2026-06-11,Jun,Cold Brew Concentrate Pack,Beverages,215,7525,3900,4
2026-06-27,Jun,Spiced Chai Syrup (500ml),Add-ons,45,1350,1150,72
2026-07-08,Jul,Artisan Espresso Blend (1kg),Beverages,165,4950,3100,50
2026-07-19,Jul,Reusable Cloth Filter Set,Accessories,38,570,690,88
`;

export function buildMockChatReply(message, datasetId, dashboardData) {
  const q = message.toLowerCase();
  const hasDataset = Boolean(datasetId);
  const data = dashboardData || SAMPLE_DASHBOARD_DATA;

  if (!hasDataset) {
    if (q.includes('profit') || q.includes('margin')) {
      return {
        answer:
          'To improve small business profit margins without raising prices across the board: (1) identify your top 20% highest-margin products and feature them first, (2) bundle slow-moving inventory with bestsellers, and (3) audit recurring vendor and shipping expenses every quarter. Upload your CSV or Excel file in the Data Analyzer to get numbers tailored to your actual records.',
        suggestions: [
          'How do I track monthly cash flow?',
          'What metrics matter most for retail?',
          'How can I reduce dead stock?',
        ],
      };
    }

    if (q.includes('sales') || q.includes('revenue') || q.includes('decrease')) {
      return {
        answer:
          'Sales dips in small businesses usually stem from three areas: seasonal foot-traffic shifts, stockouts on top-selling SKUs, or reduced repeat-purchase frequency. Once you upload your sales/inventory CSV or Excel file, I can pinpoint the exact months and products driving changes in your business.',
        suggestions: [
          'What columns should my CSV include?',
          'How can I improve my profit?',
          'How do I prevent stockouts?',
        ],
      };
    }

    return {
      answer:
        'You have not uploaded a business dataset yet, so I am answering in general small-business advisor mode. For healthy growth, monitor gross margin per product, keep operating expenses under 65% of revenue, and review slow-moving inventory every 30 days. Head to the Data Analyzer to upload your CSV/Excel file for dataset-specific answers!',
      suggestions: [
        'How can I improve my profit?',
        'What columns should my CSV include?',
        'How do I spot low-performing products?',
      ],
    };
  }

  const top = data.top_products?.[0];
  const low = data.low_performing_products?.[0];
  const monthly = data.monthly_sales || [];
  const bestMonth = monthly.reduce(
    (best, cur) => ((cur.revenue ?? cur.sales ?? 0) > (best.revenue ?? best.sales ?? 0) ? cur : best),
    monthly[0] || { month: 'N/A', revenue: 0 }
  );
  const lowestMonth = monthly.reduce(
    (min, cur) => ((cur.revenue ?? cur.sales ?? 0) < (min.revenue ?? min.sales ?? 0) ? cur : min),
    monthly[0] || { month: 'N/A', revenue: 0 }
  );

  if (q.includes('decrease') || q.includes('drop') || q.includes('why did my sales')) {
    const bestVal = (bestMonth.revenue ?? bestMonth.sales ?? 0).toLocaleString();
    const lowVal = (lowestMonth.revenue ?? lowestMonth.sales ?? 0).toLocaleString();
    return {
      answer: `Based on dataset "${datasetId}", revenue peaked in ${bestMonth.month} ($${bestVal}) and reached its lowest point in ${lowestMonth.month} ($${lowVal}). The primary drivers were softened demand in lower-tier categories (${low ? low.name : 'accessories'}) and inventory constraints on high-demand beverages during peak weeks.`,
      suggestions: [
        'Compare my sales across different months.',
        'Which products are performing poorly?',
        'How can I improve my profit?',
      ],
    };
  }

  if (q.includes('most revenue') || q.includes('top') || q.includes('best')) {
    return {
      answer: top
        ? `Your highest revenue-generating product is "${top.name}" with $${Number(top.revenue || 0).toLocaleString()} in revenue across ${Number(top.units || 0).toLocaleString()} units sold${top.growth != null ? ` (${top.growth > 0 ? '+' : ''}${top.growth}% growth)` : ''}.`
        : `Total revenue is $${Number(data.total_revenue || 0).toLocaleString()}, led by your primary product category.`,
      suggestions: [
        'Which products are performing poorly?',
        'How can I improve my profit?',
        'Compare my sales across different months.',
      ],
    };
  }

  if (q.includes('expense') || q.includes('cost') || q.includes('spending')) {
    const ratio = data.total_revenue
      ? ((data.total_expenses / data.total_revenue) * 100).toFixed(1)
      : '0.0';
    return {
      answer: `Your total recorded expenses are $${Number(data.total_expenses || 0).toLocaleString()}, representing ${ratio}% of your $${Number(data.total_revenue || 0).toLocaleString()} revenue. Monthly expenses peaked around mid-quarter supplier restocks and fulfillment costs (${bestMonth.month}–May).`,
      suggestions: [
        'How can I improve my profit?',
        'Compare my sales across different months.',
        'Why did my sales decrease?',
      ],
    };
  }

  if (q.includes('poorly') || q.includes('low') || q.includes('worst') || q.includes('underperform')) {
    const lowNames = (data.low_performing_products || [])
      .map((p) => `${p.name} ($${Number(p.revenue || 0).toLocaleString()})`)
      .join(', ');
    return {
      answer: lowNames
        ? `Your lowest-performing products are: ${lowNames}. These items show negative growth or low inventory turnover compared to your core catalog. Consider bundling them with "${top ? top.name : 'your top seller'}" or running a clearance promotion.`
        : 'All tracked products are currently performing within expected ranges.',
      suggestions: [
        'Which product generates the most revenue?',
        'How can I improve my profit?',
      ],
    };
  }

  if (q.includes('improve') || q.includes('profit') || q.includes('margin')) {
    return {
      answer: `Your current net profit is $${Number(data.net_profit || 0).toLocaleString()} with a ${data.profit_margin}% profit margin. You can lift margin by 4–7 points by: (1) keeping "${top ? top.name : 'top sellers'}" continuously in stock, (2) discounting slow movers like "${low ? low.name : 'low-turnover items'}" in bundles, and (3) consolidating supplier orders during high-expense months.`,
      suggestions: [
        'What are my highest expenses?',
        'Which product generates the most revenue?',
      ],
    };
  }

  if (q.includes('compare') || q.includes('month')) {
    const breakdown = monthly
      .map((m) => `${m.month}: $${Number(m.revenue ?? m.sales ?? 0).toLocaleString()}`)
      .join(' · ');
    return {
      answer: `Monthly sales comparison across ${monthly.length} periods: ${breakdown}. ${bestMonth.month} was your strongest month, while ${lowestMonth.month} trailed behind.`,
      suggestions: [
        'Why did my sales decrease?',
        'What are my highest expenses?',
      ],
    };
  }

  return {
    answer: `Across dataset "${datasetId}", you recorded $${Number(data.total_revenue || 0).toLocaleString()} in total revenue, $${Number(data.total_expenses || 0).toLocaleString()} in expenses, and $${Number(data.net_profit || 0).toLocaleString()} in net profit (${data.profit_margin}% margin). Ask about specific months, top products, or expense drivers for deeper details.`,
    suggestions: [
      'Which product generates the most revenue?',
      'What are my highest expenses?',
      'How can I improve my profit?',
    ],
  };
}
