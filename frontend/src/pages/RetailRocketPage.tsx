import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
  Legend,
} from 'recharts';
import {
  KpiCard, SectionHeader, Card, HypothesisBox,
  FormulaBox, DecisionBanner, ResultsGrid,
  LoadingSpinner, ColumnTable, VivaNotes, SignificanceChart, DataAttribution, LicenseBanner
} from '../components/UI';

const COLS = [
  { name: 'timestamp', type: 'int', used: false, reason: 'Unix time — not used in grouping or conversion test' },
  { name: 'visitorid', type: 'int', used: true, reason: 'Identifies unique users for group assignment and conversion check' },
  { name: 'event', type: 'string', used: true, reason: 'Classifies each action: view, addtocart, transaction' },
  { name: 'itemid', type: 'int', used: true, reason: 'Used to count views per (visitor, item) pair for grouping' },
  { name: 'transactionid', type: 'float', used: true, reason: 'Non-null when event = transaction — confirms purchase' },
];

const vivaQs = [
  'What is a Two-Proportion Z-Test? — It compares two independent proportions (conversion rates) to determine if the difference is statistically significant. Used when the outcome is binary (purchased or not).',
  'How did you define "multiple view" users? — By counting the number of view events per (visitorid, itemid) pair. Users who viewed the same item more than once are in Group B.',
  'What is the Familiarity Effect? — A psychological principle where repeated exposure to a stimulus increases positive response. In e-commerce, seeing a product multiple times increases purchase likelihood.',
  'What is Lift %? — Lift = ((Conversion B - Conversion A) / Conversion A) × 100. It shows how much better Group B converts relative to Group A.',
  'Why is the outcome binary? — A user either made a transaction (1) or didn\'t (0). Binary outcomes require proportion-based tests like Z-test, not continuous metric tests like T-test.',
  'What is a conversion funnel? — The sequence of steps a user takes from visiting a site → viewing a product → adding to cart → completing a purchase. Funnel analysis shows dropout at each stage.',
];

