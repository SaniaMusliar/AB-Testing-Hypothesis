import { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import {
  KpiCard, SectionHeader, Card, DecisionBanner, ResultsGrid,
  LoadingSpinner, ColumnTable, SignificanceChart,
  CleaningFunnel, GroupFormationPanel, HypothesisBlock,
  ReasoningFlow, FormulaBlock, InterpretationBlock, RecommendationList,UploadedDatasetNotice,
} from '../components/UI';
import { downloadAllChartsAsZip } from '../api/chartDownload';

export default function DatasetResultPage() {
  const { id } = useParams();
  const [d, setD] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [activeTab, setActiveTab] = useState<'ai' | 'custom'>('ai');
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customResult, setCustomResult] = useState<any>(null);
  const [customLoading, setCustomLoading] = useState(false);
  const [columns, setColumns] = useState<string[]>([]);
  
  // Custom form state
  const [groupCol, setGroupCol] = useState('');
  const [metricCol, setMetricCol] = useState('');
  const [derivedName, setDerivedName] = useState('');
  const [derivedExpr, setDerivedExpr] = useState('');
  const [useDerivedAsGroup, setUseDerivedAsGroup] = useState(false);
  const [groupingStrategy, setGroupingStrategy] = useState('existing');
  const [manualRuleA, setManualRuleA] = useState('');
  const [manualRuleB, setManualRuleB] = useState('');
  const [sampleSizeMode, setSampleSizeMode] = useState<'full' | 'custom'>('full');
  const [customSampleSize, setCustomSampleSize] = useState('');
  const [sampleSizeError, setSampleSizeError] = useState('');
  const [testName, setTestName] = useState('Auto');
  const [confidenceLevel, setConfidenceLevel] = useState(0.95);
  const [alternative, setAlternative] = useState('two-sided');
  const [chartsDownloading, setChartsDownloading] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setD(null);
    setLoading(true);
    setError(null);
    setCustomResult(null);
    setActiveTab('ai');

    const fetchResult = () => {
      axios.get(`http://localhost:5000/api/datasets/${id}/ab-test`)
        .then(r => {
          const status = r.data?.status;
          if (status && status !== 'done') {
            if (status === 'error') {
              setError(r.data.error || 'Analysis failed');
              setLoading(false);
              if (intervalRef.current) clearInterval(intervalRef.current);
            }
            return;
          }
          setD(r.data);
          if (r.data?.columns && columns.length === 0) {
            setColumns(r.data.columns.map((c: any) => c.name));
          }
          setLoading(false);
          if (intervalRef.current) clearInterval(intervalRef.current);
        })
        .catch(() => {
          setError('Failed to load results');
          setLoading(false);
          if (intervalRef.current) clearInterval(intervalRef.current);
        });
    };

    fetchResult();
    intervalRef.current = setInterval(fetchResult, 2000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [id]);

  const handleDownloadHTML = (data: any, _filenamePrefix: string) => {
    if (!data) return;
    setIsDownloading(true);
    const timestamp = new Date().toLocaleDateString();
    const displayPValue = data.p_value_formatted || (data.p_value < 0.0001 ? '< 0.0001' : String(data.p_value));
    
    const htmlContent = `
<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8">
  <title>A/B Test Report - ${data.metric?.name || 'Analysis'}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <style>
    :root { --bg-primary: #080d1a; --bg-secondary: #0f1629; --text-primary: #e2e8f0; --text-secondary: #94a3b8; --text-muted: #64748b; --border-color: rgba(99,132,255,0.12); --card-bg: rgba(15,22,41,0.7); }
    body { background: var(--bg-primary); color: var(--text-primary); font-family: 'Inter', system-ui, sans-serif; margin: 0; padding: 40px 20px; }
    .container { max-width: 1200px; margin: 0 auto; }
    .header { text-align: center; margin-bottom: 48px; padding-bottom: 32px; border-bottom: 2px solid var(--border-color); }
    .badge { display: inline-block; font-size: 12px; font-weight: 600; padding: 6px 14px; border-radius: 9999px; margin-bottom: 16px; background: rgba(99,132,255,0.08); color: #8fa4ff; border: 1px solid rgba(99,132,255,0.15); }
    h1 { font-size: 36px; font-weight: 700; margin: 16px 0 8px; background: linear-gradient(135deg, #6384ff, #a78bfa); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .subtitle { font-size: 16px; color: var(--text-secondary); max-width: 800px; margin: 0 auto; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-bottom: 40px; }
    .kpi-card { background: var(--card-bg); border: 1px solid var(--border-color); border-radius: 16px; padding: 24px; }
    .kpi-label { font-size: 12px; font-weight: 600; text-transform: uppercase; color: var(--text-secondary); margin-bottom: 8px; }
    .kpi-value { font-size: 32px; font-weight: 700; margin-bottom: 4px; }
    .section { background: var(--card-bg); border: 1px solid var(--border-color); border-radius: 16px; padding: 32px; margin-bottom: 24px; }
    .section-title { font-size: 20px; font-weight: 600; margin-bottom: 20px; }
    .results-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 24px; }
    .result-item { background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: 12px; padding: 16px; }
    .decision-sig { background: linear-gradient(135deg, rgba(16,185,129,0.08), rgba(5,150,105,0.04)); border: 1px solid rgba(16,185,129,0.2); border-radius: 16px; padding: 24px; }
    .decision-not-sig { background: linear-gradient(135deg, rgba(245,158,11,0.08), rgba(217,119,6,0.04)); border: 1px solid rgba(245,158,11,0.2); border-radius: 16px; padding: 24px; }
    .print-btn { position: fixed; top: 20px; right: 20px; padding: 12px 24px; background: linear-gradient(135deg, #6384ff, #a78bfa); color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; z-index: 100; }
    @media print { .print-btn { display: none; } }
  </style>
</head>
<body>
  <button class="print-btn" onclick="window.print()">🖨️ Print Report</button>
  <div class="container">
    <div class="header">
      <span class="badge">A/B Test Analysis Report</span>
      <h1>${data.metric?.name || 'Custom'} Analysis</h1>
      <p class="subtitle">${data.business_question || ''}</p>
      <p style="font-size: 13px; color: var(--text-muted); margin-top: 16px;">Generated: ${timestamp}</p>
    </div>
    <div class="kpi-grid">
      <div class="kpi-card"><p class="kpi-label">Total Rows</p><p class="kpi-value" style="color: #6384ff;">${(data.row_count || 0).toLocaleString()}</p></div>
      <div class="kpi-card"><p class="kpi-label">Group A</p><p class="kpi-value" style="color: #60a5fa;">${(data.group_a?.count || 0).toLocaleString()}</p><p style="font-size: 12px; color: var(--text-secondary);">${data.group_a?.label || ''}</p></div>
      <div class="kpi-card"><p class="kpi-label">Group B</p><p class="kpi-value" style="color: #a78bfa;">${(data.group_b?.count || 0).toLocaleString()}</p><p style="font-size: 12px; color: var(--text-secondary);">${data.group_b?.label || ''}</p></div>
      <div class="kpi-card"><p class="kpi-label">P-Value</p><p class="kpi-value" style="color: ${data.significant ? '#10b981' : '#f59e0b'};">${displayPValue}</p></div>
    </div>
    <div class="section"><h2 class="section-title">Results</h2><div class="results-grid">
      <div class="result-item"><p style="font-size: 12px; color: var(--text-muted);">Statistic</p><p style="font-size: 18px; font-weight: 600;">${data.statistic}</p></div>
      <div class="result-item"><p style="font-size: 12px; color: var(--text-muted);">P-Value</p><p style="font-size: 18px; font-weight: 600;">${displayPValue}</p></div>
      <div class="result-item"><p style="font-size: 12px; color: var(--text-muted);">Effect Size</p><p style="font-size: 18px; font-weight: 600;">${data.effect_size ?? '—'}</p></div>
    </div></div>
  </div>
</body>
</html>
    `;
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    setIsDownloading(false);
  };

const runCustomAnalysis = async () => {
    // Validate grouping
    if (!groupCol && !useDerivedAsGroup && groupingStrategy === 'existing') {
      alert('Please select a grouping variable or choose a grouping strategy.');
      return;
    }
    if (groupingStrategy === 'manual' && (!manualRuleA || !manualRuleB)) {
      alert('Please define both Group A and Group B rules for manual grouping.');
      return;
    }
    // Validate outcome (including derived metric)
    if (!metricCol) {
      alert('Please select an outcome variable or create a derived metric.');
      return;
    }
    // Validate derived metric expression if name is provided
    if (derivedName && !derivedExpr) {
      alert('Please provide an expression for the derived metric.');
      return;
    }
    setCustomLoading(true);

    try {
      const res = await axios.post(`http://localhost:5000/api/datasets/${id}/custom-ab-test`, {
        group_col: groupCol,
        metric_col: metricCol,
        derived_name: derivedName || undefined,
        derived_expr: derivedExpr || undefined,
        use_derived_as_group: useDerivedAsGroup,
        test_name: testName,
        confidence_level: confidenceLevel,
        alternative,
        sample_size: sampleSizeMode === 'custom' && customSampleSize ? parseInt(customSampleSize) : undefined,
        grouping_strategy: groupingStrategy,
        manual_rule_a: manualRuleA || undefined,
        manual_rule_b: manualRuleB || undefined,
      });
      setCustomResult(res.data);
      setActiveTab('custom');
      setShowCustomModal(false);
    } catch (e) {
      alert('Custom analysis failed: ' + ((e as any).response?.data?.error || 'Unknown error'));
    } finally {
      setCustomLoading(false);
    }
  };

  const renderAnalysis = (data: any, isCustom: boolean) => {
    if (!data) return null;
    if (data.no_experiment || !data.valid) {
      return (
        <div className="px-8 py-10">
          <div className="mb-8">
            <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full mb-3" style={{ background: 'rgba(245,158,11,0.15)', color: '#fbbf24', border: '1px solid rgba(245,158,11,0.25)' }}>
              {isCustom ? 'Custom Analysis Could Not Be Performed' : 'No Meaningful Experiment'}
            </span>
            <h1 className="text-3xl font-bold text-slate-100 mb-2">{isCustom ? 'Custom Analysis' : 'Dataset'} <span className="gradient-text">Analysis Report</span></h1>
            <p className="text-slate-400">{data.message}</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
            <KpiCard label="Total Rows" value={(data.row_count || 0).toLocaleString()} icon="📁" accent="#6384ff" />
            <KpiCard label="Columns" value={(data.columns || []).length} icon="▤" accent="#a78bfa" />
            <KpiCard label="Valid Combinations" value={0} icon="✕" accent="#f59e0b" />
          </div>

          <Card className="mb-6">
            <SectionHeader title={isCustom ? 'Why Custom Analysis Could Not Be Performed' : 'Why No Experiment Was Generated'} />
            <ul className="space-y-2 mb-6">
              {(data.reasons || []).map((r: string, i: number) => (
                <li key={i} className="text-sm text-slate-400 flex gap-2">
                  <span className="text-amber-400 flex-shrink-0">•</span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs font-semibold text-slate-400 mb-2">{isCustom ? 'Suggestions' : 'Recommendations'}</p>
            <RecommendationList items={data.recommendations || []} />
          </Card>
        </div>
      );
    }

    return (
      <div className="px-8 py-10">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full mb-3" style={{ background: 'rgba(99,132,255,0.15)', color: '#8fa4ff', border: '1px solid rgba(99,132,255,0.25)' }}>
              {isCustom ? 'Custom Analysis' : 'Uploaded Dataset — Auto-Generated Analysis'}
            </span>
            <h1 className="text-3xl font-bold text-slate-100 mb-2">
              {data.metric?.name} <span className="gradient-text">A/B Analysis</span>
            </h1>
            <p className="text-slate-400">{data.business_question}</p>
          </div>
          {!isCustom && (
            <div className="flex flex-col items-end gap-3">
              <Card className="p-3 max-w-sm bg-gradient-to-r from-slate-900/60 to-slate-800/40 border-slate-700">
                <p className="text-xs text-slate-300">
                  <strong className="text-slate-200">Need help?</strong> The <a href="/statistical-guide" className="text-blue-400 hover:underline">Statistical Guide</a> explains every option with examples.
                </p>
              </Card>
              <button
                onClick={() => setShowCustomModal(true)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-400 hover:to-purple-400 shadow-lg transition-all"
              >
                ⚙️ Customize Analysis
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <KpiCard label="Total Rows" value={(data.row_count || 0).toLocaleString()} icon="📁" accent="#6384ff" />
          <KpiCard label="Group A" value={(data.group_a?.count || 0).toLocaleString()} icon="↓" accent="#60a5fa" subtitle={data.group_a?.label} />
          <KpiCard label="Group B" value={(data.group_b?.count || 0).toLocaleString()} icon="↑" accent="#a78bfa" subtitle={data.group_b?.label} />
          <KpiCard 
            label="P-Value" 
            value={data.p_value_formatted || (data.p_value < 0.0001 ? '< 0.0001' : data.p_value?.toFixed(6))} 
            accent={data.significant ? '#10b981' : '#f59e0b'}
            subtitle={data.significant ? 'Significant' : 'Not Significant'}
          />
        </div>

        <Card className="mb-6">
          <SectionHeader title="Dataset Understanding" badge="Step 1" />
          <div className="flex flex-wrap gap-4 mb-4 text-xs text-slate-400">
            <span>Rows: <span className="text-slate-200">{(data.dataset_understanding?.row_count || 0).toLocaleString()}</span></span>
            <span>Columns: <span className="text-slate-200">{data.dataset_understanding?.column_count || 0}</span></span>
          </div>
          <ColumnTable columns={(data.dataset_understanding?.columns || []).map((c: any) => ({
            name: c.name, type: c.dtype, used: c.role === 'selected_group' || c.role === 'selected_metric', reason: `${c.role.replace('_', ' ')} — ${c.reason} (${c.unique} unique, ${c.null_pct}% null)`,
          }))} />
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Cleaning Summary" badge="Step 2" />
          <CleaningFunnel
            rowsBefore={data.cleaning_summary?.rows_before || 0}
            duplicatesRemoved={data.cleaning_summary?.duplicates_removed || 0}
            fullyNullColumnsDropped={data.cleaning_summary?.fully_null_columns_dropped || 0}
            dtypeConversions={data.cleaning_summary?.dtype_conversions_detected || 0}
            rowsAfter={data.cleaning_summary?.rows_after || 0}
          />
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Selected Group" badge="Step 4" />
          <p className="text-slate-200 font-semibold mb-1">{data.selected_group?.column}</p>
          <p className="text-sm text-slate-400">{data.selected_group?.reason}</p>
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Selected Metric" badge="Step 6" />
          <p className="text-slate-200 font-semibold mb-1">{data.selected_metric?.column}</p>
          <p className="text-sm text-slate-400">{data.selected_metric?.reason}</p>
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Business Question" badge="Step 7" />
          <p className="text-lg text-slate-200">{data.business_question}</p>
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Group Formation" badge="Step 8" />
          <p className="text-sm text-slate-400 mb-4">{data.grouping_criterion}</p>
          <GroupFormationPanel groupA={data.group_formation?.group_a} groupB={data.group_formation?.group_b} />
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Hypothesis" badge="Step 9" />
          <HypothesisBlock h0={data.hypothesis?.h0} h1={data.hypothesis?.h1} />
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Statistical Test Selection" badge="Step 10" />
          <ReasoningFlow steps={data.test_selection_reasoning || []} />
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Formula" badge={`Step 11: ${data.test_name}`} />
          <FormulaBlock testName={data.test_name} />
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Results" badge="Step 12" />
          <ResultsGrid items={[
            { label: 'Statistic', value: data.statistic, highlight: true },
            { label: 'P-Value', value: data.p_value_formatted || (data.p_value < 0.0001 ? '< 0.0001' : data.p_value?.toFixed(6)), highlight: true },
            { label: 'Difference', value: data.difference },
            { label: 'Effect Size', value: data.effect_size ?? '—' },
            { label: '95% CI (lower)', value: data.confidence_interval?.[0] },
            { label: '95% CI (upper)', value: data.confidence_interval?.[1] },
          ]} />
          <div className="mt-5">
            <DecisionBanner significant={data.significant} pValue={data.p_value_formatted || (data.p_value < 0.0001 ? '< 0.0001' : data.p_value?.toFixed(6))} decision={data.decision} conclusion={data.significant
                ? `There is a statistically significant difference (p < 0.05, diff = ${data.difference}) between the two groups.`
                : 'No statistically significant difference was found between the two groups.'} />
          </div>
        </Card>

        <Card className="mb-6">
          <SectionHeader title="Interpretation" badge="Step 13" />
          <InterpretationBlock
            statistical={data.interpretation?.statistical_significance}
            practical={data.interpretation?.practical_significance}
            business={data.interpretation?.business_interpretation}
          />
        </Card>

        {data.business_insight && (
          <Card className="mb-6">
            <SectionHeader title="Business Insight" />
            <div className="p-4 rounded-lg" style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)' }}>
              <div className="flex gap-3 items-start">
                <span className="text-emerald-400 text-lg flex-shrink-0">💡</span>
                <p className="text-sm text-slate-300 leading-relaxed">{data.business_insight}</p>
              </div>
            </div>
          </Card>
        )}

        <Card className="mb-6">
          <SectionHeader title="Business Recommendation" badge="Step 14" />
          <RecommendationList items={data.business_recommendations || []} />
        </Card>

        {data.normal_curves && (
          <Card className="mb-6">
            <SectionHeader title="Distribution Comparison" subtitle="Bell curve, alpha markers, and rejection region" />
            <SignificanceChart
              meanA={data.group_a?.mean} stdA={data.normal_curves?.std_a ?? 1} nA={data.group_a?.count} labelA={data.group_a?.label}
              meanB={data.group_b?.mean} stdB={data.normal_curves?.std_b ?? 1} nB={data.group_b?.count} labelB={data.group_b?.label}
              statistic={data.statistic} pValue={data.p_value} pValueFormatted={data.p_value_formatted || (data.p_value < 0.0001 ? '< 0.0001' : String(data.p_value))} significant={data.significant}
            />
          </Card>
        )}

        {/* Suitability Assessment - FIXED: was checking d.suitability_assessment, now checks data.suitability_assessment */}
        {data.suitability_assessment && (
          <Card className="mb-6">
            <SectionHeader title="Was A/B Testing Suitable?" />
            <div className={`p-4 rounded-lg ${data.suitability_assessment.suitable ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-amber-500/10 border border-amber-500/20'}`}>
              <div className="flex gap-3 items-start">
                <span className="text-lg flex-shrink-0">{data.suitability_assessment.suitable ? '✓' : '⚠'}</span>
                <div>
                  <p className={`text-sm font-semibold mb-2 ${data.suitability_assessment.suitable ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {data.suitability_assessment.suitable ? 'A/B Testing Was Appropriate' : 'A/B Testing May Not Be Ideal'}
                  </p>
                  <p className="text-sm text-slate-300 mb-2">{data.suitability_assessment.message}</p>
                  {data.suitability_assessment.reasons && (
                    <ul className="text-xs text-slate-400 space-y-1">
                      {data.suitability_assessment.reasons.map((r: string, i: number) => (
                        <li key={i}>• {r}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </Card>
        )}

        <Card className="mb-6">
          <SectionHeader title="Download Report" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex flex-col justify-between p-5 rounded-xl bg-slate-900/40 border border-slate-800/80">
              <div className="mb-4">
                <p className="font-semibold text-slate-200 mb-1">Interactive HTML Report</p>
                <p className="text-xs text-slate-500">Opens in a new tab with interactive graphs.</p>
              </div>
              <button onClick={() => handleDownloadHTML(data, isCustom ? 'custom' : 'ai')} disabled={isDownloading} className={`w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold rounded-lg shadow-lg transition-all ${isDownloading ? 'opacity-50' : ''}`}>
                {isDownloading ? '⏳ Generating...' : '📄 Open HTML Report'}
              </button>
            </div>
            <div className="flex flex-col justify-between p-5 rounded-xl bg-slate-900/40 border border-slate-800/80">
              <div className="mb-4">
                <p className="font-semibold text-slate-200 mb-1">Raw JSON Statistics</p>
                <p className="text-xs text-slate-500">Export complete calculations in JSON format.</p>
              </div>
              <button onClick={() => {
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${data.metric?.name || 'analysis'}_ab_test_results.json`;
                a.click();
                URL.revokeObjectURL(url);
              }} className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-sm font-semibold rounded-lg shadow-lg transition-all">
                ↓ Download JSON
              </button>
              
            </div>
            <div className="md:col-span-2 mt-2">
    <UploadedDatasetNotice
        filename={d?.dataset_name || d?.filename || "Uploaded Dataset"}
    />
</div>
          </div>
        </Card>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ paddingLeft: '240px' }}>
        <LoadingSpinner message="Loading results..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ paddingLeft: '240px' }}>
        <p className="text-red-400 text-sm">{error}</p>
      </div>
    );
  }

  if (!d) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ paddingLeft: '240px' }}>
        <LoadingSpinner message="Loading results..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ paddingLeft: '240px' }}>
      {/* Tab Bar */}
<div className="px-8 pt-6 flex items-center justify-between flex-wrap gap-4 border-b border-slate-800">
  <div className="flex items-center gap-4">
    <button
      onClick={() => setActiveTab('ai')}
      className={`pb-3 text-sm font-semibold transition-colors ${activeTab === 'ai' ? 'text-blue-400 border-b-2 border-blue-400' : 'text-slate-500 hover:text-slate-300'}`}
    >
      ⚙️ System Recommendation
    </button>
    <button
      onClick={() => setActiveTab('custom')}
      className={`pb-3 text-sm font-semibold transition-colors ${activeTab === 'custom' ? 'text-purple-400 border-b-2 border-purple-400' : 'text-slate-500 hover:text-slate-300'}`}
    >
      ⚙️ Custom Analysis
    </button>
  </div>
  <button
    onClick={async () => {
      setChartsDownloading(true);
      try {
        await downloadAllChartsAsZip('dataset-result-content', `${(d?.metric?.name || 'dataset')}_charts_ieee`);
      } finally {
        setChartsDownloading(false);
      }
    }}
    disabled={chartsDownloading}
    className="px-5 py-2 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90 disabled:opacity-50 mb-2"
    style={{ background: 'linear-gradient(135deg,#6384ff,#a78bfa)' }}
  >
    {chartsDownloading ? 'Preparing ZIP…' : '↓ Download Figures (.zip)'}
  </button>
</div>

      {/* Comparison Card */}
      {customResult && customResult.valid && d.valid && (
        <div className="px-8 pt-4">
          <Card className="mb-4 bg-gradient-to-r from-slate-900/80 to-slate-800/40 border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Comparison</p>
                <p className="text-sm text-slate-300">
                  {customResult.significant && !d.significant ? 'Custom Analysis produced stronger statistical evidence.' :
                   !customResult.significant && d.significant ? 'System Recommendation produced stronger statistical evidence.' :
                   'Both analyses are statistically significant.'}
                </p>
              </div>
              <div className="flex gap-6 text-right">
                <div>
                  <p className="text-xs text-slate-500">System Recommendation p-value</p>
                  <p className="text-sm font-mono font-semibold text-blue-400">{d.p_value_formatted || d.p_value?.toFixed(4)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Custom p-value</p>
                  <p className="text-sm font-mono font-semibold text-purple-400">{customResult.p_value_formatted || customResult.p_value?.toFixed(4)}</p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Content */}
      <div id="dataset-result-content">
      {activeTab === 'ai' ? renderAnalysis(d, false) : (
        customResult ? renderAnalysis(customResult, true) : (
          <div className="px-8 py-20 flex flex-col items-center justify-center text-center min-h-[60vh]">
            <div className="mb-4 text-5xl">⚙️</div>
            <h2 className="text-2xl font-bold text-slate-100 mb-3">Custom Analysis</h2>
            <p className="text-sm text-slate-400 mb-8 max-w-md leading-relaxed">
              No custom analysis has been run yet. Select a grouping variable, 
              outcome metric, and statistical test to perform your own A/B experiment.
            </p>
            <button
              onClick={() => setShowCustomModal(true)}
              className="px-6 py-3 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-400 hover:to-purple-400 shadow-lg hover:shadow-xl transition-all flex items-center gap-2"
            >
              ⚙️ Customize Analysis
            </button>
          </div>
          )
      )}
      </div>

      {/* Custom Analysis Modal */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            
            {/* Info Banner */}
            <div className="mb-4 p-3 rounded-lg bg-slate-800/50 border border-slate-700">
              <p className="text-xs text-slate-400">
                <strong className="text-slate-300">Customize your experiment.</strong> Unsure about options? Check the <a href="/statistical-guide" className="text-blue-400 hover:underline">📚 Statistical Guide</a> for explanations and examples.
              </p>
            </div>

            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-100">Customize Analysis</h2>
              <button onClick={() => setShowCustomModal(false)} className="text-slate-400 hover:text-white text-2xl">&times;</button>
            </div>

            <div className="space-y-4">
              {/* Grouping Variable */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Grouping Variable</label>
                <select value={groupCol} onChange={e => setGroupCol(e.target.value)} disabled={useDerivedAsGroup || groupingStrategy !== 'existing'} className={`w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500 ${(useDerivedAsGroup || groupingStrategy !== 'existing') ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  <option value="">{useDerivedAsGroup ? '— Using derived metric —' : groupingStrategy !== 'existing' ? '— Using split strategy —' : 'Select column...'}</option>
                  {!useDerivedAsGroup && groupingStrategy === 'existing' && columns.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                {useDerivedAsGroup && <p className="text-xs text-slate-500 mt-1">Grouping variable ignored — using derived metric instead.</p>}
                {groupingStrategy !== 'existing' && !useDerivedAsGroup && <p className="text-xs text-slate-500 mt-1">Grouping variable ignored — using split strategy instead.</p>}
              </div>

              {/* Grouping Strategy */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Grouping Strategy</label>
                <select value={groupingStrategy} onChange={e => setGroupingStrategy(e.target.value)} disabled={useDerivedAsGroup} className={`w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500 ${useDerivedAsGroup ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  <option value="existing">Existing Categories (default)</option>
                  <option value="median">Median Split</option>
                  <option value="mean">Mean Split</option>
                  <option value="quantile">Quantile Split (Top 50% vs Bottom 50%)</option>
                  <option value="manual">Manual Rules</option>
                </select>
              </div>

              {/* Manual Groups */}
              {groupingStrategy === 'manual' && !useDerivedAsGroup && (
                <div className="border-t border-slate-800 pt-4 space-y-3">
                  <p className="text-xs font-semibold text-slate-500">Define Manual Groups</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">Group A Rule</label>
                      <input type="text" placeholder="e.g. Score {'<='} 3" value={manualRuleA} onChange={e => setManualRuleA(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">Group B Rule</label>
                      <input type="text" placeholder="e.g. Score {'>='} 4" value={manualRuleB} onChange={e => setManualRuleB(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500" />
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">Use column name with operator. Examples: Score {'<='} 3, Age {'>'} 30, Income {'>='} 50000</p>
                </div>
              )}

                            {/* Outcome Variable */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Outcome Variable</label>
                <select value={metricCol} onChange={e => setMetricCol(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500">
                  <option value="">Select column...</option>
                  {/* Add derived metric as first option if defined */}
                  {derivedName && derivedExpr && (
                    <option value={derivedName} style={{ color: '#10b981' }}>📊 {derivedName} (derived)</option>
                  )}
                  {/* Then show existing columns */}
                  {columns.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                {derivedName && derivedExpr && (
                  <p className="text-xs text-emerald-400 mt-1">✓ Derived metric available as outcome</p>
                )}
              </div>

              {/* Derived Metric */}
              <div className="border-t border-slate-800 pt-4">
                <p className="text-xs font-semibold text-slate-500 mb-2">Optional Derived Metric</p>
                <input
                  type="text"
                  placeholder="Metric Name (e.g. Conversion Rate)"
                  value={derivedName}
                  onChange={e => setDerivedName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 mb-2 focus:outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  placeholder="Expression (e.g. Clicks / Impressions)"
                  value={derivedExpr}
                  onChange={e => setDerivedExpr(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                />
                <p className="text-xs text-slate-600 mt-1">Use column names directly. Example: Revenue / Quantity</p>
              </div>

              {/* Derived as Group */}
              <div className="border-t border-slate-800 pt-4">
                <label className="flex items-center gap-2 mb-3">
                  <input
                    type="checkbox"
                    checked={useDerivedAsGroup}
                    onChange={e => setUseDerivedAsGroup(e.target.checked)}
                    className="rounded bg-slate-800 border-slate-600 text-blue-500 focus:ring-blue-500"
                  />
                  <span className="text-sm text-slate-300">Use derived metric as grouping variable</span>
                </label>
              </div>

              {/* Test & Confidence */}
              <div className="border-t border-slate-800 pt-4 grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Statistical Test</label>
                  <select value={testName} onChange={e => setTestName(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500">
                    <option value="Auto">Auto</option>
                    <option value="Welch">Welch t-test</option>
                    <option value="Student">Student t-test</option>
                    <option value="Mann-Whitney">Mann-Whitney</option>
                    <option value="Proportion Z">Proportion Z-Test</option>
                    <option value="Chi Square">Chi Square</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Confidence Level</label>
                  <select value={confidenceLevel} onChange={e => setConfidenceLevel(Number(e.target.value))} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500">
                    <option value={0.90}>90%</option>
                    <option value={0.95}>95%</option>
                    <option value={0.99}>99%</option>
                  </select>
                </div>
              </div>

              {/* Sample Size */}
              <div className="border-t border-slate-800 pt-4">
                <p className="text-xs font-semibold text-slate-500 mb-2">Sample Size</p>
                <div className="space-y-2 mb-3">
                  <label className="flex items-center gap-2">
                    <input type="radio" name="sampleSize" checked={sampleSizeMode === 'full'} onChange={() => { setSampleSizeMode('full'); setSampleSizeError(''); }} className="bg-slate-800 border-slate-600 text-blue-500" />
                    <span className="text-sm text-slate-400">Use Full Dataset</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="radio" name="sampleSize" checked={sampleSizeMode === 'custom'} onChange={() => setSampleSizeMode('custom')} className="bg-slate-800 border-slate-600 text-blue-500" />
                    <span className="text-sm text-slate-400">Custom Sample Size</span>
                  </label>
                </div>
                {sampleSizeMode === 'custom' && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Available Records: {d?.row_count?.toLocaleString() || '—'}</p>
                    <input
                      type="number"
                      min={1}
                      max={d?.row_count || 999999}
                      placeholder="Enter sample size..."
                      value={customSampleSize}
                      onChange={e => {
                        setCustomSampleSize(e.target.value);
                        const val = parseInt(e.target.value);
                        if (!e.target.value) setSampleSizeError('');
                        else if (isNaN(val) || val < 1) setSampleSizeError('Must be at least 1');
                        else if (val > (d?.row_count || 0)) setSampleSizeError(`Cannot exceed ${d?.row_count?.toLocaleString()} records`);
                        else setSampleSizeError('');
                      }}
                      className={`w-full bg-slate-800 border rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500 ${sampleSizeError ? 'border-red-500' : 'border-slate-700'}`}
                    />
                    {sampleSizeError && <p className="text-xs text-red-400 mt-1">{sampleSizeError}</p>}
                  </div>
                )}
              </div>

              {/* Alternative */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Alternative Hypothesis</label>
                <select value={alternative} onChange={e => setAlternative(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500">
                  <option value="two-sided">Two-sided</option>
                  <option value="greater">Greater</option>
                  <option value="less">Less</option>
                </select>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex gap-3">
              <button
                onClick={runCustomAnalysis}
                disabled={customLoading || !metricCol || (!groupCol && !useDerivedAsGroup && groupingStrategy === 'existing') || !!sampleSizeError}
                className={`flex-1 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-sm font-semibold rounded-lg shadow-lg transition-all ${customLoading || !metricCol || (!groupCol && !useDerivedAsGroup && groupingStrategy === 'existing') || !!sampleSizeError ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {customLoading ? '⏳ Running...' : '▶ Run Analysis'}
              </button>
              <button
                onClick={() => setShowCustomModal(false)}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold rounded-lg border border-slate-700 transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}