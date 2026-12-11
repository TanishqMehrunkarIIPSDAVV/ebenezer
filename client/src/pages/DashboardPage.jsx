import { BarChart3, Users, Clock3, AlertTriangle, CheckCircle2, FileText } from 'lucide-react';
import { useDashboardSummaryQuery } from '../services/api.js';

function Card({ title, value, icon: Icon, tone }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700'
  };
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div><p className="text-sm text-slate-500">{title}</p><p className="mt-1 text-2xl font-bold">{value ?? 0}</p></div>
        <div className={`rounded-lg p-3 ${tones[tone]}`}><Icon size={22} /></div>
      </div>
    </article>
  );
}

export default function DashboardPage() {
  const { data, isLoading, error } = useDashboardSummaryQuery();
  if (isLoading) return <div className="animate-pulse rounded-xl bg-white p-8 text-slate-500">Loading dashboard...</div>;
  if (error) return <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">{error?.data?.message || 'Unable to load dashboard'}</div>;
  const summary = data.data;
  return (
    <div>
      <h1 className="mb-5 text-2xl font-bold">Dashboard</h1>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Dashboard summary">
        <Card title="Registered Employees" value={summary.totalEmployees} icon={Users} tone="blue" />
        <Card title="Active Employees" value={summary.activeEmployees} icon={CheckCircle2} tone="green" />
        <Card title="Pending Registrations" value={summary.pendingRegistrations} icon={Clock3} tone="amber" />
        <Card title="Submitted Today" value={summary.submittedToday} icon={FileText} tone="blue" />
        <Card title="Pending Reports" value={summary.pendingReports} icon={BarChart3} tone="amber" />
        <Card title="Overdue Reports" value={summary.overdueReports} icon={AlertTriangle} tone="red" />
        <Card title="Corrections Required" value={summary.correctionReports} icon={FileText} tone="red" />
        <Card title="Compliance" value={`${summary.compliancePercentage}%`} icon={CheckCircle2} tone="green" />
      </section>
    </div>
  );
}
