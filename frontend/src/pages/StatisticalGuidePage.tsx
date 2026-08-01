import { Card, SectionHeader } from '../components/UI';

const workflowSections = [
  {
    title: 'What is Recommended Analysis?',
    content: 'The AI-powered Recommended Analysis automatically examines your uploaded dataset and selects the most statistically valid A/B test. It identifies meaningful outcome metrics, balanced grouping variables, and runs the appropriate statistical test.',
    when: 'Use when you want quick insights without configuring parameters manually.',
  },
  {
    title: 'What is Custom Analysis?',
    content: 'Custom Analysis gives you full control over your experiment. You select the grouping variable, outcome metric, statistical test, confidence level, and grouping strategy. This is ideal for testing specific hypotheses.',
    when: 'Use when you have a specific business question or want to reproduce known analyses.',
  },
  {
    title: 'How Does the Recommendation Engine Work?',
    content: 'The engine profiles every column in your dataset, classifying them as outcomes, dimensions, identifiers, or coordinates. It scores all valid group×metric combinations based on business relevance, sample size, balance, and statistical suitability, then selects the highest-ranked experiment.',
  },
];

const groupingStrategies = [
  {
    name: 'Existing Categories',
    description: 'Uses the natural categories in your grouping column (e.g., Country = USA vs Country = Germany).',
    bestFor: 'Categorical columns with 2-50 distinct values.',
    example: 'Region: North vs South',
  },
  {
    name: 'Median Split',
    description: 'Splits numeric data at the median value (50th percentile).',
    bestFor: 'Continuous numeric columns when you want balanced groups.',
    example: 'Age ≤ 35 vs Age > 35',
  },
  {
    name: 'Mean Split',
    description: 'Splits numeric data at the mean (average) value.',
    bestFor: 'Normally distributed numeric data.',
    example: 'Income ≤ $50,000 vs Income > $50,000',
  },
  {
    name: 'Quantile Split',
    description: 'Splits at a specific percentile (default: 50th).',
    bestFor: 'Creating top/bottom comparisons (e.g., top 25% vs bottom 25%).',
    example: 'Top 50% vs Bottom 50% of customers by spend',
  },
  {
    name: 'Manual Groups',
    description: 'Define custom rules using operators (<, <=, >, >=, =, !=) and values.',
    bestFor: 'Reproducing specific analyses or business-defined thresholds.',
    example: 'Score ≤ 3 (Low) vs Score ≥ 4 (High)',
  },
];

const statisticalTests = [
  {
    name: "Student's t-test",
    purpose: 'Compare means of two independent groups',
    assumptions: ['Continuous outcome', 'Normal distribution (or n > 30)', 'Equal variances'],
    formula: 't = (x̄₁ − x̄₂) / (sₚ × √(1/n₁ + 1/n₂))',
    variables: [
      { symbol: 'x̄₁, x̄₂', desc: 'Sample means' },
      { symbol: 'sₚ', desc: 'Pooled standard deviation' },
      { symbol: 'n₁, n₂', desc: 'Sample sizes' },
    ],
    interpretation: 'If p < 0.05, the group means are significantly different.',
  },
  {
    name: "Welch's t-test",
    purpose: 'Compare means when variances may be unequal (default for continuous outcomes)',
    assumptions: ['Continuous outcome', 'Normal distribution (or n > 30)'],
    formula: 't = (x̄₁ − x̄₂) / √(s₁²/n₁ + s₂²/n₂)',
    variables: [
      { symbol: 'x̄₁, x̄₂', desc: 'Sample means' },
      { symbol: 's₁², s₂²', desc: 'Sample variances' },
      { symbol: 'n₁, n₂', desc: 'Sample sizes' },
    ],
    interpretation: 'More robust than Student\'s t-test when variances differ.',
  },
  {
    name: 'Mann-Whitney U Test',
    purpose: 'Compare distributions without assuming normality',
    assumptions: ['Independent observations', 'Similar distribution shapes'],
    formula: 'U = R₁ − n₁(n₁ + 1)/2',
    variables: [
      { symbol: 'R₁', desc: 'Sum of ranks for group 1' },
      { symbol: 'n₁', desc: 'Sample size' },
    ],
    interpretation: 'If p < 0.05, one group tends to have larger values.',
  },
  {
    name: 'Two-Proportion Z-Test',
    purpose: 'Compare proportions (rates) between two groups',
    assumptions: ['Binary outcome', '≥ 5 successes and failures per group'],
    formula: 'Z = (p̂₁ − p̂₂) / √(p̂(1 − p̂) × (1/n₁ + 1/n₂))',
    variables: [
      { symbol: 'p̂₁, p̂₂', desc: 'Sample proportions' },
      { symbol: 'p̂', desc: 'Pooled proportion' },
      { symbol: 'n₁, n₂', desc: 'Sample sizes' },
    ],
    interpretation: 'If p < 0.05, the proportions are significantly different.',
  },
  {
    name: 'Chi-Square Test',
    purpose: 'Test association between two categorical variables',
    assumptions: ['Independent observations', 'Expected frequency ≥ 5 per cell'],
    formula: 'χ² = Σ((O − E)² / E)',
    variables: [
      { symbol: 'O', desc: 'Observed frequency' },
      { symbol: 'E', desc: 'Expected frequency' },
    ],
    interpretation: 'If p < 0.05, there is a significant association.',
  },
];

