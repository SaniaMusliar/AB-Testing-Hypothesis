import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, ReferenceArea } from 'recharts';
import { Database, Shield } from "lucide-react";

// ── KPI Card ──────────────────────────────────────────────
interface KpiCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  accent?: string;
  icon?: string;
}

export function KpiCard({ label, value, subtitle, accent = '#6384ff', icon }: KpiCardProps) {
  return (
    <div className="stat-card rounded-xl p-5 fade-in-up">
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{label}</p>
        {icon && <span className="text-xl opacity-60">{icon}</span>}
      </div>
      <p className="text-3xl font-bold mb-1" style={{ color: accent }}>{value}</p>
      {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
    </div>
  );
}

// ── Section Header ────────────────────────────────────────
interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string;
}

export function SectionHeader({ title, subtitle, badge }: SectionHeaderProps) {
  return (
    <div className="mb-6">
      {badge && (
        <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full mb-3"
          style={{ background: 'rgba(99,132,255,0.15)', color: '#8fa4ff', border: '1px solid rgba(99,132,255,0.25)' }}>
          {badge}
        </span>
      )}
      <h2 className="text-xl font-bold text-slate-100">{title}</h2>
      {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
    </div>
  );
}

// ── Glass Card ────────────────────────────────────────────
interface CardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function Card({ children, className = '', style }: CardProps) {
  return (
    <div className={`glass rounded-xl p-6 ${className}`} style={style}>
      {children}
    </div>
  );
}

// ── Hypothesis Box (full, with formulas) ───────────────────
interface HypothesisProps {
  h0: string;
  h1: string;
  formula0: string;
  formula1: string;
  explanation?: string;
}

export function HypothesisBox({ h0, h1, formula0, formula1, explanation }: HypothesisProps) {
  return (
    <div className="hypothesis-box p-6">
      <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4">Hypotheses</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg" style={{ background: 'var(--surface-sunken)', border: '1px solid rgba(100,100,100,0.2)' }}>
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">Null Hypothesis H₀</p>
          <p className="text-sm text-slate-200 mb-2">{h0}</p>
          <p className="text-sm font-mono text-slate-400">{formula0}</p>
        </div>
        <div className="p-4 rounded-lg" style={{ background: 'rgba(99,132,255,0.06)', border: '1px solid rgba(99,132,255,0.2)' }}>
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">Alternative Hypothesis H₁</p>
          <p className="text-sm text-slate-200 mb-2">{h1}</p>
          <p className="text-sm font-mono" style={{ color: '#8fa4ff' }}>{formula1}</p>
        </div>
      </div>
      {explanation && (
        <p className="text-sm text-slate-400 mt-4 leading-relaxed">{explanation}</p>
      )}
    </div>
  );
}

// ── Hypothesis Block (lightweight, no formulas — used by dynamic dataset page) ──
interface HypothesisBlockProps {
  h0: string;
  h1: string;
}

export function HypothesisBlock({ h0, h1 }: HypothesisBlockProps) {
  return (
    <div className="hypothesis-box p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg" style={{ background: 'var(--surface-sunken)', border: '1px solid rgba(100,100,100,0.2)' }}>
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">Null Hypothesis H₀</p>
          <p className="text-sm text-slate-200">{h0}</p>
        </div>
        <div className="p-4 rounded-lg" style={{ background: 'rgba(99,132,255,0.06)', border: '1px solid rgba(99,132,255,0.2)' }}>
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">Alternative Hypothesis H₁</p>
          <p className="text-sm text-slate-200">{h1}</p>
        </div>
      </div>
    </div>
  );
}

// ── Formula Box ───────────────────────────────────────────
interface FormulaBoxProps {
  title: string;
  formula: React.ReactNode;
  variables?: { symbol: string; description: string }[];
}

export function FormulaBox({ title, formula, variables }: FormulaBoxProps) {
  return (
    <div className="formula-box p-5">
      <p className="text-xs text-slate-500 uppercase tracking-wider mb-3">{title}</p>
     <div
    className="flex justify-center py-5 overflow-x-auto"
    style={{
        color: '#a78bfa',
        fontFamily: 'JetBrains Mono, monospace'
    }}
>
    <div className="flex justify-center py-4">
    {formula}
</div>

</div>
      {variables && variables.length > 0 && (
        <div className="mt-4 pt-4 border-t" style={{ borderColor: 'rgba(99,132,255,0.15)' }}>
          <p className="text-xs text-slate-500 mb-2">Where:</p>
          <div className="space-y-1">
            {variables.map((v, i) => (
              <div key={i} className="flex gap-3 text-xs">
                <span className="font-mono" style={{ color: '#a78bfa', minWidth: '60px' }}>{v.symbol}</span>
                <span className="text-slate-400">{v.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Formula Block (looks up formula by test name — dynamic page) ──
const TEST_FORMULAS: Record<string, { formula: React.ReactNode; variables: { symbol: string; description: string }[] }> = {
  "Welch's T-Test": {
  formula: (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: 24,
        fontFamily: "JetBrains Mono"
      }}
    >
      <span>t = </span>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          marginLeft: 10
        }}
      >
        <span>(x̄_A − x̄_B)</span>

        <div
          style={{
            width: "100%",
            borderTop: "2px solid #a78bfa",
            margin: "6px 0"
          }}
        />

        <span>√(s_A²/n_A + s_B²/n_B)</span>
      </div>
    </div>
  ),
    variables: [
      { symbol: 'x̄_A, x̄_B', description: 'Sample means of Group A and Group B' },
      { symbol: 's_A², s_B²', description: 'Sample variances of each group' },
      { symbol: 'n_A, n_B', description: 'Sample sizes of each group' },
    ],
  },
  "Student's T-Test": {
  formula: (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: 24,
        fontFamily: "JetBrains Mono"
      }}
    >
      <span>t = </span>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          marginLeft: 10
        }}
      >
        <span>(x̄_A − x̄_B)</span>

        <div
          style={{
            width: "100%",
            borderTop: "2px solid #a78bfa",
            margin: "6px 0"
          }}
        />

        <span>sₚ · √(1/n_A + 1/n_B)</span>
      </div>
    </div>
  ),

    variables: [
      { symbol: 'x̄_A, x̄_B', description: 'Sample means of Group A and Group B' },
      { symbol: 's_p', description: 'Pooled standard deviation (equal-variance assumption)' },
    ],
  },
  'Mann-Whitney U Test': {
    formula: 'U = R_A \u2212 n_A(n_A + 1)/2',
    variables: [
      { symbol: 'R_A', description: 'Sum of ranks in Group A' },
      { symbol: 'n_A', description: 'Sample size of Group A' },
    ],
  },
  "Two-Proportion Z-Test": {
  formula: (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: 24,
        fontFamily: "JetBrains Mono"
      }}
    >
      <span>Z = </span>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          marginLeft: 10
        }}
      >
        <span>(p̂_A − p̂_B)</span>

        <div
          style={{
            width: "100%",
            borderTop: "2px solid #a78bfa",
            margin: "6px 0"
          }}
        />

        <span>SE</span>
      </div>
    </div>
  ),
    variables: [
      { symbol: 'p̂_A, p̂_B', description: 'Sample proportions of each group' },
      { symbol: 'SE', description: 'Standard error of the difference in proportions' },
    ],
  },
};

