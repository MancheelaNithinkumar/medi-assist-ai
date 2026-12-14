import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';

const loginSchema = z.object({
  usernameOrEmail: z.string().min(1, 'Username or Email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});

type LoginFormData = z.infer<typeof loginSchema>;

const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const isExpired = new URLSearchParams(location.search).get('expired') === 'true';

  const onSubmit = async (data: LoginFormData) => {
    setError(null);
    setLoading(true);
    try {
      await login(data.usernameOrEmail, data.password);
      const destination = (location.state as any)?.from?.pathname || '/';
      navigate(destination, { replace: true });
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.detail ||
        'Could not log in. Please check your credentials and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FB] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Brand Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-7 h-7 rounded-md bg-[#0F766E] flex items-center justify-center">
              <span className="text-white font-semibold text-xs">M</span>
            </div>
            <span className="font-semibold text-[15px] text-[#171717] tracking-tight">
              MediAssist
            </span>
          </div>
          <h1 className="text-xl font-semibold text-[#171717] tracking-tight">
            Sign in to your account
          </h1>
          <p className="text-sm text-[#737373] mt-1">
            Manage your medications and daily schedules
          </p>
        </div>

        {/* Form Container */}
        <div className="bg-white border border-[#EAEAEA] rounded-lg p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          {isExpired && (
            <div className="mb-4 p-3 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Your session has expired. Please sign in again.</span>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label htmlFor="usernameOrEmail" className="block text-xs font-medium text-[#171717] mb-1.5">
                Username or Email
              </label>
              <input
                id="usernameOrEmail"
                type="text"
                autoComplete="username"
                placeholder="demo@mediassist.ai"
                className={`w-full px-3 py-2 rounded-md bg-white border text-sm text-[#171717] placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E] transition-colors ${
                  errors.usernameOrEmail ? 'border-red-400' : 'border-[#EAEAEA]'
                }`}
                {...register('usernameOrEmail')}
              />
              {errors.usernameOrEmail && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.usernameOrEmail.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-[#171717] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className={`w-full px-3 py-2 pr-9 rounded-md bg-white border text-sm text-[#171717] placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 focus:border-[#0F766E] transition-colors ${
                    errors.password ? 'border-red-400' : 'border-[#EAEAEA]'
                  }`}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-[#737373] hover:text-[#171717]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-medium py-2 px-4 rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-[#EAEAEA] text-xs text-[#737373] space-y-1">
            <p className="font-medium text-[#171717]">Demo Credentials</p>
            <p>Username: <span className="font-mono text-[#171717]">demo_user</span></p>
            <p>Password: <span className="font-mono text-[#171717]">Password123!</span></p>
          </div>
        </div>

        <p className="text-center text-xs text-[#737373] mt-5">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-[#0F766E] hover:underline font-medium">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
