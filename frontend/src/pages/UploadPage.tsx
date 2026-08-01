import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, SectionHeader, LoadingSpinner } from '../components/UI';

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'processing' | 'error'>('idle');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleUpload = async () => {
    if (!file) return;
    setStatus('uploading');
    const form = new FormData();
    form.append('file', file);

    try {
      const res = await axios.post('http://localhost:5000/api/datasets/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => setProgress(Math.round((e.loaded / (e.total || 1)) * 100)),
      });
      const dsId = res.data.dataset_id;
      setStatus('processing');
      poll(dsId);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Upload failed');
      setStatus('error');
    }
  };

  const poll = (dsId: string) => {
    const interval = setInterval(async () => {
      const res = await axios.get(`http://localhost:5000/api/datasets/${dsId}/status`);
      if (res.data.status === 'done') {
        clearInterval(interval);
        navigate(`/datasets/${dsId}`);
      } else if (res.data.status === 'error') {
        clearInterval(interval);
        setError(res.data.error || 'Analysis failed');
        setStatus('error');
      }
    }, 2000);
  };

  return (
    <div className="min-h-screen" style={{ paddingLeft: '240px' }}>
      <div className="px-8 py-10 max-w-2xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-100 mb-2">Upload <span className="gradient-text">Dataset</span></h1>
          <p className="text-slate-400">CSV or ZIP, up to 2GB. We'll clean it, derive a metric, form A/B groups, and run the appropriate statistical test automatically.</p>
        </div>

        <Card>
          <SectionHeader title="Select File" />
          <input
            type="file"
            accept=".csv,.zip"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="block w-full text-sm text-slate-400 mb-4"
          />
          {file && <p className="text-xs text-slate-500 mb-4">{file.name} — {(file.size / (1024*1024)).toFixed(1)} MB</p>}

          {status === 'uploading' && (
            <div className="mb-4">
              <div className="w-full h-2 rounded-full" style={{ background: 'rgba(99,132,255,0.1)' }}>
                <div className="h-2 rounded-full" style={{ width: `${progress}%`, background: 'linear-gradient(135deg,#6384ff,#a78bfa)' }} />
              </div>
              <p className="text-xs text-slate-500 mt-1">{progress}% uploaded</p>
            </div>
          )}
          {status === 'processing' && <LoadingSpinner message="Cleaning data, deriving metrics, running tests..." />}
          {status === 'error' && <p className="text-sm text-red-400 mb-4">{error}</p>}

          <button
            onClick={handleUpload}
            disabled={!file || status === 'uploading' || status === 'processing'}
            className="px-5 py-2.5 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90 disabled:opacity-40"
            style={{ background: 'linear-gradient(135deg,#6384ff,#a78bfa)' }}>
            Upload & Analyze
          </button>
        </Card>
      </div>
    </div>
  );
}