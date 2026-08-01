import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend
} from 'recharts';
import {
  KpiCard, SectionHeader, Card, HypothesisBox,
  FormulaBox, DecisionBanner, GroupCards, ResultsGrid,
  LoadingSpinner, ColumnTable, VivaNotes, SignificanceChart,
  LicenseBanner,
  DataAttribution
} from '../components/UI';

const COLS_ORDERS = [
  { name: 'order_id', type: 'int', used: true, reason: 'Key to join with order_products table' },
  { name: 'user_id', type: 'int', used: true, reason: 'Identifies unique customers' },
  { name: 'eval_set', type: 'string', used: false, reason: 'Train/prior/test split — not needed' },
  { name: 'order_number', type: 'int', used: true, reason: 'Defines A/B groups: 1 = first-time, >1 = returning' },
  { name: 'order_dow', type: 'int', used: false, reason: 'Day of week — not relevant to basket size' },
  { name: 'order_hour_of_day', type: 'int', used: false, reason: 'Hour — not relevant to basket size' },
  { name: 'days_since_prior_order', type: 'float', used: false, reason: 'Time between orders — not used in test' },
];

const COLS_PRODUCTS = [
  { name: 'order_id', type: 'int', used: true, reason: 'Join key to link products to orders' },
  { name: 'product_id', type: 'int', used: true, reason: 'Count per order to compute basket size' },
  { name: 'add_to_cart_order', type: 'int', used: false, reason: 'Cart ordering — not used' },
  { name: 'reordered', type: 'int', used: false, reason: 'Reorder flag — not used in this test' },
];

const vivaQs = [
  'How did you define "first-time" customer? — Using order_number = 1 from the orders.csv file. Each user\'s orders are numbered sequentially, so order_number = 1 is always their first purchase.',
  'What is basket size and how is it computed? — Basket size is the count of unique product_ids in a single order, calculated by groupby(order_id)[product_id].count().',
  'Why Welch T-Test for basket size? — Basket size is a continuous integer metric. We\'re comparing means of two independent groups with potentially different variances.',
  'What does a significant result mean for Instacart? — It means repeat customers statistically purchase more items per order than first-time customers, which has direct implications for retention strategy.',
  'What is Cohen\'s d for this test? — It measures the practical significance of the basket size difference. A higher Cohen\'s d means the effect is more meaningful in real-world terms.',
  'How could this insight be used? — Instacart can design loyalty programs to convert first-time buyers into repeat customers, since repeat customers drive larger baskets and more revenue.',
];

