import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { KpiCard, Card } from '../components/UI';
import axios from 'axios';

const datasets = [
  {
    name: 'Amazon Reviews',
    desc: 'Analyze helpfulness of positive vs. low-rated reviews using Welch T-Test',
    records: '568,454',
    test: 'Welch T-Test',
    metric: 'Helpfulness Ratio',
    path: '/amazon',
    color: '#f59e0b',
    icon: '★',
  },
  {
    name: 'Grocery Basket Analysis',
    desc: 'Compare basket sizes between first-time and returning customers',
    records: '3.4M+',
    test: 'Welch T-Test',
    metric: 'Basket Size',
    path: '/instacart',
    color: '#10b981',
    icon: '🛒',
  },
  {
    name: 'Retail E-Commerce',
    desc: 'Measure conversion rate uplift from repeated product exposure',
    records: '2.7M+',
    test: 'Proportion Z-Test',
    metric: 'Conversion Rate',
    path: '/retailrocket',
    color: '#6384ff',
    icon: '⚡',
  },
];

export default function HomePage() {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    axios.get('http://localhost:5000/api/overview/stats')
      .then(r => setStats(r.data))
      .catch(() => setStats({
        total_datasets: 3,
        total_records: '4.7M+',
        statistical_tests: 2,
        features_engineered: 3,
        hypotheses_tested: 3,
      }));
  }, []);

  return (
    <div className="min-h-screen" style={{ paddingLeft: '240px' }}>
      {/* Hero */}
      <div className="relative overflow-hidden px-8 pt-12 pb-10"
        style={{ borderBottom: '1px solid rgba(99,132,255,0.1)' }}>
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(99,132,255,0.08) 0%, transparent 70%)' }} />

        <div className="relative max-w-3xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full mb-6"
            style={{ background: 'rgba(99,132,255,0.12)', color: '#8fa4ff', border: '1px solid rgba(99,132,255,0.25)' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            A/B Hypothesis Testing
          </div>
          <h1 className="text-4xl font-bold text-slate-100 mb-4 leading-tight">
            A/B Testing &<br />
            <span className="gradient-text">Statistical Hypothesis Platform</span><br />
          
          </h1>
          <p className="text-slate-400 text-base leading-relaxed max-w-xl">
  Automatically discover meaningful experiments or build your own using customizable statistical hypothesis testing for structured business datasets
</p>
<p className="mt-3 text-sm text-slate-500">
  <span className="font-medium text-slate-400">Supports:</span> Retail • E-commerce • Telecom • Banking • CRM • Marketing
</p>
          <div className="mt-10">
  <div className="flex gap-3">
    <Link to="/methodology"
      className="px-5 py-2.5 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90"
      style={{ background: 'linear-gradient(135deg,#6384ff,#a78bfa)' }}>
      View Methodology
    </Link>
    <Link to="/comparison"
      className="px-5 py-2.5 rounded-lg text-sm font-medium text-slate-300 transition-all hover:text-white glass glass-hover">
      View Sample Analyses
    </Link>
  </div>
  <p className="mt-3 text-xs text-slate-500 max-w-lg">
    Explore example statistical analyses performed on the built-in demonstration datasets before uploading your own data.
  </p>
</div>
        </div>
      </div>

      {/* KPIs */}
      <div className="px-8 py-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-10">
          {[
            { label: 'Datasets', value: stats?.total_datasets ?? 3, icon: '📊', accent: '#6384ff', sub: 'E-commerce sources' },
            { label: 'Total Records', value: stats?.total_records ?? '4.7M+', icon: '📁', accent: '#a78bfa', sub: 'Data points analyzed' },
            { label: 'Statistical Tests', value: stats?.statistical_tests ?? 2, icon: '🔬', accent: '#38bdf8', sub: 'T-Test & Z-Test' },
            { label: 'Features Engineered', value: stats?.features_engineered ?? 3, icon: '⚙', accent: '#10b981', sub: 'Custom metrics' },
            { label: 'Hypotheses Tested', value: stats?.hypotheses_tested ?? 3, icon: '✓', accent: '#f59e0b', sub: 'Null vs. Alternative' },
          ].map((k, i) => (
            <KpiCard key={i} label={k.label} value={k.value} icon={k.icon} accent={k.accent} subtitle={k.sub} />
          ))}
        </div>

        {/* Datasets */}
        <h2 className="text-lg font-bold text-slate-200 mb-4">Datasets Analyzed for Sample Analysis</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
          {datasets.map((d) => (
            <Link key={d.path} to={d.path} className="block group">
              <div className="glass glass-hover rounded-xl p-6 h-full transition-all duration-200 group-hover:-translate-y-1">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center text-lg"
                    style={{ background: `${d.color}18`, border: `1px solid ${d.color}30` }}>
                    {d.icon}
                  </div>
                  <span className="text-xs px-2 py-1 rounded font-mono"
                    style={{ background: `${d.color}12`, color: d.color, border: `1px solid ${d.color}25` }}>
                    {d.test}
                  </span>
                </div>
                <h3 className="font-semibold text-slate-100 mb-2">{d.name}</h3>
                <p className="text-sm text-slate-400 mb-4 leading-relaxed">{d.desc}</p>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{d.records} records</span>
                  <span style={{ color: d.color }}>Metric: {d.metric}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Workflow Overview */}
        <Card>
          <h2 className="text-base font-semibold text-slate-200 mb-5">Analysis Workflow</h2>
          <div className="flex flex-wrap gap-2 items-center">
            {[
              'Dataset Loading', 'Data Cleaning', 'Feature Engineering',
              'Group Formation', 'Hypothesis', 'Statistical Test',
              'P-Value', 'Decision', 'Business Insight'
            ].map((step, i, arr) => (
              <div key={step} className="flex items-center gap-2">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium"
                  style={{ background: 'rgba(99,132,255,0.1)', color: '#a0aec0', border: '1px solid rgba(99,132,255,0.15)' }}>
                  <span className="font-mono text-xs" style={{ color: '#6384ff' }}>{String(i + 1).padStart(2, '0')}</span>
                  {step}
                </div>
                {i < arr.length - 1 && <span className="text-slate-700">→</span>}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
