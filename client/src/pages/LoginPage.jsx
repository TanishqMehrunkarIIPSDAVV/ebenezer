import { useForm } from 'react-hook-form';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useLoginMutation } from '../services/api.js';
import { setCredentials } from '../features/auth/authSlice.js';

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [login, { isLoading }] = useLoginMutation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm();

  async function onSubmit(values) {
    try {
      const result = await login(values).unwrap();
      dispatch(setCredentials(result.data));
      toast.success('Login successful');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error?.data?.message || 'Unable to log in');
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center px-4">
      <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-lg" aria-labelledby="login-title">
        <div className="mb-7 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#0F172A] text-xl font-bold text-[#D4A017]">ES</div>
          <p className="mt-3 text-sm font-semibold text-blue-700">EDRS</p>
          <h1 id="login-title" className="mt-1 text-xl font-bold text-slate-900">Ebenezer Senior Secondary School, Dewas</h1>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="employeeId" className="mb-1 block text-sm font-medium">Employee ID</label>
            <input id="employeeId" className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100" {...register('employeeId', { required: 'Employee ID is required' })} />
            {errors.employeeId && <p className="mt-1 text-sm text-red-600">{errors.employeeId.message}</p>}
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium">Password</label>
            <div className="relative">
              <input id="password" type={showPassword ? 'text' : 'password'} className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-10 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100" {...register('password', { required: 'Password is required' })} />
              <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-2 text-slate-500" onClick={() => setShowPassword((value) => !value)}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>}
          </div>
          <button disabled={isLoading} className="w-full rounded-lg bg-[#1D4ED8] px-4 py-2.5 font-semibold text-white disabled:opacity-60" type="submit">
            {isLoading ? 'Signing in...' : 'Login'}
          </button>
        </form>
        <div className="mt-5 flex justify-between text-sm">
          <Link className="text-blue-700 hover:underline" to="/forgot-password">Forgot password</Link>
          <Link className="text-blue-700 hover:underline" to="/register">Request registration</Link>
        </div>
      </section>
    </main>
  );
}
