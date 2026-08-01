import { Card, SectionHeader } from '../components/UI';

const steps = [
  {
    num: '01', title: 'Dataset Understanding',
    desc: 'We begin by loading each dataset and inspecting its structure — column names, data types, missing values, and scale. This step establishes the raw material we work with.',
    icon: '📂'
  },
  {
    num: '02', title: 'Exploratory Data Analysis (EDA)',
    desc: 'We compute descriptive statistics (mean, std, percentiles), visualize distributions, and identify outliers. EDA reveals patterns that guide hypothesis formation.',
    icon: '🔍'
  },
  {
    num: '03', title: 'Business Problem Identification',
    desc: 'We translate each dataset\'s structure into a real business question. For e-commerce, this means asking: what drives review helpfulness? what makes customers spend more? what increases conversion?',
    icon: '💼'
  },
  {
    num: '04', title: 'Feature Selection',
    desc: 'We select only the columns relevant to our hypothesis. Unused columns add noise. Each selected feature has a clear analytical role.',
    icon: '🎯'
  },
  {
    num: '05', title: 'A/B Group Creation',
    desc: 'We split users or records into two mutually exclusive groups (Group A = Control, Group B = Treatment) based on a clearly defined criterion — not randomly, but by a meaningful feature.',
    icon: '⇔'
  },
  {
    num: '06', title: 'Hypothesis Formulation',
    desc: 'We state H₀ (null) and H₁ (alternative) in both plain English and mathematical notation. Every hypothesis follows the one-tailed form: we predict Group B outperforms Group A.',
    icon: '✍'
  },
  {
    num: '07', title: 'Statistical Test Selection',
    desc: 'We choose the correct test based on: the type of metric (continuous vs. binary), number of groups (two), independence, and variance assumptions. Continuous → Welch T-Test. Binary → Proportion Z-Test.',
    icon: '🔬'
  },
  {
    num: '08', title: 'P-Value Calculation',
    desc: 'We compute the test statistic and the p-value. The p-value is the probability of observing our result (or more extreme) under H₀. A low p-value means our data is unlikely under H₀.',
    icon: '📐'
  },
  {
    num: '09', title: 'Decision',
    desc: 'If p-value < α (0.05): Reject H₀. The result is statistically significant. If p-value ≥ 0.05: Fail to Reject H₀. We cannot conclude a difference exists.',
    icon: '⚖'
  },
  {
    num: '10', title: 'Business Insight',
    desc: 'We convert the statistical result into an actionable business recommendation. Statistical significance + effect size = practical decision-making guidance.',
    icon: '💡'
  },
];

const flowItems = [
  'Raw Dataset', 'Data Cleaning', 'Feature Engineering',
  'Group A & Group B', 'Hypothesis', 'Statistical Testing',
  'Results', 'Business Recommendation'
];

const tests = [
  {
    name: 'Welch Independent Two-Sample T-Test',
    when: 'Continuous metric, two independent groups, possibly unequal variance',
    formula: 't = (x̄_A − x̄_B) / √(s₁²/n₁ + s₂²/n₂)',
    color: '#6384ff'
  },
  {
    name: 'Two-Proportion Z-Test',
    when: 'Binary outcome (converted / not converted), comparing two proportions',
    formula: 'Z = (p̂₁ − p̂₂) / SE',
    color: '#a78bfa'
  }
];