export default function InstacartPage() {
  const [abData, setAbData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('http://localhost:5000/api/instacart/ab-test')
      .then(r => { setAbData(r.data); setLoading(false); })
      .catch((err) => { console.error(err); setLoading(false); });
  }, []);


  if (loading) return (
  <div className="flex items-center justify-center" style={{ minHeight: '80vh' }}>
    <LoadingSpinner message="Running A/B test..." />
  </div>
);

  const d = abData;
  const distData = d.basket_distribution_a.values.map((v: number, i: number) => ({
    bin: v.toFixed(0),
    'First-Time': d.basket_distribution_a.counts[i],
    'Repeat': d.basket_distribution_b.counts[i],
  }));



  return (
    <div className="min-h-screen">
      <div className="px-8 py-10">

        <div className="mb-8">
          <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full mb-3"
            style={{ background: 'rgba(16,185,129,0.15)', color: '#34d399', border: '1px solid rgba(16,185,129,0.25)' }}>
            Sample Dataset 2 — Grocery Basket Behavior Study
          </span>
          <LicenseBanner
  text="CC0 (Public Domain): This publicly available dataset is used for academic statistical analysis and demonstration purposes. Attribution is provided below as an academic best practice."
/>
          <h1 className="text-3xl font-bold text-slate-100 mb-2">
            Customer Loyalty &<br />
            <span className="gradient-text">Basket Size Analysis</span>
          </h1>
          <p className="text-slate-400">Do repeat customers purchase larger baskets than first-time buyers?</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <KpiCard label="Total Orders" value="3.4M+" icon="🛒" accent="#10b981" subtitle="Instacart orders" />
          <KpiCard label="Group A (First-time Customers)" value={d.group_a.count.toLocaleString()} icon="1" accent="#60a5fa" subtitle="First-time customers" />
          <KpiCard label="Group B (Repeat Customers)" value={d.group_b.count.toLocaleString()} icon="↑" accent="#a78bfa" subtitle="Repeat customers" />
          <KpiCard label="P-Value" value={d.p_value < 0.0001 ? '< 0.0001' : d.p_value} icon={d.significant ? '✓' : '~'} accent={d.significant ? '#10b981' : '#f59e0b'} subtitle={d.significant ? 'Significant' : 'Not significant'} />
        </div>

        <Card className="mb-6">
          <SectionHeader title="Dataset Overview" badge="Step 1: Dataset Understanding" />
          <p className="text-sm text-slate-400 mb-5 leading-relaxed">
            The dataset contains 3.4M+ orders from 206,209 users. It spans multiple tables: orders (user/order metadata),
            order_products__train (product-level detail per order), and products (product catalog). We join these tables to compute basket size.
          </p>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">orders.csv columns</p>
          <ColumnTable columns={COLS_ORDERS} />
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 mt-5">order_products__train.csv columns</p>
          <ColumnTable columns={COLS_PRODUCTS} />
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Business Question" badge="Step 3: Problem Identification" />
          <div className="accent-border pl-4">
            <p className="text-lg font-semibold text-slate-200 mb-2">
              "Do Repeat Customers purchase larger baskets than first-time customers?"
            </p>
            <p className="text-sm text-slate-400 leading-relaxed">
              Customer retention is a core e-commerce KPI. If repeat customers consistently buy more items,
              investing in loyalty programs has a quantifiable ROI. This analysis provides statistical evidence to guide
              customer lifecycle strategy for Instacart and similar platforms.
            </p>
          </div>
        </Card>

        <Card className="mb-6">
          <SectionHeader title="A/B Group Creation" badge="Step 5: Group Formation" />
          <GroupCards
            groupA={{ label: d.group_a.label, count: d.group_a.count, value: d.group_a.mean, valueLabel: 'Avg Basket Size (products)' }}
            groupB={{ label: d.group_b.label, count: d.group_b.count, value: d.group_b.mean, valueLabel: 'Avg Basket Size (products)' }}
          />
          <div className="mt-4 p-4 rounded-lg text-sm text-slate-400"
            style={{ background: 'var(--surface-sunken)', border: '1px solid rgba(99,132,255,0.1)' }}>
            <strong className="text-slate-300">Grouping logic:</strong> The orders table contains order_number which monotonically
            increases per user. order_number = 1 identifies each user's very first purchase. order_number &gt; 1 identifies all subsequent orders.
          </div>
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Feature Engineering: Basket Size" badge="Step 4: Feature Engineering" />
          <FormulaBox
            title="Basket Size Calculation"
            formula="Basket Size = count(product_id) per order_id"
            variables={[
              { symbol: 'order_id', description: 'Unique identifier for each order transaction' },
              { symbol: 'product_id', description: 'Each row in order_products represents one product in that order' },
              { symbol: 'count()', description: 'Number of unique products in the order = basket size' },
            ]}
          />
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Hypothesis Formulation" badge="Step 6: Hypothesis" />
          <HypothesisBox
            h0="The average basket size of first-time customers equals the average basket size of Repeat Customers."
            h1="Repeat Customers (order_number > 1) purchase significantly larger baskets than first-time customers."
            formula0="H₀: μ_A = μ_B"
            formula1="H₁: μ_B > μ_A"
            explanation="Repeat customers have familiarity with the platform, existing shopping lists, and established routines. This gives a directional expectation that they will purchase more items per visit."
          />
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Statistical Test: Welch T-Test" badge="Step 7: Test Selection" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <p className="text-sm text-slate-400 mb-4 leading-relaxed">
                <strong className="text-slate-300">Why Welch T-Test?</strong> Basket size is a continuous numeric variable.
                We compare the mean basket sizes of two independent groups. The groups have very different sizes
                (first-time = 206K orders, returning/repeat customers = 3.2M+ orders), making Welch more appropriate than Student's t-test.
              </p>
            </div>
            <FormulaBox
              title="Welch T-Test Formula"
              formula={
  <div
    className="flex items-center justify-center gap-3"
    style={{
      color: "#a78bfa",
      fontFamily: "JetBrains Mono, monospace",
      fontSize: "22px",
    }}
  >
    <span>t =</span>

    <div className="flex flex-col items-center">
      <span
        style={{
          borderBottom: "2px solid #a78bfa",
          padding: "0 16px 6px",
          minWidth: "260px",
          textAlign: "center",
        }}
      >
        x̄<sub>A</sub> − x̄<sub>B</sub>
      </span>

      <span
        style={{
          paddingTop: "8px",
          textAlign: "center",
        }}
      >
        s<sub>p</sub> √(1/n<sub>A</sub> + 1/n<sub>B</sub>)
      </span>
    </div>
  </div>
}
              variables={[
                { symbol: 'x̄_A, x̄_B', description: 'Mean basket sizes for each group' },
                { symbol: 's_A², s_B²', description: 'Sample variances' },
                { symbol: 'n_A, n_B', description: 'Number of orders per group' },
              ]}
            />
          </div>
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Test Results" badge="Step 8–9: Results & Decision" />
          <ResultsGrid items={[
            { label: 'Group A Mean', value: d.group_a.mean },
            { label: 'Group B Mean', value: d.group_b.mean },
            { label: 'Difference', value: `+${d.difference}` },
            { label: 'T-Statistic', value: d.t_statistic, highlight: true },
            { label: 'P-Value', value: d.p_value < 0.0001 ? '< 0.0001' : d.p_value, highlight: true },
            { label: "Cohen's d", value: d.effect_size },
            { label: '95% CI Low', value: d.confidence_interval[0] },
            { label: '95% CI High', value: d.confidence_interval[1] },
            { label: 'Group A Std', value: d.group_a.std },
          ]} />
          <div className="mt-5">
            <DecisionBanner
              significant={d.significant}
              pValue={d.p_value}
              decision={d.decision}
              conclusion={
                d.significant
                  ? `Repeat customers purchase on average ${d.difference} more products per order than first-time customers. This difference is statistically significant. Instacart should invest heavily in converting first-time buyers to repeat customers through loyalty incentives, targeted promotions, and personalized re-engagement campaigns.`
                  : 'Insufficient evidence to conclude that repeat customers have larger baskets. Further analysis may be required.'
              }
            />
          </div>
        </Card>

        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
          <Card>
            <SectionHeader title="Basket Size Distribution" subtitle="Products per order by group" />
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={distData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,132,255,0.08)" />
                <XAxis dataKey="bin" tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#0f1629', border: '1px solid rgba(99,132,255,0.2)', borderRadius: '8px', color: '#e2e8f0' }} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#64748b' }} />
                <Line type="monotone" dataKey="First-Time" stroke="#60a5fa" dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="Repeat" stroke="#a78bfa" dot={false} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          

          <Card>
            <SectionHeader title="Customer Type Split" />
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={[
                  { name: 'First-Time (Group A)', value: d.group_a.count },
                  { name: 'Repeat Customers (Group B)', value: d.group_b.count }
                ]} cx="50%" cy="50%" outerRadius={80} dataKey="value"
                  label={({ percent }: any) => `${((percent ?? 0) * 100).toFixed(1)}%`}>
                  <Cell fill="#60a5fa" />
                  <Cell fill="#a78bfa" />
                </Pie>
                <Tooltip contentStyle={{ background: '#0f1629', border: '1px solid rgba(99,132,255,0.2)', borderRadius: '8px', color: '#e2e8f0' }} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#64748b' }} />
              </PieChart>
            </ResponsiveContainer>
          </Card>

        <Card className="mb-6">
          <SectionHeader title="Average Basket Size — Significance Test" subtitle="Bell curve, alpha markers, and rejection region" />
          <SignificanceChart
            meanA={d.group_a.mean} stdA={d.group_a.std} nA={d.group_a.count} labelA="Group A (First-Time)"
            meanB={d.group_b.mean} stdB={d.group_b.std} nB={d.group_b.count} labelB="Group B (Repeat Customers)"
            statistic={d.t_statistic} pValue={d.p_value} significant={d.significant}
          />
        </Card>

          <Card>
            <SectionHeader title="Boxplot Summary" subtitle="Five-number summary" />
            <div className="space-y-4 mt-2">
              {[
                { label: 'Group A (First-Time)', data: d.boxplot.group_a, color: '#60a5fa' },
                { label: 'Group B (Repeat Customers)', data: d.boxplot.group_b, color: '#a78bfa' },
              ].map(({ label, data, color }) => (
                <div key={label} className="p-4 rounded-xl" style={{ background: 'var(--surface-sunken)', border: `1px solid ${color}25` }}>
                  <p className="text-xs font-semibold mb-2" style={{ color }}>{label}</p>
                  <div className="flex gap-4 flex-wrap text-xs">
                    {[['Min', data.min], ['Q1', data.q1], ['Median', data.median], ['Q3', data.q3], ['Max', data.max]].map(([k, v]) => (
                      <div key={k as string} className="text-center">
                        <p className="text-slate-500">{k as string}</p>
                        <p className="font-mono text-slate-300">{v}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Card className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-200 mb-1">Download Report</p>
              <p className="text-xs text-slate-500">Export complete Instacart A/B test results</p>
            </div>
            <button onClick={() => {
              const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a'); a.href = url; a.download = 'instacart_ab_test_results.json'; a.click();
            }} className="px-5 py-2 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90"
              style={{ background: 'linear-gradient(135deg,#6384ff,#a78bfa)' }}>
              ↓ Download JSON
            </button>
          </div>
        </Card>

        <VivaNotes notes={vivaQs} />
<DataAttribution
  source="Instacart Market Basket Analysis (Kaggle)"
  url="https://www.kaggle.com/datasets/psparks/instacart-market-basket-analysis"
  citation='psparks. "Instacart Market Basket Analysis." Kaggle Dataset (CC0: Public Domain).'
  note="Used solely for academic research, statistical analysis, and demonstration purposes. This project is not affiliated with, endorsed by, or sponsored by Instacart or Kaggle."
/>
      </div>
    </div>
  );
}
