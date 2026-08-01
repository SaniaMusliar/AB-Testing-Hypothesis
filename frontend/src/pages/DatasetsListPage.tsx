import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Card, SectionHeader } from '../components/UI';
// Simple inline trash icon to avoid dependency on 'lucide-react'
function TrashIcon({ size = 18, className = '', ...props }: any) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

export default function DatasetsListPage() {
  const [datasets, setDatasets] = useState<any[]>([]);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    axios.get('http://localhost:5000/api/datasets').then(r => setDatasets(r.data));
  }, []);

  const deleteDataset = async (
    id: string,
    filename: string
) => {

    const ok = window.confirm(

        `Delete "${filename}"?\n\nThis will permanently delete:\n\n• Uploaded dataset\n• Analysis results\n• Cached reports\n\nThis action cannot be undone.`

    );

    if (!ok) return;

    try{

        setDeleting(id);

        await axios.delete(

            `http://localhost:5000/api/datasets/${id}`

        );

        setDatasets(prev=>

            prev.filter(d=>d.id!==id)

        );

    }

    catch(err){

        alert("Failed to delete dataset.");

    }

  finally {
    setDeleting(null);
}
};

  return (
    <div className="min-h-screen" style={{ paddingLeft: '240px' }}>
      <div className="px-8 py-10">
        <SectionHeader title="Uploaded Datasets" subtitle="Your custom datasets and their analysis status" />
        <div className="space-y-3">
          {datasets.map((ds) => (
  <Card key={ds.id}>
    <div className="flex items-center justify-between">
      {/* Left Side */}
      <div>
        <p className="font-semibold text-slate-200">
          {ds.filename}
        </p>

        <p className="text-xs text-slate-500">
          {ds.uploaded_at}
          {ds.row_count
            ? ` · ${ds.row_count.toLocaleString()} rows`
            : ""}
        </p>
      </div>

      {/* Right Side */}
      <div className="flex items-center gap-4">

        <TrashIcon
          size={18}
          className="text-red-400 hover:text-red-500 cursor-pointer transition-colors"
          onClick={() => deleteDataset(ds.id, ds.filename)}
        />

        <span
          className="text-xs px-2 py-1 rounded"
          style={{
            background:
              ds.status === "done"
                ? "rgba(16,185,129,0.1)"
                : "rgba(245,158,11,0.1)",
            color:
              ds.status === "done"
                ? "#34d399"
                : "#fbbf24",
          }}
        >
          {deleting === ds.id ? "Deleting..." : ds.status}
        </span>

        {ds.status === "done" && (
          <Link
            to={`/datasets/${ds.id}`}
            className="text-xs text-slate-300 underline"
          >
            View →
          </Link>
        )}
      </div>
    </div>
  </Card>
))}

{datasets.length === 0 && (
  <p className="text-slate-500 text-sm">
    No datasets uploaded yet.
  </p>
)}
          
          {datasets.length === 0 && <p className="text-slate-500 text-sm">No datasets uploaded yet.</p>}
        </div>
      </div>
    </div>
  );
}