const concepts = [
  { term: 'A/B Testing', def: 'Comparing two groups to determine if there is a statistically significant difference in outcomes.' },
  { term: 'Null Hypothesis (H₀)', def: 'The assumption that there is no difference between groups. We test whether data provides enough evidence to reject this.' },
  { term: 'Alternative Hypothesis (H₁)', def: 'The claim that there IS a difference between groups. This is what we hope to support with evidence.' },
  { term: 'p-value', def: 'The probability of observing your data (or more extreme) if H₀ is true. Small p-value (< 0.05) suggests H₀ is unlikely.' },
  { term: 'Significance Level (α)', def: 'The threshold for rejecting H₀. Common values: 0.05 (5%), 0.01 (1%). Represents acceptable false positive risk.' },
  { term: 'Confidence Interval', def: 'A range of values likely containing the true population parameter. 95% CI means 95 of 100 such intervals would contain the true value.' },
  { term: 'Effect Size', def: 'The magnitude of the difference between groups, independent of sample size. Tells you if the difference is practically meaningful.' },
  { term: 'Statistical Power', def: 'The probability of correctly detecting a real effect. Higher power = lower chance of missing a true difference. Aim for 80%+.' },
  { term: 'Type I Error', def: 'False positive: Rejecting H₀ when it is actually true. Probability = α.' },
  { term: 'Type II Error', def: 'False negative: Failing to reject H₀ when it is actually false. Probability = β.' },
  { term: 'Mean', def: 'The average value. Sum of all values divided by count.' },
  { term: 'Median', def: 'The middle value when data is sorted. Less affected by outliers than mean.' },
  { term: 'Variance', def: 'How spread out values are. Average squared deviation from the mean.' },
  { term: 'Standard Deviation', def: 'Square root of variance. Spread measured in original units.' },
  { term: 'Normal Distribution', def: 'The bell-shaped curve. Many statistical tests assume data follows this distribution.' },
];

const workedExamples = [
  {
    dataset: 'Amazon Reviews',
    question: 'Do highly rated reviews have higher helpfulness ratios?',
    config: {
      groupingVariable: 'Score',
      groupingStrategy: 'Manual Groups',
      groupA: 'Score ≤ 3',
      groupB: 'Score ≥ 4',
      outcome: 'Helpfulness Ratio',
      derivedMetric: 'HelpfulnessNumerator / HelpfulnessDenominator',
      test: "Welch's t-test",
    },
    why: 'Score is ordinal but treated as numeric. Manual split at 3/4 creates clear low vs high rating groups. Helpfulness Ratio must be derived from two columns. Welch\'s test is robust to unequal variances between groups.',
  },
  {
    dataset: 'Telco Churn',
    question: 'Does contract type affect churn rate?',
    config: {
      groupingVariable: 'Contract',
      groupingStrategy: 'Existing Categories',
      groupA: 'Contract = Month-to-month',
      groupB: 'Contract = Two year',
      outcome: 'Churn',
      derivedMetric: 'None',
      test: 'Two-Proportion Z-Test',
    },
    why: 'Contract is categorical with clear categories. Churn is binary (Yes/No), so proportion test is appropriate. Comparing specific contract types isolates the effect of contract length.',
  },
  {
    dataset: 'Retail Sales',
    question: 'Do discounted products generate more sales?',
    config: {
      groupingVariable: 'Discount',
      groupingStrategy: 'Existing Categories',
      groupA: 'Discount = 0',
      groupB: 'Discount > 0',
      outcome: 'Sales',
      derivedMetric: 'None',
      test: "Welch's t-test",
    },
    why: 'Discount can be split into no discount vs any discount. Sales is continuous. Welch\'s test handles potentially different variances between discounted and non-discounted products.',
  },
  {
    dataset: 'Bank Marketing',
    question: 'Does the campaign type affect subscription rate?',
    config: {
      groupingVariable: 'Campaign',
      groupingStrategy: 'Existing Categories',
      groupA: 'Campaign = Previous',
      groupB: 'Campaign = Current',
      outcome: 'Deposit Subscription',
      derivedMetric: 'None',
      test: 'Two-Proportion Z-Test',
    },
    why: 'Campaign is categorical. Subscription is binary (subscribed/did not subscribe). Proportion test compares conversion rates between campaign types.',
  },
];

