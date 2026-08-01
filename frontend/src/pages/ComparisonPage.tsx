import { useEffect, useState } from 'react';
import axios from 'axios';
import { Card, SectionHeader, LoadingSpinner, KpiCard } from '../components/UI';

interface GroupData {
  label: string;
  count: number;
  mean?: number;
  std?: number;
  rate?: number;
  conversions?: number;
}

interface ApiResult {
  group_a: GroupData;
  group_b: GroupData;
  difference?: number;
  lift_percent?: number;
  p_value: number;
  significant: boolean;
  decision: string;
  t_statistic?: number;
  z_statistic?: number;
  effect_size?: number;
  confidence_interval: [number, number];
}

export default function ComparisonPage() {
  const [amazon, setAmazon] = useState<ApiResult | null>(null);
  const [instacart, setInstacart] = useState<ApiResult | null>(null);
  const [retailrocket, setRetailrocket] = useState<ApiResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      axios.get('http://localhost:5000/api/amazon/ab-test'),
      axios.get('http://localhost:5000/api/instacart/ab-test'),
      axios.get('http://localhost:5000/api/retailrocket/ab-test'),
    ])
      .then(([a, i, r]) => {
        setAmazon(a.data);
        setInstacart(i.data);
        setRetailrocket(r.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ paddingLeft: '240px' }}>
      <LoadingSpinner message="Loading all A/B test results..." />
    </div>
  );

  if (!amazon || !instacart || !retailrocket) return (
    <div className="min-h-screen flex items-center justify-center" style={{ paddingLeft: '240px' }}>
      <p className="text-slate-400">Failed to load comparison data.</p>
    </div>
  );

  const rows = [
    {
      dataset: 'Amazon Fine Food Reviews',
      question: 'Do positive reviews provide more value than low-rated reviews?',
      groupA: `${amazon.group_a.label}`,
      groupB: `${amazon.group_b.label}`,
      metric: 'Helpfulness Ratio\n(Numerator / Denominator)',
      test: 'Welch\nT-Test',
      statistic: `t = ${amazon.t_statistic}`,
      pvalue: amazon.p_value < 0.0001 ? '< 0.0001' : String(amazon.p_value),
      decision: amazon.decision,
      significant: amazon.significant,
      color: '#f59e0b',
      metricA: `${amazon.group_a.mean}`,
      metricB: `${amazon.group_b.mean}`,
      diff: `+${amazon.difference}`,
      effectSize: amazon.effect_size != null ? `Cohen's d = ${amazon.effect_size}` : '—',
      ci: `[${amazon.confidence_interval[0]}, ${amazon.confidence_interval[1]}]`,
      insight: amazon.significant
        ? `Positive reviews are statistically more helpful (mean diff = ${amazon.difference}). Platforms should surface high-rated reviews prominently.`
        : 'No significant difference found in helpfulness between positive and low-rated reviews.',
    },
    {
      dataset: 'Instacart Market Basket',
      question: 'Do returning customers purchase larger baskets than first-time customers?',
      groupA: `${instacart.group_a.label}`,
      groupB: `${instacart.group_b.label}`,
      metric: 'Basket Size\n(Products per Order)',
      test: 'Welch\nT-Test',
      statistic: `t = ${instacart.t_statistic}`,
      pvalue: instacart.p_value < 0.0001 ? '< 0.0001' : String(instacart.p_value),
      decision: instacart.decision,
      significant: instacart.significant,
      color: '#10b981',
      metricA: `${instacart.group_a.mean} items`,
      metricB: `${instacart.group_b.mean} items`,
      diff: `+${instacart.difference} items`,
      effectSize: instacart.effect_size != null ? `Cohen's d = ${instacart.effect_size}` : '—',
      ci: `[${instacart.confidence_interval[0]}, ${instacart.confidence_interval[1]}]`,
      insight: instacart.significant
        ? `Returning customers buy ${instacart.difference} more items per order on average. Loyalty programs have measurable basket-size ROI.`
        : 'No significant basket size difference found between first-time and returning customers.',
    },
    {
      dataset: 'RetailRocket E-Commerce',
      question: 'Does repeated product exposure increase purchase probability?',
      groupA: `${retailrocket.group_a.label}`,
      groupB: `${retailrocket.group_b.label}`,
      metric: 'Conversion Rate\n(Buyers / Total Users)',
      test: 'Proportion\nZ-Test',
      statistic: `z = ${retailrocket.z_statistic}`,
      pvalue: retailrocket.p_value < 0.0001 ? '< 0.0001' : String(retailrocket.p_value),
      decision: retailrocket.decision,
      significant: retailrocket.significant,
      color: '#6384ff',
      metricA: `${((retailrocket.group_a.rate ?? 0) * 100).toFixed(3)}%`,
      metricB: `${((retailrocket.group_b.rate ?? 0) * 100).toFixed(3)}%`,
      diff: `+${retailrocket.lift_percent}% lift`,
      effectSize: `Lift = +${retailrocket.lift_percent}%`,
      ci: `[${retailrocket.confidence_interval[0]}, ${retailrocket.confidence_interval[1]}]`,
      insight: retailrocket.significant
        ? `Multi-view users convert ${retailrocket.lift_percent}% more than single-view users. Retargeting and re-exposure campaigns drive significant lift.`
        : 'No significant conversion rate difference found between single and multi-view users.',
    },
  ];

  const allSignificant = rows.every(r => r.significant);

  const keyFindings = [
    {
      icon: '★',
      title: 'Review Quality Matters',
      body: amazon.significant
        ? `Positive Amazon reviews have a mean helpfulness ratio of ${amazon.group_b.mean} vs ${amazon.group_a.mean} for low-rated ones — statistically validating quality-based recommendation systems.`
        : 'No significant difference in helpfulness ratio was found between high and low-rated Amazon reviews.',
    },
    {
      icon: '🛒',
      title: 'Loyalty Drives Revenue',
      body: instacart.significant
        ? `Returning Instacart customers buy ${instacart.difference} more products per order (${instacart.group_b.mean} vs ${instacart.group_a.mean}) — a direct business case for retention investment.`
        : 'Instacart data did not show a significant basket size difference between new and returning customers.',
    },
    {
      icon: '⚡',
      title: 'Familiarity Effect is Real',
      body: retailrocket.significant
        ? `RetailRocket multi-view users convert at ${((retailrocket.group_b.rate ?? 0) * 100).toFixed(3)}% vs ${((retailrocket.group_a.rate ?? 0) * 100).toFixed(3)}% — a ${retailrocket.lift_percent}% lift. Retargeting works.`
        : 'Repeated product views did not show a statistically significant conversion lift in this dataset.',
    },
    {
      icon: allSignificant ? '✓' : '~',
      title: allSignificant ? 'All 3 H₀ Rejected' : 'Mixed Results',
      body: allSignificant
        ? 'All three null hypotheses were rejected at α = 0.05. Each dataset yielded actionable, statistically significant insights.'
        : `${rows.filter(r => r.significant).length} of 3 null hypotheses rejected at α = 0.05.`,
    },
  ];

  return (
    <div className="min-h-screen" style={{ paddingLeft: '240px' }}>
      <div className="px-8 py-10">

        {/* Header */}
        <div className="mb-8">
          <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full mb-3"
            style={{ background: 'rgba(99,132,255,0.15)', color: '#8fa4ff', border: '1px solid rgba(99,132,255,0.25)' }}>
            Cross-Dataset Comparison
          </span>
          <h1 className="text-3xl font-bold text-slate-100 mb-2">
            A/B Testing Results<br />
            <span className="gradient-text">Summary & Comparison</span>
          </h1>
          <p className="text-slate-400">Side-by-side comparison of all three datasets, hypotheses, tests, and outcomes.</p>
        </div>

        {/* Key Findings */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {keyFindings.map((f, i) => (
            <div key={i} className="stat-card rounded-xl p-5">
              <div className="text-2xl mb-3">{f.icon}</div>
              <p className="text-sm font-semibold text-slate-200 mb-2">{f.title}</p>
              <p className="text-xs text-slate-400 leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>

        {/* KPI Summary Row */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <KpiCard
            label="Amazon Helpfulness Diff"
            value={`+${amazon.difference}`}
            icon="★"
            accent="#f59e0b"
            subtitle={amazon.significant ? 'Significant ✓' : 'Not significant'}
          />
          <KpiCard
            label="Instacart Basket Diff"
            value={`+${instacart.difference} items`}
            icon="🛒"
            accent="#10b981"
            subtitle={instacart.significant ? 'Significant ✓' : 'Not significant'}
          />
          <KpiCard
            label="RetailRocket Lift"
            value={`+${retailrocket.lift_percent}%`}
            icon="⚡"
            accent="#6384ff"
            subtitle={retailrocket.significant ? 'Significant ✓' : 'Not significant'}
          />
        </div>

        {/* Comparison Table */}
        <Card className="mb-8">
          <SectionHeader title="Full Comparison Table" subtitle="All datasets, tests, and decisions in one view" />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(99,132,255,0.2)' }}>
                  {['Dataset', 'Business Question', 'Group A', 'Group B', 'Metric A', 'Metric B', 'Difference', 'Test', 'Statistic', 'P-Value', 'Effect Size', '95% CI', 'Decision'].map(col => (
                    <th key={col} className="text-left py-3 px-3 text-xs text-slate-500 uppercase tracking-wider whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className="transition-colors hover:bg-white/5"
                    style={{ borderBottom: '1px solid rgba(99,132,255,0.07)' }}>
                    <td className="py-4 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: row.color }} />
                        <span className="text-slate-200 font-medium text-xs leading-snug">{row.dataset}</span>
                      </div>
                    </td>
                    <td className="py-4 px-3 text-xs text-slate-400 max-w-[140px] leading-relaxed">{row.question}</td>
                    <td className="py-4 px-3">
                      <div className="text-xs text-slate-300 whitespace-pre-line leading-snug px-2 py-1 rounded"
                        style={{ background: 'rgba(96,165,250,0.08)', border: '1px solid rgba(96,165,250,0.15)' }}>
                        {row.groupA}
                      </div>
                    </td>
                    <td className="py-4 px-3">
                      <div className="text-xs text-slate-300 whitespace-pre-line leading-snug px-2 py-1 rounded"
                        style={{ background: 'rgba(167,139,250,0.08)', border: '1px solid rgba(167,139,250,0.15)' }}>
                        {row.groupB}
                      </div>
                    </td>
                    <td className="py-4 px-3 text-xs font-mono text-blue-300">{row.metricA}</td>
                    <td className="py-4 px-3 text-xs font-mono text-purple-300">{row.metricB}</td>
                    <td className="py-4 px-3">
                      <span className="text-xs font-mono font-semibold text-emerald-400">{row.diff}</span>
                    </td>
                    <td className="py-4 px-3">
                      <span className="text-xs px-2 py-1 rounded font-semibold whitespace-pre-line"
                        style={{ background: `${row.color}15`, color: row.color, border: `1px solid ${row.color}30` }}>
                        {row.test}
                      </span>
                    </td>
                    <td className="py-4 px-3">
                      <span className="text-xs font-mono text-slate-300">{row.statistic}</span>
                    </td>
                    <td className="py-4 px-3">
                      <span className="text-xs font-mono px-2 py-1 rounded"
                        style={{ background: 'rgba(99,132,255,0.1)', color: '#8fa4ff', border: '1px solid rgba(99,132,255,0.2)' }}>
                        {row.pvalue}
                      </span>
                    </td>
                    <td className="py-4 px-3 text-xs text-slate-400 whitespace-nowrap">{row.effectSize}</td>
                    <td className="py-4 px-3 text-xs font-mono text-slate-500 whitespace-nowrap">{row.ci}</td>
                    <td className="py-4 px-3">
                      <span className={`text-xs px-2 py-1 rounded font-semibold ${row.significant ? 'text-emerald-400 bg-emerald-400/10' : 'text-amber-400 bg-amber-400/10'}`}>
                        {row.decision}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Dataset Deep Dive Cards */}
        <div className="space-y-5 mb-8">
          {rows.map((row, i) => (
            <div key={i} className="glass rounded-xl p-6" style={{ border: `1px solid ${row.color}20` }}>
              <div className="flex items-start gap-4">
                <div className="w-1 self-stretch rounded-full flex-shrink-0" style={{ background: row.color }} />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-3 mb-3">
                    <h3 className="font-bold text-slate-100">{row.dataset}</h3>
                    <span className="text-xs px-2 py-0.5 rounded font-semibold"
                      style={{ background: `${row.color}15`, color: row.color, border: `1px solid ${row.color}30` }}>
                      {row.test.replace('\n', ' ')}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded font-semibold ${row.significant ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                      {row.decision}
                    </span>
                  </div>
                  <p className="text-sm text-slate-400 mb-4 leading-relaxed">{row.question}</p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      { label: 'Group A Result', value: row.metricA },
                      { label: 'Group B Result', value: row.metricB },
                      { label: 'Difference', value: row.diff },
                      { label: 'P-Value', value: row.pvalue },
                    ].map(item => (
                      <div key={item.label} className="rounded-lg p-3"
                        style={{ background: 'rgba(8,13,26,0.5)', border: '1px solid rgba(99,132,255,0.1)' }}>
                        <p className="text-xs text-slate-500 mb-1">{item.label}</p>
                        <p className="text-xs font-semibold font-mono text-slate-300">{item.value}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 p-3 rounded-lg"
                    style={{ background: `${row.color}08`, border: `1px solid ${row.color}15` }}>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      <span className="font-semibold" style={{ color: row.color }}>💡 Business Insight: </span>
                      {row.insight}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Methodology Comparison */}
        <Card className="mb-8">
          <SectionHeader title="Test Selection Rationale" subtitle="Why different tests were chosen for each dataset" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 rounded-xl" style={{ background: 'rgba(8,13,26,0.5)', border: '1px solid rgba(99,132,255,0.15)' }}>
              <p className="text-sm font-semibold text-slate-200 mb-3">Welch T-Test (Amazon + Instacart)</p>
              <ul className="space-y-2 text-xs text-slate-400">
                {[
                  'Outcome is continuous (ratio or count)',
                  'Comparing group means',
                  'Groups are independent',
                  'Variance may differ between groups',
                  'Welch corrects for unequal variance without assuming homogeneity',
                ].map((item, i) => (
                  <li key={i} className="flex gap-2"><span className="text-blue-400">→</span>{item}</li>
                ))}
              </ul>
            </div>
            <div className="p-5 rounded-xl" style={{ background: 'rgba(8,13,26,0.5)', border: '1px solid rgba(167,139,250,0.15)' }}>
              <p className="text-sm font-semibold text-slate-200 mb-3">Proportion Z-Test (RetailRocket)</p>
              <ul className="space-y-2 text-xs text-slate-400">
                {[
                  'Outcome is binary (purchased = 1, not purchased = 0)',
                  'Comparing proportions, not means',
                  'Large sample sizes satisfy CLT normality assumption',
                  'Z-test is the standard for comparing two proportions',
                  'Pooled proportion used as best estimate under H₀',
                ].map((item, i) => (
                  <li key={i} className="flex gap-2"><span className="text-purple-400">→</span>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </Card>

{/* Final Conclusion */}
        <div className="rounded-xl p-6"
          style={{ background: 'linear-gradient(135deg, rgba(99,132,255,0.08) 0%, rgba(167,139,250,0.05) 100%)', border: '1px solid rgba(99,132,255,0.2)' }}>
          <h3 className="font-bold text-slate-100 mb-3 text-lg">Overall Conclusion</h3>
          <p className="text-sm text-slate-300 leading-relaxed mb-4">
            Across all three e-commerce datasets, the A/B tests produced{' '}
            <strong className="text-amber-400">mixed results</strong>.{' '}
            Statistical evidence confirms that: (1) review quality significantly impacts perceived helpfulness
            (diff = {amazon.difference}, p &lt; 0.0001), (2) no statistically significant difference in basket size
            was found between first-time and returning customers (+{instacart.difference} items/order, p = {instacart.p_value}),
            and (3) repeated product exposure significantly lifts conversion rates (+{retailrocket.lift_percent}% lift, p &lt; 0.0001).
          </p>
          <p className="text-sm text-slate-400 leading-relaxed">
            Two of three findings are statistically significant (p &lt; 0.05). The Instacart result is a genuine
            null finding — the data did not support the hypothesis that returning customers buy larger baskets.
            The two confirmed findings suggest e-commerce platforms can improve key metrics through targeted
            interventions: surfacing high-quality reviews and designing retargeting campaigns around the familiarity effect.
          </p>
        </div>

      </div>
    </div>
  );
}