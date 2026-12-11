import { useState } from 'react';
import { toast } from 'sonner';
import { useCategoriesQuery, useCreateReportMutation } from '../services/api.js';

export default function UploadReportPage() {
  const [file, setFile] = useState(null);
  const [values, setValues] = useState({ title: '', categoryId: '', reportDate: '', reportingPeriod: '', description: '' });
  const [createReport, { isLoading }] = useCreateReportMutation();
  const { data: categories } = useCategoriesQuery();

  function update(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (!file) return toast.error('Select an XLSX file');
    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => formData.append(key, value));
    formData.append('file', file);
    const submitReport = event.nativeEvent.submitter?.dataset.submit === 'true';
    formData.append('submit', String(submitReport));
    try {
      await createReport(formData).unwrap();
      toast.success(submitReport ? 'Report submitted' : 'Draft saved');
    } catch (error) {
      toast.error(error?.data?.message || 'Upload failed');
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 text-2xl font-bold">Upload Report</h1>
      <form onSubmit={submit} className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2">Report title<input required name="title" value={values.title} onChange={update} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
          <label>Category<select required name="categoryId" value={values.categoryId} onChange={update} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2"><option value="">Select category</option>{categories?.data?.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}</select></label>
          <label>Report date<input required type="date" name="reportDate" value={values.reportDate} onChange={update} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
          <label>Reporting period<input required name="reportingPeriod" value={values.reportingPeriod} onChange={update} placeholder="2026-12-11" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
          <label>Excel file<input required type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(event) => setFile(event.target.files?.[0] || null)} className="mt-1 block w-full" /></label>
          <label className="sm:col-span-2">Description<textarea name="description" value={values.description} onChange={update} rows="4" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
        </div>
        <div className="mt-6 flex gap-3">
          <button data-submit="false" disabled={isLoading} className="rounded-lg border border-slate-300 px-4 py-2 font-semibold" type="submit">Save as draft</button>
          <button data-submit="true" disabled={isLoading} className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white" type="submit">Submit report</button>
        </div>
      </form>
    </div>
  );
}
