import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";

const apiBase = `http://${window.location.hostname}:8000`;
const API = `${apiBase}/api/applications/`;

export default function AdminReports() {
  const { user } = useAuth();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);


  const fetchApps = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(API, {
        headers: { 'Authorization': `Token ${user.token}` }
      });
      if (!res.ok) throw new Error("Failed to load applications");
      const data = await res.json();
      setApps(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchApps(); }, []);

  const downloadCSV = () => {
    const counts = apps.reduce((acc, a) => { acc[a.status || 'submitted'] = (acc[a.status || 'submitted'] || 0) + 1; return acc; }, {});
    const rows = [['status', 'count'], ...Object.entries(counts)];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'application-report.csv'; a.click(); URL.revokeObjectURL(url);
  };

  if (loading) return <div className="py-12 text-center">Loading reports...</div>;

  const counts = apps.reduce((acc, a) => { const s = a.status || 'submitted'; acc[s] = (acc[s] || 0) + 1; acc.total = (acc.total || 0) + 1; return acc; }, { total: 0 });
  const pct = (n) => counts.total ? Math.round((n / counts.total) * 100) : 0;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-bold">Reports</h2>
        <div className="flex gap-2">
          <button onClick={fetchApps} className="px-3 py-2 bg-indigo-600 text-white rounded">Refresh</button>
          <button onClick={downloadCSV} className="px-3 py-2 bg-gray-800 text-white rounded">Download CSV</button>
        </div>
      </div>

      {error && <div className="mb-4 text-red-600">{error}</div>}

      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="font-semibold mb-3">Application Overview</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>Submitted</div>
            <div>{counts.submitted || 0} ({pct(counts.submitted || 0)}%)</div>
          </div>
          <div className="w-full bg-gray-100 rounded h-3 overflow-hidden"><div className="h-3 bg-blue-500" style={{ width: `${pct(counts.submitted || 0)}%` }} /></div>

          <div className="flex items-center justify-between">
            <div>Under Review</div>
            <div>{counts.under_review || 0} ({pct(counts.under_review || 0)}%)</div>
          </div>
          <div className="w-full bg-gray-100 rounded h-3 overflow-hidden"><div className="h-3 bg-amber-500" style={{ width: `${pct(counts.under_review || 0)}%` }} /></div>

          <div className="flex items-center justify-between">
            <div>Approved</div>
            <div>{counts.approved || 0} ({pct(counts.approved || 0)}%)</div>
          </div>
          <div className="w-full bg-gray-100 rounded h-3 overflow-hidden"><div className="h-3 bg-green-500" style={{ width: `${pct(counts.approved || 0)}%` }} /></div>

          <div className="flex items-center justify-between">
            <div>Correction Needed</div>
            <div>{counts.rejected || 0} ({pct(counts.rejected || 0)}%)</div>
          </div>
          <div className="w-full bg-gray-100 rounded h-3 overflow-hidden"><div className="h-3 bg-red-500" style={{ width: `${pct(counts.rejected || 0)}%` }} /></div>

        </div>
      </div>

    </div>
  );
}