export default function MethodologyPage() {
  return (
    <div className="min-h-screen" style={{ paddingLeft: '240px' }}>
      <div className="px-8 py-10">
        {/* Header */}
        <div className="mb-10 relative">
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse 40% 60% at 10% 50%, rgba(99,132,255,0.05) 0%, transparent 70%)' }} />
          <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full mb-3"
            style={{ background: 'rgba(99,132,255,0.15)', color: '#8fa4ff', border: '1px solid rgba(99,132,255,0.25)' }}>
            Global Methodology
          </span>
          <h1 className="text-3xl font-bold text-slate-100 mb-3">
            Complete A/B Testing<br />
            <span className="gradient-text">Workflow</span>
          </h1>
          <p className="text-slate-400 max-w-xl">
            A systematic 10-step process applied consistently across all three datasets — from raw data to business recommendation.
          </p>
        </div>

        {/* Flowchart */}
        <Card className="mb-10">
          <SectionHeader title="Analysis Pipeline" subtitle="Visual flowchart of the end-to-end process" />
          <div className="flex flex-col items-center gap-0">
            {flowItems.map((item, i) => (
              <div key={item} className="flex flex-col items-center">
                <div className="flex items-center gap-3 px-6 py-3 rounded-xl text-sm font-medium"
                  style={{
                    background: i === 0 ? 'rgba(99,132,255,0.15)' : i === flowItems.length - 1 ? 'rgba(16,185,129,0.15)' : 'rgba(15,22,41,0.6)',
                    border: `1px solid ${i === 0 ? 'rgba(99,132,255,0.35)' : i === flowItems.length - 1 ? 'rgba(16,185,129,0.35)' : 'rgba(99,132,255,0.12)'}`,
                    color: i === 0 ? '#8fa4ff' : i === flowItems.length - 1 ? '#34d399' : '#cbd5e1',
                    minWidth: '220px',
                    textAlign: 'center' as const,
                    justifyContent: 'center'
                  }}>
                  <span className="font-mono text-xs opacity-50">{String(i + 1).padStart(2, '0')}</span>
                  {item}
                </div>
                {i < flowItems.length - 1 && (
                  <div className="step-connector my-1" />
                )}
              </div>
            ))}
          </div>
        </Card>

        {/* Steps */}
        <div className="mb-10">
          <SectionHeader title="Step-by-Step Process" subtitle="Detailed explanation of each methodology stage" />
          <div className="space-y-3">
            {steps.map((step, i) => (
              <div key={step.num} className="glass glass-hover rounded-xl p-5 transition-all fade-in-up"
                style={{ animationDelay: `${i * 0.05}s` }}>
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold"
                      style={{ background: 'rgba(99,132,255,0.12)', color: '#6384ff', border: '1px solid rgba(99,132,255,0.2)' }}>
                      {step.num}
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-base">{step.icon}</span>
                      <h3 className="font-semibold text-slate-200">{step.title}</h3>
                    </div>
                    <p className="text-sm text-slate-400 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Statistical Tests */}
        <div className="mb-10">
          <SectionHeader title="Statistical Tests Used" subtitle="Why each test was selected" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {tests.map((test) => (
              <div key={test.name} className="glass rounded-xl p-6"
                style={{ border: `1px solid ${test.color}25` }}>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-2 h-2 rounded-full" style={{ background: test.color }} />
                  <h3 className="font-semibold text-slate-200 text-sm">{test.name}</h3>
                </div>
                <p className="text-xs text-slate-400 mb-3 leading-relaxed">{test.when}</p>
                <div className="formula-box p-3 mb-3">
                  <p className="text-center font-mono text-sm" style={{ color: test.color }}>{test.formula}</p>
                </div>
                <div>
                  

                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Decision Rule */}
        <Card>
          <SectionHeader title="Decision Rule" subtitle="How we interpret p-values" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl p-5 result-significant">
              <p className="text-emerald-400 font-bold mb-2">✓ Reject H₀</p>
              <p className="text-sm text-slate-300 mb-2">p-value &lt; 0.05</p>
              <p className="text-xs text-slate-400">There is sufficient statistical evidence to conclude that Group B outperforms Group A. The result is unlikely due to chance alone.</p>
            </div>
            <div className="rounded-xl p-5 result-not-significant">
              <p className="text-amber-400 font-bold mb-2">~ Fail to Reject H₀</p>
              <p className="text-sm text-slate-300 mb-2">p-value ≥ 0.05</p>
              <p className="text-xs text-slate-400">Insufficient evidence to reject the null. This does not prove H₀ is true — only that our data doesn't support H₁ at the 5% significance level.</p>
            </div>
          </div>
          <div className="mt-4 p-4 rounded-lg" style={{ background: 'rgba(8,13,26,0.5)', border: '1px solid rgba(99,132,255,0.15)' }}>
            <p className="text-xs text-slate-400 leading-relaxed">
              <strong className="text-slate-300">Significance level α = 0.05</strong> means we accept a 5% probability of a Type I error (false positive).
              All tests are <strong className="text-slate-300">one-tailed</strong> since we have a directional hypothesis (Group B &gt; Group A).
              Effect size (Cohen's d for t-tests) is also reported to indicate practical significance beyond statistical significance.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
