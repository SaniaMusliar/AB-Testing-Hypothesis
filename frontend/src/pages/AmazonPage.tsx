import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend
} from 'recharts';

import {KpiCard, SectionHeader, Card, HypothesisBox,
  FormulaBox, DecisionBanner, GroupCards, ResultsGrid,
  LoadingSpinner, ColumnTable, VivaNotes, SignificanceChart,
  DataAttribution, LicenseBanner
} from '../components/UI';

const COLS = [
  { name: 'Id', type: 'int', used: false, reason: 'Row identifier only' },
  { name: 'ProductId', type: 'string', used: false, reason: 'Product lookup — not needed for helpfulness analysis' },
  { name: 'UserId', type: 'string', used: false, reason: 'User lookup — not needed' },
  { name: 'ProfileName', type: 'string', used: false, reason: 'Text identifier' },
  { name: 'HelpfulnessNumerator', type: 'int', used: true, reason: 'Votes finding review helpful — numerator of ratio' },
  { name: 'HelpfulnessDenominator', type: 'int', used: true, reason: 'Total votes received — denominator of ratio' },
  { name: 'Score', type: 'int', used: true, reason: 'Star rating (1–5) — used to define A/B groups' },
  { name: 'Time', type: 'int', used: false, reason: 'Unix timestamp — not relevant to helpfulness' },
  { name: 'Summary', type: 'string', used: false, reason: 'Short text — not used for statistical test' },
  { name: 'Text', type: 'string', used: false, reason: 'Full review text — not used for statistical test' },
];

const PIE_COLORS = ['#ef4444', '#f97316', '#f59e0b', '#6384ff', '#a78bfa'];
const CHART_COLORS = { a: '#60a5fa', b: '#a78bfa' };

const vivaQs = [
  'Why did you use Welch T-Test instead of Student T-Test? — Because Welch does not assume equal variances between groups, which is safer when group sizes and distributions differ significantly.',
  'What is the Helpfulness Ratio and why is it capped between 0 and 1? — It is HelpfulnessNumerator / HelpfulnessDenominator. We remove rows where denominator is 0 to avoid division by zero.',
  'What does a significant p-value mean here? — It means the observed difference in average helpfulness ratios between positive and low-rated reviews is unlikely due to random chance.',
  'Why is a one-tailed test used? — Because our hypothesis is directional: we specifically predict positive reviews have higher helpfulness, not just that they differ.',
  "What is Cohen's d? — It measures effect size: the difference in means in units of standard deviation. d > 0.8 is considered a large effect.",
  'What business action does this insight support? — Platforms can boost recommendation algorithms to surface high-rated reviews first, since they are statistically more useful to customers.',
];

