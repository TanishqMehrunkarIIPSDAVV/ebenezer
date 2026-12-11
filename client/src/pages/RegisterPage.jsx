import { useRegisterMutation, useDesignationsQuery, useDepartmentsQuery } from '../services/api.js';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';

export default function RegisterPage() {
  const [registerRequest, { isLoading }] = useRegisterMutation();
  const { data: designations } = useDesignationsQuery();
  const { data: departments } = useDepartmentsQuery();
  const { register, handleSubmit, reset } = useForm();

  async function onSubmit(values) {
    try {
      await registerRequest({ ...values, proposedManagerIds: [] }).unwrap();
      toast.success('Registration request submitted');
      reset();
    } catch (error) {
      toast.error(error?.data?.message || 'Registration failed');
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10">
      <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Request Registration</h1>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {[
            ['fullName', 'Full name', 'text'],
            ['employeeId', 'Employee ID', 'text'],
            ['email', 'Email address', 'email'],
            ['mobile', 'Mobile number', 'tel'],
            ['password', 'Password', 'password'],
            ['confirmPassword', 'Confirm password', 'password']
          ].map(([name, label, type]) => <label key={name}>{label}<input required type={type} {...register(name)} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" /></label>)}
          <label>Requested designation<select required {...register('requestedDesignationId')} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2"><option value="">Select designation</option>{designations?.data?.filter((item) => !item.isProtected)?.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label>
          <label>Requested department<select required {...register('requestedDepartmentId')} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2"><option value="">Select department</option>{departments?.data?.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label>
          <label className="sm:col-span-2">Reason<textarea required {...register('reason')} rows="3" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
        </div>
        <div className="mt-5 flex items-center justify-between"><Link className="text-blue-700" to="/login">Back to login</Link><button disabled={isLoading} className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white">Submit request</button></div>
      </form>
    </main>
  );
}
