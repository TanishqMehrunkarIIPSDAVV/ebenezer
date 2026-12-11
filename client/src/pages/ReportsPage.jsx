import { Link } from 'react-router-dom';
import { useReportsQuery } from '../services/api.js';

export default function ReportsPage() {
  const { data, isLoading, error } = useReportsQuery();
  const reports = data?.data?.items || [];
  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Reports</h1>
        <Link to="/reports/upload" className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Upload Report</Link>
      </div>
      {isLoading && <p>Loading reports...</p>}
      {error && <p className="text-red-600">{error?.data?.message || 'Unable to load reports'}</p>}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b bg-slate-50"><tr><th className="px-4 py-3">Report</th><th className="px-4 py-3">Period</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr></thead>
          <tbody>{reports.map((report) => (
            <tr key={report._id} className="border-b last:border-0">
              <td className="px-4 py-3"><p className="font-medium">{report.title}</p><p className="text-xs text-slate-500">{report.reportNumber}</p></td>
              <td className="px-4 py-3">{report.reportingPeriod}</td>
              <td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold">{report.status}</span></td>
              <td className="px-4 py-3"><Link className="text-blue-700 hover:underline" to={`/reports/${report._id}`}>View</Link></td>
            </tr>
          ))}{!isLoading && reports.length === 0 && <tr><td colSpan="4" className="px-4 py-10 text-center text-slate-500">No reports found</td></tr>}</tbody>
        </table>
      </div>
    </div>
  );
}