export default function AmazonPage() {
  const [abData, setAbData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('http://localhost:5000/api/amazon/ab-test')
      .then(r => { setAbData(r.data); setLoading(false); })
      .catch((err) => { console.error(err); setLoading(false); });
  }, []);


  if (loading) return (
  <div className="flex items-center justify-center" style={{ minHeight: '80vh' }}>
    <LoadingSpinner message="Running A/B test..." />
  </div>
);

  const d = abData;
  const scoreDist = Object.entries(d.score_distribution).map(([k, v]) => ({
    name: `${k}★`, value: Number(v), fill: PIE_COLORS[Number(k) - 1]
  }));

  const ratioDist = d.ratio_distribution_a.values.map((v: number, i: number) => ({
    bin: v.toFixed(2),
    'Group A': d.ratio_distribution_a.counts[i],
    'Group B': d.ratio_distribution_b.counts[i],
  }));

  const barData = [
    { name: 'Group A (Score ≤ 3)', mean: d.group_a.mean, fill: CHART_COLORS.a },
    { name: 'Group B (Score ≥ 4)', mean: d.group_b.mean, fill: CHART_COLORS.b },
  ];

  return (
    <div className="min-h-screen">
      <div className="px-8 py-10">

        <div className="mb-8">
          <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full mb-3"
            style={{ background: 'rgba(245,158,11,0.15)', color: '#fbbf24', border: '1px solid rgba(245,158,11,0.25)' }}>
            Sample Dataset 1 — Amazon Fine Food Reviews
          </span>
     
          <h1 className="text-3xl font-bold text-slate-100 mb-2">
            Customer Review Helpfulness<br />
            <span className="gradient-text"> Analysis</span>
          </h1>
          <p className="text-slate-400">Do positive reviews provide more value to customers?</p>
        </div>
     <LicenseBanner
  text="CC0 (Public Domain): This publicly available dataset is used for academic statistical analysis and demonstration purposes. Attribution is provided below as an academic best practice."
/>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <KpiCard label="Total Reviews" value="568,454" icon="★" accent="#f59e0b" subtitle="Amazon food reviews" />
          <KpiCard label="Group A (Score ≤ 3)" value={d.group_a.count.toLocaleString()} icon="↓" accent="#60a5fa" subtitle="Score ≤ 3" />
          <KpiCard label="Group B (Score ≥ 4)" value={d.group_b.count.toLocaleString()} icon="↑" accent="#a78bfa" subtitle="Score ≥ 4" />
          <KpiCard label="P-Value" value={d.p_value < 0.0001 ? '< 0.0001' : d.p_value} icon={d.significant ? '✓' : '~'} accent={d.significant ? '#10b981' : '#f59e0b'} subtitle={d.significant ? 'Significant' : 'Not significant'} />
        </div>

        <Card className="mb-6">
          <SectionHeader title="Dataset Overview" badge="Step 1: Dataset Understanding" />
          <p className="text-sm text-slate-400 mb-5 leading-relaxed">
            The Amazon Fine Food Reviews dataset contains over 568,454 food reviews spanning 10+ years.
            Each review includes a helpfulness vote system where users can mark a review as helpful.
            This dataset lets us study whether review quality (star rating) correlates with perceived usefulness.
          </p>
          <ColumnTable columns={COLS} />
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Business Question" badge="Step 3: Problem Identification" />
          <div className="accent-border pl-4">
            <p className="text-lg font-semibold text-slate-200 mb-2">
              "Do positive reviews provide more value to customers than low-rated reviews?"
            </p>
            <p className="text-sm text-slate-400 leading-relaxed">
              Customers read reviews before purchasing. If high-rated reviews are systematically more helpful,
              e-commerce platforms should prioritize showing positive reviews — both for sales and customer trust.
            </p>
          </div>
        </Card>

        <Card className="mb-6">
          <SectionHeader title="A/B Group Creation" badge="Step 5: Group Formation" />
          <GroupCards
            groupA={{ label: d.group_a.label, count: d.group_a.count, value: d.group_a.mean, valueLabel: 'Avg Helpfulness Ratio' }}
            groupB={{ label: d.group_b.label, count: d.group_b.count, value: d.group_b.mean, valueLabel: 'Avg Helpfulness Ratio' }}
          />
          <div className="mt-4 p-4 rounded-lg text-sm text-slate-400"
            style={{ background: 'var(--surface-sunken)', border: '1px solid rgba(99,132,255,0.1)' }}>
            <strong className="text-slate-300">Grouping logic:</strong> Reviews with Score ≤ 3 represent low/neutral sentiment.
            Reviews with Score ≥ 4 represent positive sentiment. Groups are mutually exclusive.
          </div>
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Metric: Helpfulness Ratio" badge="Step 4: Feature Engineering" />
          <FormulaBox
            title="Helpfulness Ratio Formula"
            formula="Helpfulness Ratio = HelpfulnessNumerator / HelpfulnessDenominator"
            variables={[
              { symbol: 'HelpfulnessNumerator', description: 'Number of people who found the review helpful' },
              { symbol: 'HelpfulnessDenominator', description: 'Total number of people who voted on the review' },
              { symbol: 'Ratio ∈ [0, 1]', description: 'Value of 1 = 100% of voters found it helpful' },
            ]}
          />
          <div className="mt-4 p-4 rounded-lg" style={{ background: 'var(--surface-sunken)', border: '1px solid rgba(99,132,255,0.1)' }}>
            <p className="text-xs text-slate-400">
              <strong className="text-slate-300">Example:</strong> HelpfulnessNumerator = 8, HelpfulnessDenominator = 10 → Ratio = 0.8 (80% found it helpful).
              Rows where HelpfulnessDenominator = 0 are dropped to avoid division by zero.
            </p>
          </div>
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Hypothesis Formulation" badge="Step 6: Hypothesis" />
          <HypothesisBox
            h0="There is no significant difference in average helpfulness ratio between low/neutral reviews and positive reviews."
            h1="Positive reviews (Score ≥ 4) have a significantly higher average helpfulness ratio than low/neutral reviews."
            formula0="H₀: μ_A = μ_B"
            formula1="H₁: μ_B > μ_A"
            explanation="We use a one-tailed test because our business reasoning has a clear direction: positive reviews are hypothesized to be more helpful. A two-tailed test would be appropriate only if we had no directional expectation."
          />
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Statistical Test: Welch T-Test" badge="Step 7: Test Selection" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <p className="text-sm text-slate-400 mb-4 leading-relaxed">
                We use <strong className="text-slate-300">Welch's Independent Two-Sample T-Test</strong> because:
              </p>
              <ul className="space-y-2 text-sm text-slate-400">
                {[
                  'Helpfulness Ratio is a continuous metric — not binary',
                  'Two independent groups (not paired data)',
                  'Group sizes differ significantly',
                  'Cannot assume equal variance between groups',
                  'Welch handles unequal variances correctly',
                ].map((item, i) => (
                  <li key={i} className="flex gap-2">
                    <span style={{ color: '#6384ff' }}>→</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <FormulaBox
              title="Welch T-Test Formula"
              formula={"t = (x\u0305_A \u2212 x\u0305_B)\n    \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n    \u221a(s_A\u00b2/n_A + s_B\u00b2/n_B)"}
              variables={[
                { symbol: 'x̄_A, x̄_B', description: 'Sample means of Group A and Group B' },
                { symbol: 's_A², s_B²', description: 'Sample variances of each group' },
                { symbol: 'n_A, n_B', description: 'Sample sizes of each group' },
              ]}
            />
          </div>
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Test Results" badge="Step 8–9: Results & Decision" />
          <ResultsGrid items={[
            { label: 'Group A Mean', value: d.group_a.mean },
            { label: 'Group B Mean', value: d.group_b.mean },
            { label: 'Mean Difference', value: `+${d.difference}` },
            { label: 'T-Statistic', value: d.t_statistic, highlight: true },
            { label: 'P-Value', value: d.p_value < 0.0001 ? '< 0.0001' : d.p_value, highlight: true },
            { label: "Cohen's d", value: d.effect_size },
            { label: '95% CI (lower)', value: d.confidence_interval[0] },
            { label: '95% CI (upper)', value: d.confidence_interval[1] },
            { label: 'Group A Std', value: d.group_a.std },
          ]} />
          <div className="mt-5">
            <DecisionBanner
              significant={d.significant}
              pValue={d.p_value}
              decision={d.decision}
              conclusion={
                d.significant
                  ? `Positive reviews (Score ≥ 4) have a statistically significantly higher helpfulness ratio than low/neutral reviews (Score ≤ 3). The mean difference of ${d.difference} is unlikely due to chance (p < 0.05). Platforms should prioritize displaying high-rated reviews as they are perceived as more valuable.`
                  : 'We cannot conclude that positive reviews are more helpful based on this data.'
              }
            />
          </div>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
          <Card>
            <SectionHeader title="Rating Distribution" subtitle="Review count by star rating" />
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={scoreDist} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,132,255,0.08)" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#0f1629', border: '1px solid rgba(99,132,255,0.2)', borderRadius: '8px', color: '#e2e8f0' }} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {scoreDist.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <Card>
            <SectionHeader title="Review Group Distribution" subtitle="Group A vs Group B split" />
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={[
                    { name: 'Group A (Score ≤ 3)', value: d.group_a.count },
                    { name: 'Group B (Score ≥ 4)', value: d.group_b.count }
                  ]}
                  cx="50%" cy="50%" outerRadius={80} dataKey="value"
                  label={({ percent }: any) => `${((percent ?? 0) * 100).toFixed(0)}%`}>
                  <Cell fill="#60a5fa" />
                  <Cell fill="#a78bfa" />
                </Pie>
                <Tooltip contentStyle={{ background: '#0f1629', border: '1px solid rgba(99,132,255,0.2)', borderRadius: '8px', color: '#e2e8f0' }} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#64748b' }} />
              </PieChart>
            </ResponsiveContainer>
          </Card>

                    <Card>
            <SectionHeader title="Average Helpfulness Ratio" subtitle="Group A vs Group B" />
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={barData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,132,255,0.08)" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis domain={[0, 1]} tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#0f1629', border: '1px solid rgba(99,132,255,0.2)', borderRadius: '8px', color: '#e2e8f0' }} />
                <Bar dataKey="mean" radius={[4, 4, 0, 0]}>
                  {barData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>


          <Card>
            <SectionHeader title="Helpfulness Ratio Distribution" subtitle="Shape per group" />
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={ratioDist} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,132,255,0.08)" />
                <XAxis dataKey="bin" tick={{ fill: '#64748b', fontSize: 9 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#0f1629', border: '1px solid rgba(99,132,255,0.2)', borderRadius: '8px', color: '#e2e8f0' }} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#64748b' }} />
                <Line type="monotone" dataKey="Group A" stroke="#60a5fa" dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="Group B" stroke="#a78bfa" dot={false} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        </div>

        <Card className="mb-6">
          <SectionHeader title="Average Helpfulness Ratio — Significance Test" subtitle="Bell curve, alpha markers, and rejection region" />
          <SignificanceChart
            meanA={d.group_a.mean} stdA={d.group_a.std} nA={d.group_a.count} labelA="Group A (Score ≤ 3)"
            meanB={d.group_b.mean} stdB={d.group_b.std} nB={d.group_b.count} labelB="Group B (Score ≥ 4)"
            statistic={d.t_statistic} pValue={d.p_value} significant={d.significant}
          />
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Boxplot Summary" subtitle="Five-number summary per group" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: 'Group A (Score ≤ 3)', data: d.boxplot.group_a, color: '#60a5fa' },
              { label: 'Group B (Score ≥ 4)', data: d.boxplot.group_b, color: '#a78bfa' },
            ].map(({ label, data, color }) => (
              <div key={label} className="p-4 rounded-xl" style={{ background: 'var(--surface-sunken)', border: `1px solid ${color}25` }}>
                <p className="text-xs font-semibold mb-3" style={{ color }}>{label}</p>
                <div className="flex gap-4 flex-wrap text-xs">
                  {([['Min', data.min], ['Q1', data.q1], ['Median', data.median], ['Q3', data.q3], ['Max', data.max]] as [string, number][]).map(([k, v]) => (
                    <div key={k} className="text-center">
                      <p className="text-slate-500">{k}</p>
                      <p className="font-mono text-slate-300">{Number(v).toFixed(3)}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-200 mb-1">Download Report</p>
              <p className="text-xs text-slate-500">Export complete A/B test results as JSON</p>
            </div>
            <button
              onClick={() => {
                const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a'); a.href = url; a.download = 'amazon_ab_test_results.json'; a.click();
              }}
              className="px-5 py-2 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90"
              style={{ background: 'linear-gradient(135deg,#6384ff,#a78bfa)' }}>
              ↓ Download JSON
            </button>
          </div>
        </Card>

        <VivaNotes notes={vivaQs} />
        <DataAttribution
  source="Amazon Fine Food Reviews (SNAP, Stanford)"
  url="https://www.kaggle.com/datasets/snap/amazon-fine-food-reviews"
  citation='McAuley, J., & Leskovec, J. "From Amateurs to Connoisseurs: Modeling the Evolution of User Expertise through Online Reviews." Proceedings of WWW 2013. Dataset distributed via Kaggle under CC0 (Public Domain).'
  note="Used solely for academic research, statistical analysis, and demonstration purposes. This project is not affiliated with, endorsed by, or sponsored by Amazon.com, Inc., Stanford University, SNAP, or Kaggle."
/>
      </div>
      
    </div>
    
  );
}