export default function StatisticalGuidePage() {
  return (
    <div className="min-h-screen" style={{ paddingLeft: '240px' }}>
      <div className="px-8 py-10">
        {/* Header */}
        <div className="mb-10">
          <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full mb-3"
            style={{ background: 'rgba(99,132,255,0.15)', color: '#8fa4ff', border: '1px solid rgba(99,132,255,0.25)' }}>
            Educational Resource
          </span>
          <h1 className="text-3xl font-bold text-slate-100 mb-3">
             Statistical <span className="gradient-text">Guide</span>
          </h1>
          <p className="text-slate-400 max-w-2xl">
            A comprehensive reference for understanding A/B testing, statistical concepts, and how to use this platform effectively.
          </p>
        </div>

        {/* Platform Workflow */}
        <div className="mb-10">
          <SectionHeader title="Platform Workflow" subtitle="Understanding Recommended vs Custom Analysis" />
          <div className="space-y-4">
            {workflowSections.map((section, i) => (
              <Card key={i} className="p-5">
                <h3 className="font-semibold text-slate-200 mb-2">{section.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-3">{section.content}</p>
                {section.when && (
                  <div className="px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-500/20">
                    <p className="text-xs text-blue-400"><strong>When to use:</strong> {section.when}</p>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>

        {/* Grouping Strategies */}
        <div className="mb-10">
          <SectionHeader title="Grouping Strategies" subtitle="How to split your data into comparison groups" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groupingStrategies.map((strategy, i) => (
              <Card key={i} className="p-5">
                <h3 className="font-semibold text-slate-200 mb-2">{strategy.name}</h3>
                <p className="text-sm text-slate-400 mb-3">{strategy.description}</p>
                <div className="space-y-2">
                  <div className="px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    <p className="text-xs text-emerald-400"><strong>Best for:</strong> {strategy.bestFor}</p>
                  </div>
                  <div className="px-3 py-2 rounded-lg bg-slate-800/50 border border-slate-700">
                    <p className="text-xs text-slate-400"><strong>Example:</strong> {strategy.example}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Statistical Tests */}
        <div className="mb-10">
          <SectionHeader title="Statistical Tests" subtitle="When to use each test and how to interpret results" />
          <div className="space-y-5">
            {statisticalTests.map((test) => (
              <Card key={test.name} className="p-6">
                <h3 className="font-semibold text-slate-200 text-lg mb-3">{test.name}</h3>
                <p className="text-sm text-slate-400 mb-4">{test.purpose}</p>
                
                <div className="mb-4">
                  <p className="text-xs text-slate-500 mb-2">Assumptions</p>
                  <div className="flex flex-wrap gap-2">
                    {test.assumptions.map((a, i) => (
                      <span key={i} className="text-xs px-2 py-1 rounded bg-slate-800 border border-slate-700 text-slate-300">{a}</span>
                    ))}
                  </div>
                </div>

                <div className="formula-box p-4 mb-4">
                  <p className="text-center font-mono text-blue-400">{test.formula}</p>
                </div>

                <div className="mb-4">
                  <p className="text-xs text-slate-500 mb-2">Variables</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    {test.variables.map((v, i) => (
                      <div key={i} className="text-xs">
                        <span className="font-mono text-blue-400">{v.symbol}</span>
                        <span className="text-slate-400 ml-2">{v.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                  <p className="text-xs text-emerald-400 mb-1"><strong>Interpretation</strong></p>
                  <p className="text-sm text-slate-300">{test.interpretation}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Key Concepts */}
        <div className="mb-10">
          <SectionHeader title="Key Concepts" subtitle="Essential statistical terminology" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {concepts.map((c, i) => (
              <Card key={i} className="p-4">
                <h4 className="font-semibold text-slate-200 text-sm mb-2">{c.term}</h4>
                <p className="text-xs text-slate-400 leading-relaxed">{c.def}</p>
              </Card>
            ))}
          </div>
        </div>

        {/* Worked Examples */}
        <div className="mb-10">
          <SectionHeader title="Worked Examples" subtitle="How to configure Custom Analysis for real datasets" />
          <div className="space-y-5">
            {workedExamples.map((example, i) => (
              <Card key={i} className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                  <h3 className="font-semibold text-slate-200 text-lg">{example.dataset}</h3>
                </div>
                
                <div className="mb-4">
                  <p className="text-xs text-slate-500 mb-1">Business Question</p>
                  <p className="text-sm text-slate-300 italic">{example.question}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div className="space-y-2">
                    <div className="text-xs">
                      <span className="text-slate-500">Grouping Variable:</span>
                      <span className="text-slate-300 ml-2">{example.config.groupingVariable}</span>
                    </div>
                    <div className="text-xs">
                      <span className="text-slate-500">Strategy:</span>
                      <span className="text-slate-300 ml-2">{example.config.groupingStrategy}</span>
                    </div>
                    {example.config.groupA && (
                      <div className="text-xs">
                        <span className="text-slate-500">Group A:</span>
                        <span className="text-slate-300 ml-2">{example.config.groupA}</span>
                      </div>
                    )}
                    {example.config.groupB && (
                      <div className="text-xs">
                        <span className="text-slate-500">Group B:</span>
                        <span className="text-slate-300 ml-2">{example.config.groupB}</span>
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs">
                      <span className="text-slate-500">Outcome:</span>
                      <span className="text-slate-300 ml-2">{example.config.outcome}</span>
                    </div>
                    <div className="text-xs">
                      <span className="text-slate-500">Derived Metric:</span>
                      <span className="text-slate-300 ml-2">{example.config.derivedMetric}</span>
                    </div>
                    <div className="text-xs">
                      <span className="text-slate-500">Test:</span>
                      <span className="text-slate-300 ml-2">{example.config.test}</span>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
                  <p className="text-xs text-purple-400 mb-1"><strong>Why These Parameters?</strong></p>
                  <p className="text-sm text-slate-300">{example.why}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Quick Reference */}
        <Card>
          <SectionHeader title="Quick Reference" subtitle="Which test should I choose?" />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(99,132,255,0.15)' }}>
                  <th className="text-left py-3 px-3 text-xs text-slate-500 uppercase">Outcome Type</th>
                  <th className="text-left py-3 px-3 text-xs text-slate-500 uppercase">Groups</th>
                  <th className="text-left py-3 px-3 text-xs text-slate-500 uppercase">Recommended Test</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid rgba(99,132,255,0.06)' }}>
                  <td className="py-3 px-3 text-slate-300">Continuous (numeric)</td>
                  <td className="py-3 px-3 text-slate-300">2 independent</td>
                  <td className="py-3 px-3"><span className="text-blue-400">Welch's t-test</span> (default)</td>
                </tr>
                <tr style={{ borderBottom: '1px solid rgba(99,132,255,0.06)' }}>
                  <td className="py-3 px-3 text-slate-300">Continuous, small samples</td>
                  <td className="py-3 px-3 text-slate-300">2 independent</td>
                  <td className="py-3 px-3"><span className="text-cyan-400">Mann-Whitney U</span></td>
                </tr>
                <tr style={{ borderBottom: '1px solid rgba(99,132,255,0.06)' }}>
                  <td className="py-3 px-3 text-slate-300">Binary (yes/no)</td>
                  <td className="py-3 px-3 text-slate-300">2 independent</td>
                  <td className="py-3 px-3"><span className="text-emerald-400">Two-Proportion Z-Test</span></td>
                </tr>
                <tr>
                  <td className="py-3 px-3 text-slate-300">Categorical</td>
                  <td className="py-3 px-3 text-slate-300">2+ categories</td>
                  <td className="py-3 px-3"><span className="text-amber-400">Chi-Square Test</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}