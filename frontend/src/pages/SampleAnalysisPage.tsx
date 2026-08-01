import { useState } from 'react';
import AmazonPage from './AmazonPage';
import InstacartPage from './InstacartPage';
import RetailRocketPage from './RetailRocketPage';
import { downloadAllChartsAsZip } from '../api/chartDownload';

const TABS = [
  { key: 'amazon', label: 'Amazon Reviews', icon: '★', color: '#f59e0b' },
  { key: 'Grocery Basket Study', label: 'Grocery Basket', icon: '🛒', color: '#10b981' },
  { key: 'retailrocket', label: 'Retail E-Commerce', icon: '⚡', color: '#6384ff' },
] as const;

type TabKey = typeof TABS[number]['key'];

export default function SampleAnalysisPage() {
  const [active, setActive] = useState<TabKey>('amazon');
  const [downloading, setDownloading] = useState(false);

  const handleDownloadAll = async () => {
    setDownloading(true);
    try {
      await downloadAllChartsAsZip('sample-analysis-content', `${active}_charts_ieee`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div style={{ paddingLeft: '240px' }}>
      {/* Tab bar */}
      <div className="px-8 pt-8 flex items-center justify-between flex-wrap gap-4">
        <div className="flex gap-2 p-1 rounded-xl overflow-x-auto" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}>
  {TABS.map((tab) => (
    <button
      key={tab.key}
      onClick={() => setActive(tab.key)}
      className="px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap flex-shrink-0"
      style={
        active === tab.key
          ? { background: `${tab.color}20`, color: tab.color, border: `1px solid ${tab.color}40` }
          : { color: 'var(--text-secondary)', border: '1px solid transparent' }
      }
    >
      <span>{tab.icon}</span>
      <span>{tab.label}</span>
    </button>
  ))}
</div>

        <button
          onClick={handleDownloadAll}
          disabled={downloading}
          className="px-5 py-2 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90 disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg,#6384ff,#a78bfa)' }}
        >
          {downloading ? 'Preparing ZIP…' : '↓ Download Figures (.zip)'}
        </button>
      </div>

      {/* Active dataset content */}
      <div id="sample-analysis-content">
        {active === 'amazon' && <AmazonPage />}
        {active === 'Grocery Basket Study' && <InstacartPage />}
        {active === 'retailrocket' && <RetailRocketPage />}
      </div>
    </div>
  );
}