export default function RetailRocketPage() {
  const [abData, setAbData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('http://localhost:5000/api/retailrocket/ab-test')
      .then(r => { setAbData(r.data); setLoading(false); })
      .catch((err) => { console.error(err); setLoading(false); });
  }, []);


 if (loading) return (
  <div className="flex items-center justify-center" style={{ minHeight: '80vh' }}>
    <LoadingSpinner message="Running A/B test..." />
  </div>
);

  const d = abData;
  const eventDist = Object.entries(d.event_distribution).map(([k, v]) => ({
    name: k.charAt(0).toUpperCase() + k.slice(1),
    value: Number(v),
    fill: k === 'view' ? '#6384ff' : k === 'addtocart' ? '#a78bfa' : '#10b981'
  }));

  const funnelData = [
    { name: 'All Visitors', value: d.funnel.total_visitors, fill: '#334155' },
    { name: 'Product Viewers', value: d.funnel.viewers, fill: '#6384ff' },
    { name: 'Repeat Viewers (Group B)', value: d.funnel.repeat_viewers, fill: '#a78bfa' },
    { name: 'Purchasers', value: d.funnel.purchasers, fill: '#10b981' },
  ];

  return (
    <div className="min-h-screen">
      <div className="px-8 py-10">

        <div className="mb-8">
          <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full mb-3"
            style={{ background: 'rgba(99,132,255,0.15)', color: '#8fa4ff', border: '1px solid rgba(99,132,255,0.25)' }}>
            Sample Dataset 3 — Retail E-Commerce
          </span>
          <h1 className="text-3xl font-bold text-slate-100 mb-2">
            Product Exposure &<br />
            <span className="gradient-text">Conversion Analysis</span>
          </h1>
          <p className="text-slate-400">Does repeated product exposure increase purchase probability?</p>
        </div>

<LicenseBanner
  text="CC BY-NC-SA 4.0: Attribution required. Non-commercial use only. Derivative works must be shared under the same license."
/>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <KpiCard label="Total Events" value="2.7M+" icon="⚡" accent="#6384ff" subtitle="Visitor interactions" />
          <KpiCard label="Conversion Rate (Group A)" value={`${(d.group_a.rate * 100).toFixed(3)}%`} icon="↓" accent="#60a5fa" subtitle="Single view users" />
          <KpiCard label="Conversion Rate (Group B)" value={`${(d.group_b.rate * 100).toFixed(3)}%`} icon="↑" accent="#a78bfa" subtitle="Multi-view users" />
          <KpiCard label="Lift" value={`+${d.lift_percent}%`} icon="🚀" accent="#10b981" subtitle="Group B vs Group A" />
        </div>

        <Card className="mb-6">
          <SectionHeader title="Dataset Overview" badge="Step 1: Dataset Understanding" />
          <p className="text-sm text-slate-400 mb-5 leading-relaxed">
            The Retail E-Commerce dataset contains 2.7M+ behavioral events from an e-commerce site over 4.5 months.
            Each row is one user action: <em>view</em> (product page visited), <em>addtocart</em> (added to cart), or <em>transaction</em> (purchased).
            We use this to study whether repeated exposure to the same product significantly increases purchase likelihood.
          </p>
          <ColumnTable columns={COLS} />
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Business Question" badge="Step 3: Problem Identification" />
          <div className="accent-border pl-4">
            <p className="text-lg font-semibold text-slate-200 mb-2">
              "Does repeated product exposure increase purchase probability?"
            </p>
            <p className="text-sm text-slate-400 leading-relaxed">
              The <strong className="text-slate-300">Familiarity Effect</strong> (also known as the mere exposure effect) suggests that
              repeated encounters with a product reduce perceived risk and increase comfort with purchasing.
              If multi-view users convert at higher rates, e-commerce platforms should design retargeting and
              recommendation strategies to maximize product re-exposure.
            </p>
          </div>
        </Card>

        <Card className="mb-6">
          <SectionHeader title="A/B Group Creation" badge="Step 5: Group Formation" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: 'Group A', sub: d.group_a.label, color: '#60a5fa', detail: 'Viewed any product exactly once', count: d.group_a.count, conv: d.group_a.conversions, rate: d.group_a.rate },
              { label: 'Group B', sub: d.group_b.label, color: '#a78bfa', detail: 'Viewed the same product more than once', count: d.group_b.count, conv: d.group_b.conversions, rate: d.group_b.rate },
            ].map(g => (
              <div key={g.label} className="rounded-xl p-5"
                style={{ background: 'var(--surface-sunken)', border: `1px solid ${g.color}30` }}>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: g.color }} />
                  <span className="text-xs font-semibold" style={{ color: g.color }}>{g.label}</span>
                </div>
                <p className="text-xs text-slate-500 mb-1">{g.sub}</p>
                <p className="text-sm text-slate-400 mb-3 text-xs">{g.detail}</p>
                <div className="grid grid-cols-3 gap-3 text-center">
                  {[['Users', g.count.toLocaleString()], ['Buyers', g.conv.toLocaleString()], ['Conv. Rate', `${(g.rate * 100).toFixed(3)}%`]].map(([k, v]) => (
                    <div key={k as string}>
                      <p className="text-xs text-slate-500">{k as string}</p>
                      <p className="text-sm font-bold text-slate-200">{v as string}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 p-4 rounded-lg text-sm text-slate-400"
            style={{ background: 'var(--surface-sunken)', border: '1px solid rgba(99,132,255,0.1)' }}>
            <strong className="text-slate-300">Grouping logic:</strong> For each (visitorid, itemid) pair, we count the number of "view" events.
            If count = 1 → Group A. If count &gt; 1 → Group B. Users can only be in one group.
            Purchase flag = 1 if that visitor appears in any transaction event.
          </div>
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Feature Engineering" badge="Step 4: Feature Engineering" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormulaBox
              title="Purchase Flag"
              formula="Purchase = 1 if event == 'transaction'\nPurchase = 0 otherwise"
              variables={[
                { symbol: 'event', description: 'The type of user interaction recorded' },
                { symbol: 'transaction', description: 'Indicates a completed purchase event' },
              ]}
            />
            <FormulaBox
              title="Conversion Rate"
              formula="Conversion Rate = Purchasing Users / Total Users"
              variables={[
                { symbol: 'Purchasing Users', description: 'Users who completed at least one transaction' },
                { symbol: 'Total Users', description: 'All users in the group (Group A or Group B)' },
              ]}
            />
          </div>
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Hypothesis Formulation" badge="Step 6: Hypothesis" />
          <HypothesisBox
            h0="The conversion rate of single-view users equals the conversion rate of multiple-view users."
            h1="Users who view a product multiple times have a significantly higher conversion rate than single-view users."
            formula0="H₀: p_A = p_B"
            formula1="H₁: p_B > p_A"
            explanation="Multiple exposures to the same product reflect greater interest and intent. The Familiarity Effect predicts higher conversion. Our one-tailed hypothesis aligns with this directional expectation."
          />
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Statistical Test: Two-Proportion Z-Test" badge="Step 7: Test Selection" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <p className="text-sm text-slate-400 mb-4 leading-relaxed">
                <strong className="text-slate-300">Why Z-Test for Proportions?</strong><br />
                Our outcome (purchased / not purchased) is binary. We are comparing two proportions
                (conversion rates), not means. With large sample sizes, the sampling distribution of the
                difference in proportions is approximately normal — satisfying Z-test requirements.
              </p>
            </div>
            <FormulaBox
title="Two-Proportion Z-Test"
formula={
<div
    className="flex items-center gap-3"
    style={{
        color:"#a78bfa",
        fontFamily:"JetBrains Mono, monospace",
        fontSize:"26px"
    }}
>

<span>Z =</span>

<div className="flex flex-col items-center">

<span
style={{
borderBottom:"2px solid #a78bfa",
padding:"0 18px 6px"
}}
>
p̂<sub>A</sub> − p̂<sub>B</sub>
</span>

<span className="pt-2">
SE
</span>

</div>

</div>
}
              variables={[
                { symbol: 'p̂_A, p̂_B', description: 'Observed conversion rates for each group' },
                { symbol: 'SE', description: 'Standard error = √[p̂(1−p̂)(1/n_A + 1/n_B)]' },
                { symbol: 'p̂ (pooled)', description: '(conversions_A + conversions_B) / (n_A + n_B)' },
              ]}
            />
          </div>
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Test Results" badge="Step 8-9: Results & Decision" />
          <ResultsGrid items={[
            { label: 'Conv. Rate A', value: `${(d.group_a.rate * 100).toFixed(4)}%` },
            { label: 'Conv. Rate B', value: `${(d.group_b.rate * 100).toFixed(4)}%` },
            { label: 'Lift', value: `+${d.lift_percent}%` },
            { label: 'Z-Statistic', value: d.z_statistic, highlight: true },
            { label: 'P-Value', value: d.p_value < 0.0001 ? '< 0.0001' : d.p_value, highlight: true },
            { label: '95% CI Low', value: d.confidence_interval[0] },
            { label: '95% CI High', value: d.confidence_interval[1] },
            { label: 'Group A n', value: d.group_a.count.toLocaleString() },
            { label: 'Group B n', value: d.group_b.count.toLocaleString() },
          ]} />
          <div className="mt-5">
            <DecisionBanner
              significant={d.significant}
              pValue={d.p_value}
              decision={d.decision}
              conclusion={
                d.significant
                  ? `Multi-view users (Group B) convert at a rate ${d.lift_percent}% higher than single-view users (Group A). This is highly statistically significant. Retailers should invest in retargeting campaigns, "recently viewed" sections, and push notification strategies to increase product re-exposure.`
                  : 'No significant difference in conversion rates between single and multi-view users was found.'
              }
            />
          </div>
        </Card>

        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
          
        <Card className="mb-6">
          <SectionHeader title="Conversion Rate — Significance Test" subtitle="Bell curve, alpha markers, and rejection region" />
          <SignificanceChart
            meanA={d.group_a.rate} stdA={Math.sqrt(d.group_a.rate * (1 - d.group_a.rate) / d.group_a.count)} nA={d.group_a.count} labelA="Single View Users"
            meanB={d.group_b.rate} stdB={Math.sqrt(d.group_b.rate * (1 - d.group_b.rate) / d.group_b.count)} nB={d.group_b.count} labelB="Multiple View Users"
            statistic={d.z_statistic} pValue={d.p_value} significant={d.significant}
          />
        </Card>

    <Card>
  <SectionHeader title="Event Distribution" subtitle="All interactions by type" />
  <ResponsiveContainer width="100%" height={280}>
    <PieChart>
      <Pie
        data={eventDist}
        cx="50%"
        cy="45%"
        outerRadius="65%"
        dataKey="value"
        label={false}
      >
        {eventDist.map((entry, idx) => <Cell key={idx} fill={entry.fill} />)}
      </Pie>
      <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'var(--text-primary)' }} />
      <Legend
        verticalAlign="bottom"
        align="center"
        formatter={(value: string, entry: any) => {
          const total = eventDist.reduce((s, d) => s + d.value, 0);
          const pct = ((entry.payload.value / total) * 100).toFixed(2);
          return `${value} (${pct}%)`;
        }}
        wrapperStyle={{ fontSize: '12px', color: 'var(--text-secondary)' }}
      />
    </PieChart>
  </ResponsiveContainer>
</Card>

          {/* Conversion Funnel */}
          <Card className="md:col-span-2">
            <SectionHeader title="Conversion Funnel" subtitle="User journey from visit to purchase" />
            <div className="flex flex-col gap-2 py-4">
              {funnelData.map((step) => {
                const pct = ((step.value / funnelData[0].value) * 100).toFixed(1);
                const width = `${Math.max(20, (step.value / funnelData[0].value) * 100)}%`;
                return (
                  <div key={step.name} className="flex items-center gap-4">
                    <div className="text-xs text-slate-500 w-40 text-right">{step.name}</div>
                    <div className="flex-1 relative h-9 rounded-lg overflow-hidden"
                      style={{ background: 'var(--surface-sunken)' }}>
                      <div className="absolute left-0 top-0 h-full rounded-lg transition-all flex items-center px-3"
                        style={{ width, background: step.fill + 'cc' }}>
                        <span className="text-xs font-semibold text-white">{step.value.toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="text-xs text-slate-400 w-12 text-right">{pct}%</div>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Only {((d.funnel.purchasers / d.funnel.total_visitors) * 100).toFixed(2)}% of all visitors complete a purchase — highlighting the importance of re-engagement strategies to move users through the funnel.
            </p>
          </Card>
        </div>

        <Card className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-200 mb-1">Download Report</p>
              <p className="text-xs text-slate-500">Export RetailRocket A/B test results</p>
            </div>
            <button onClick={() => {
              const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a'); a.href = url; a.download = 'retailrocket_ab_test_results.json'; a.click();
            }} className="px-5 py-2 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90"
              style={{ background: 'linear-gradient(135deg,#6384ff,#a78bfa)' }}>
              ↓ Download JSON
            </button>
          </div>
        </Card>

        <VivaNotes notes={vivaQs} />
        <DataAttribution
  source="RetailRocket E-commerce Recommender System Dataset"
  url="https://www.kaggle.com/datasets/retailrocket/ecommerce-dataset"
  citation="RetailRocket E-commerce Dataset. Distributed under the Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0) License."
  note="Used exclusively for non-commercial academic research, statistical analysis, and demonstration purposes. This project is not affiliated with, endorsed by, or sponsored by Retail Rocket or Kaggle. Any derivative work containing the dataset must comply with the CC BY-NC-SA 4.0 license."
/>
      </div>
      
    </div>
  );
}