export function FormulaBlock({ testName }: { testName: string }) {
  const def = TEST_FORMULAS[testName] || { formula: testName, variables: [] };
  return <FormulaBox title={`${testName} Formula`} formula={def.formula} variables={def.variables} />;
}

// ── Result Decision Banner ────────────────────────────────
interface DecisionBannerProps {
  significant: boolean;
  pValue: number;
  decision: string;
  conclusion: string;
}

export function DecisionBanner({ significant, pValue, decision, conclusion }: DecisionBannerProps) {
  return (
    <div className={`rounded-xl p-6 ${significant ? 'result-significant' : 'result-not-significant'}`}>
      <div className="flex items-start gap-4">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold flex-shrink-0
          ${significant ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
          {significant ? '✓' : '~'}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2 flex-wrap">
            <span className={`font-bold text-lg ${significant ? 'text-emerald-400' : 'text-amber-400'}`}>
              {decision}
            </span>
            <span className="text-xs px-2 py-1 rounded font-mono"
              style={{ background: 'var(--surface-sunken)', color: '#94a3b8', border: '1px solid rgba(99,132,255,0.15)' }}>
              p = {pValue}
            </span>
            <span className={`text-xs px-2 py-1 rounded font-semibold
              ${significant ? 'text-emerald-300 bg-emerald-500/10' : 'text-amber-300 bg-amber-500/10'}`}>
              {significant ? 'Statistically Significant (α = 0.05)' : 'Not Significant (α = 0.05)'}
            </span>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">{conclusion}</p>
        </div>
      </div>
    </div>
  );
}

// ── Group Cards ───────────────────────────────────────────
interface GroupCardsProps {
  groupA: { label: string; count: number; value: number; valueLabel: string };
  groupB: { label: string; count: number; value: number; valueLabel: string };
}

export function GroupCards({ groupA, groupB }: GroupCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {[
        { group: groupA, color: '#60a5fa', label: 'Group A' },
        { group: groupB, color: '#a78bfa', label: 'Group B' },
      ].map(({ group, color, label }) => (
        <div key={label} className="rounded-xl p-5"
          style={{ background: 'var(--surface-sunken)', border: `1px solid ${color}30` }}>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-2 rounded-full" style={{ background: color }} />
            <span className="text-xs font-semibold" style={{ color }}>{label}</span>
          </div>
          <p className="text-xs text-slate-500 mb-1">{group.label}</p>
          <p className="text-2xl font-bold text-slate-100 mb-1">{group.value.toFixed(4)}</p>
          <p className="text-xs text-slate-500">{group.valueLabel}</p>
          <div className="mt-3 pt-3 border-t" style={{ borderColor: `${color}20` }}>
            <p className="text-xs text-slate-500">n = <span className="text-slate-300 font-mono">{group.count.toLocaleString()}</span></p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Group Formation Panel (dynamic page — flexible shape) ──
interface GroupFormationSide {
  label: string;
  count: number;
  criterion?: string;
  [key: string]: any;
}

export function GroupFormationPanel({ groupA, groupB }: { groupA: GroupFormationSide; groupB: GroupFormationSide }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {[
        { group: groupA, color: '#60a5fa', label: 'Group A' },
        { group: groupB, color: '#a78bfa', label: 'Group B' },
      ].map(({ group, color, label }) => (
        <div key={label} className="rounded-xl p-5"
          style={{ background: 'var(--surface-sunken)', border: `1px solid ${color}30` }}>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-2 rounded-full" style={{ background: color }} />
            <span className="text-xs font-semibold" style={{ color }}>{label}</span>
          </div>
          <p className="text-sm text-slate-200 font-semibold mb-1">{group.label}</p>
          {group.criterion && <p className="text-xs text-slate-500 mb-2">{group.criterion}</p>}
          <p className="text-xs text-slate-500">n = <span className="text-slate-300 font-mono">{group.count?.toLocaleString?.() ?? group.count}</span></p>
        </div>
      ))}
    </div>
  );
}

// ── Results Grid ──────────────────────────────────────────
interface ResultItem {
  label: string;
  value: string | number;
  highlight?: boolean;
}

export function ResultsGrid({ items }: { items: ResultItem[] }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      {items.map((item, i) => (
        <div key={i} className="rounded-lg p-4"
          style={{
            background: item.highlight ? 'rgba(99,132,255,0.1)' : 'var(--surface-sunken)',
            border: `1px solid ${item.highlight ? 'rgba(99,132,255,0.3)' : 'rgba(99,132,255,0.1)'}`
          }}>
          <p className="text-xs text-slate-500 mb-1">{item.label}</p>
          <p className={`font-mono font-semibold ${item.highlight ? 'text-lg' : 'text-base'}`}
            style={{ color: item.highlight ? '#8fa4ff' : '#cbd5e1' }}>
            {item.value}
          </p>
        </div>
      ))}
    </div>
  );
}

// ── Loading Spinner ───────────────────────────────────────
export function LoadingSpinner({ message = 'Running analysis...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="w-12 h-12 rounded-full border-2 border-transparent animate-spin"
        style={{ borderTopColor: '#6384ff', borderRightColor: '#a78bfa' }} />
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}

// ── Column Table ──────────────────────────────────────────
interface ColumnTableProps {
  columns: { name: string; type: string; used: boolean; reason?: string }[];
}

export function ColumnTable({ columns }: ColumnTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr style={{ borderBottom: '1px solid rgba(99,132,255,0.15)' }}>
            <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase tracking-wider">Column</th>
            <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase tracking-wider">Type</th>
            <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase tracking-wider">Used</th>
            <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase tracking-wider">Purpose</th>
          </tr>
        </thead>
        <tbody>
          {columns.map((col, i) => (
            <tr key={i} className="transition-colors hover:bg-white/5"
              style={{ borderBottom: '1px solid rgba(99,132,255,0.06)' }}>
              <td className="py-2 px-3 font-mono text-slate-300">{col.name}</td>
              <td className="py-2 px-3">
                <span className="text-xs px-2 py-0.5 rounded font-mono"
                  style={{ background: 'rgba(99,132,255,0.1)', color: '#8fa4ff', border: '1px solid rgba(99,132,255,0.15)' }}>
                  {col.type}
                </span>
              </td>
              <td className="py-2 px-3">
                {col.used
                  ? <span className="text-xs text-emerald-400">✓ Yes</span>
                  : <span className="text-xs text-slate-600">— No</span>}
              </td>
              <td className="py-2 px-3 text-xs text-slate-400">{col.reason || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Viva Notes ────────────────────────────────────────────
export function VivaNotes({ notes }: { notes: string[] }) {
  return (
    <div className="rounded-xl p-6" style={{
      background: 'linear-gradient(135deg, rgba(251,191,36,0.06), rgba(245,158,11,0.03))',
      border: '1px solid rgba(251,191,36,0.2)'
    }}>
      <div className="flex items-center gap-2 mb-4">
        <span className="text-amber-400">📋</span>
        <h3 className="text-sm font-semibold text-amber-400 uppercase tracking-wider">Key Notes</h3>
      </div>
      <ul className="space-y-2">
        {notes.map((note, i) => (
          <li key={i} className="flex gap-3 text-sm text-slate-300">
            <span className="text-amber-500 font-mono text-xs mt-0.5 flex-shrink-0">Q{i + 1}.</span>
            <span className="leading-relaxed">{note}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Cleaning Funnel (dynamic page — Step 2) ────────────────
interface CleaningFunnelProps {
  rowsBefore: number;
  duplicatesRemoved: number;
  fullyNullColumnsDropped: number;
  dtypeConversions: number;
  rowsAfter: number;
}

export function CleaningFunnel({ rowsBefore, duplicatesRemoved, fullyNullColumnsDropped, dtypeConversions, rowsAfter }: CleaningFunnelProps) {
  const steps = [
    { label: 'Rows before cleaning', value: rowsBefore, color: '#64748b' },
    { label: 'Duplicate rows removed', value: duplicatesRemoved, color: '#f59e0b' },
    { label: 'Fully-null columns dropped', value: fullyNullColumnsDropped, color: '#f59e0b' },
    { label: 'Dtype conversions detected', value: dtypeConversions, color: '#6384ff' },
    { label: 'Rows after cleaning', value: rowsAfter, color: '#34d399' },
  ];
  return (
    <div className="flex flex-col gap-2">
      {steps.map((s, i) => (
        <div key={i} className="flex items-center justify-between p-3 rounded-lg"
          style={{ background: 'var(--surface-sunken)', border: '1px solid rgba(99,132,255,0.1)' }}>
          <span className="text-sm text-slate-400">{s.label}</span>
          <span className="font-mono font-semibold" style={{ color: s.color }}>{s.value?.toLocaleString?.() ?? s.value}</span>
        </div>
      ))}
    </div>
  );
}

// ── Candidate Table (dynamic page — Steps 3 & 5) ───────────
interface CandidateTableProps {
  title: string;
  candidates: Record<string, any>[];
  metaFields: { key: string; label: string }[];
  selectedColumn?: string;
}

export function CandidateTable({ title, candidates, metaFields, selectedColumn }: CandidateTableProps) {
  if (!candidates || candidates.length === 0) {
    return <p className="text-sm text-slate-500">No candidates found.</p>;
  }
  return (
    <div>
      <p className="text-xs text-slate-500 mb-3">{title}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(99,132,255,0.15)' }}>
              <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase tracking-wider">Column</th>
              {metaFields.map(f => (
                <th key={f.key} className="text-left py-2 px-3 text-xs text-slate-500 uppercase tracking-wider">{f.label}</th>
              ))}
              <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody>
            {candidates.map((c, i) => {
              const isSelected = selectedColumn && c.column === selectedColumn;
              return (
                <tr key={i} style={{
                  borderBottom: '1px solid rgba(99,132,255,0.06)',
                  background: isSelected ? 'rgba(99,132,255,0.08)' : 'transparent',
                }}>
                  <td className="py-2 px-3 font-mono text-slate-300">{c.column}</td>
                  {metaFields.map(f => (
                    <td key={f.key} className="py-2 px-3 text-xs text-slate-400">{String(c[f.key] ?? '—')}</td>
                  ))}
                  <td className="py-2 px-3">
                    {isSelected
                      ? <span className="text-xs text-emerald-400 font-semibold">✓ Selected</span>
                      : <span className="text-xs text-slate-600">Considered</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Reasoning Flow (dynamic page — Step 10, test selection) ──
export function ReasoningFlow({ steps }: { steps: string[] }) {
  return (
    <div className="space-y-2">
      {steps.map((step, i) => (
        <div key={i} className="flex gap-3 items-start p-3 rounded-lg"
          style={{ background: 'var(--surface-sunken)', border: '1px solid rgba(99,132,255,0.1)' }}>
          <span className="text-xs font-mono flex-shrink-0 mt-0.5" style={{ color: '#6384ff' }}>{String(i + 1).padStart(2, '0')}</span>
          <span className="text-sm text-slate-300">{step}</span>
        </div>
      ))}
    </div>
  );
}

// ── Interpretation Block (dynamic page — Step 13) ──────────
interface InterpretationBlockProps {
  statistical: string;
  practical: string;
  business: string;
}

export function InterpretationBlock({ statistical, practical, business }: InterpretationBlockProps) {
  const rows = [
    { label: 'Statistical Significance', text: statistical, color: '#6384ff' },
    { label: 'Practical Significance', text: practical, color: '#a78bfa' },
    { label: 'Business Interpretation', text: business, color: '#34d399' },
  ];
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <div key={i} className="p-4 rounded-lg" style={{ background: 'var(--surface-sunken)', border: `1px solid ${r.color}25` }}>
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: r.color }}>{r.label}</p>
          <p className="text-sm text-slate-300 leading-relaxed">{r.text}</p>
        </div>
      ))}
    </div>
  );
}

// ── Recommendation List (dynamic page — Step 14 / no-experiment report) ──
export function RecommendationList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3 text-sm text-slate-300">
          <span className="text-emerald-400 flex-shrink-0">→</span>
          <span className="leading-relaxed">{item}</span>
        </li>
      ))}
    </ul>
  );
}

// ── Significance Curve (bell curve + alpha markers + rejection region) ──
interface SignificanceChartProps {
  meanA: number;
  stdA: number;
  nA: number;
  labelA: string;
  meanB: number;
  stdB: number;
  nB: number;
  labelB: string;
  statistic: number;
  pValue: number;
  pValueFormatted?: string;
  significant: boolean;
  colorA?: string;
  colorB?: string;
}

function normalPdf(x: number) {
  return (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * x * x);
}

const ALPHA_LEVELS = [
  { alpha: 0.10, z: 1.2816, label: '10%', color: '#f59e0b', labelColor: '#f59e0b' },
  { alpha: 0.05, z: 1.6449, label: '5%', color: '#ef4444', labelColor: '#ef4444' },
  { alpha: 0.01, z: 2.3263, label: '1%', color: '#7c3aed', labelColor: '#7c3aed' },
];

// === UI.tsx - SignificanceChart (Fixed for Extreme Values) ===

export function SignificanceChart({
  meanA, stdA: _stdA, nA: _nA, labelA, meanB, stdB: _stdB, nB: _nB, labelB,
  statistic, pValue, pValueFormatted, significant, colorA = '#60a5fa', colorB = '#a78bfa',
}: SignificanceChartProps) {
  const displayPValue = pValueFormatted || (pValue < 0.0001 ? '< 0.0001' : String(pValue));
  const critical95 = ALPHA_LEVELS.find((a) => a.alpha === 0.05)!.z;
  const displayStatistic = statistic < -4 ? -3.6 : statistic > 4 ? 3.6 : statistic;

  const xs: number[] = [];
  for (let x = -4; x <= 4; x += 0.08) xs.push(Math.round(x * 100) / 100);
  const data = xs.map((x) => ({ x, density: normalPdf(x) }));

  return (
    <div>
      {/* Top Badges */}
      <div className="flex flex-wrap gap-3 mb-4 text-xs">
        <span className="px-2 py-1 rounded font-mono" style={{ background: `${colorA}18`, color: colorA, border: `1px solid ${colorA}40` }}>
          {labelA}: mean = {meanA.toFixed(4)}
        </span>
        <span className="px-2 py-1 rounded font-mono" style={{ background: `${colorB}18`, color: colorB, border: `1px solid ${colorB}40` }}>
          {labelB}: mean = {meanB.toFixed(4)}
        </span>
        <span className="px-2 py-1 rounded font-mono" style={{ background: significant ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)', color: significant ? '#34d399' : '#fbbf24', border: `1px solid ${significant ? 'rgba(16,185,129,0.3)' : 'rgba(245,158,11,0.3)'}` }}>
          p = {displayPValue} · statistic = {statistic.toFixed(2)}
        </span>
      </div>

      {/* Alpha Key Row — replaces on-chart floating labels to avoid overlap */}
      <div className="flex flex-wrap items-center gap-4 mb-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
        {ALPHA_LEVELS.map((a) => (
          <div key={a.alpha} className="flex items-center gap-1.5">
            <div style={{ width: 14, height: 0, borderTop: `2px dashed ${a.color}` }} />
            <span>α = {a.label} (z = {a.z.toFixed(2)})</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <div style={{ width: 14, height: 3, background: significant ? '#10b981' : '#94a3b8' }} />
          <span>Observed z = {statistic.toFixed(2)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div style={{ width: 14, height: 10, background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)' }} />
          <span>Rejection Region (α = 0.05)</span>
        </div>
      </div>

      {/* Chart */}
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={data} margin={{ top: 20, right: 20, left: -10, bottom: 10 }}>
          <XAxis dataKey="x" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} type="number" domain={[-4, 4]} tickCount={9} />
          <YAxis hide />
          <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '12px' }} formatter={(v: any) => [Number(v).toFixed(4), 'density']} labelFormatter={(l) => `z = ${l}`} />
          <Area type="monotone" dataKey="density" stroke="#6384ff" fill="url(#nullDist)" strokeWidth={2} />
          <defs>
            <linearGradient id="nullDist" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6384ff" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#6384ff" stopOpacity={0.02} />
            </linearGradient>
          </defs>

          <ReferenceArea x1={critical95} x2={4} fill="#ef4444" fillOpacity={0.15} />

          {ALPHA_LEVELS.map((a) => (
            <ReferenceLine key={a.alpha} x={a.z} stroke={a.color} strokeWidth={2} strokeDasharray="4 3" />
          ))}

          <ReferenceLine
            x={displayStatistic}
            stroke={significant ? '#10b981' : '#94a3b8'}
            strokeWidth={3}
            strokeDasharray="0"
          />

          <ReferenceLine x={0} stroke="var(--text-muted)" strokeDasharray="3 3" strokeWidth={1} />
        </AreaChart>
      </ResponsiveContainer>


      {/* Conclusion Text */}
      <p className="text-sm mt-4 pt-4 border-t" style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
        {significant
          ? `→ ${labelB} differs significantly from ${labelA} (p = ${displayPValue}). The observed statistic (z = ${statistic.toFixed(2)}) is far beyond the critical value, indicating that the difference between the two groups is unlikely to have occurred by chance.`
          : `→ No statistically significant difference was detected between ${labelA} and ${labelB} (p = ${displayPValue}). The observed statistic (z = ${statistic.toFixed(2)}) remains within the expected range, indicating that any observed difference could be due to normal random variation.`}
      </p>
    </div>
  );
}

export function DataAttribution({
  source,
  url,
  citation,
  note,
}: {
  source: string;
  url: string;
  citation: string;
  note: string;
}) {
  return (
    <div
      className="mt-8 rounded-2xl p-6"
      style={{
        background:
          "linear-gradient(135deg, rgba(254,242,242,0.95), rgba(255,251,251,0.95))",
        border: "1px solid rgba(248,113,113,0.25)",
        boxShadow: "0 8px 30px rgba(248,113,113,0.08)",
      }}
    >
      <div className="flex items-start gap-4">
        {/* Icon */}
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0"
          style={{
            background: "rgba(248,113,113,0.12)",
          }}
        >
          <Database
            size={28}
            strokeWidth={2}
            color="#dc2626"
          />
        </div>

        {/* Content */}
        <div className="flex-1">
          <h3
            className="text-lg font-semibold mb-2"
            style={{ color: "#991b1b" }}
          >
            Dataset Source & Attribution
          </h3>

          <p className="text-sm mb-2 text-slate-700">
            <strong>Source:</strong>{" "}
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline transition-opacity hover:opacity-80"
              style={{ color: "#dc2626" }}
            >
              {source}
            </a>
          </p>

          <p
            className="text-xs mb-3"
            style={{
              color: "#64748b",
              fontFamily: "JetBrains Mono",
              lineHeight: 1.7,
            }}
          >
            {citation}
          </p>

          <p
            className="text-sm"
            style={{
              color: "#475569",
              lineHeight: 1.8,
            }}
          >
            {note}
          </p>

          <div
            className="mt-4 rounded-lg px-4 py-3"
            style={{
              background: "rgba(255,255,255,0.55)",
              border: "1px solid rgba(248,113,113,0.15)",
            }}
          >
            <p
              className="text-xs"
              style={{
                color: "#64748b",
                lineHeight: 1.8,
              }}
            >
              This dataset is used solely for academic research,
              statistical analysis, and demonstration purposes within
              this project. This project is not affiliated with,
              endorsed by, or sponsored by the respective organization.
              All trademarks, product names, and datasets remain the
              property of their respective owners.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function UploadedDatasetNotice({
  filename,
}: {
  filename: string;
}) {
  return (
  <div
    className="mt-6 rounded-2xl p-8"
    style={{
        background:
            "linear-gradient(135deg, rgba(255,240,240,0.96), rgba(255,250,250,0.98))",
        border: "1px solid rgba(248,113,113,0.28)"

      }}
    >
      <div className="flex items-start gap-4">

        <div
          className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0"
          style={{
            background: "rgba(248,113,113,0.12)",
          }}
        >
          <Shield
            size={28}
            strokeWidth={2}
            color="#dc2626"
          />
        </div>

        <div className="flex-1">

          <h3
            className="font-semibold text-lg mb-2"
            style={{ color: "#991b1b" }}
          >
            Uploaded Dataset Notice
          </h3>

          <p
            className="text-sm"
            style={{
              color: "#475569",
              lineHeight: 1.8,
            }}
          >
            <strong>{filename}</strong> was uploaded by the user for statistical analysis. This platform performs automated statistical processing only and does not claim ownership of the uploaded dataset or its contents.
          </p>

          <p
            className="mt-3 text-sm"
            style={{
              color: "#475569",
              lineHeight: 1.8,
            }}
          >
            Users are responsible for ensuring they possess the necessary rights and permissions to upload, analyze, and share this dataset and any derived results. Where applicable, users must also comply with relevant privacy and data protection regulations (such as GDPR or CCPA).
          </p>

        </div>

      </div>
    </div>
  );
}

// A louder, top-of-page banner for datasets under stricter (non-CC0) licenses —
// used for Instacart and RetailRocket, not Amazon (which is CC0/unrestricted).
export function LicenseBanner({ text }: { text: string }) {
  return (
    <div className="mb-6 px-4 py-3 rounded-lg text-xs flex items-start gap-2"
      style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', color: '#fbbf24' }}>
      <span className="mt-0.5">ⓘ</span>
      <span className="leading-relaxed">{text}</span>
    </div>
  );
}