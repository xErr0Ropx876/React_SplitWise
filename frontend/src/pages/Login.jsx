import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { GoogleLogin } from '@react-oauth/google';
import { Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export default function Login() {
  const { login, loginWithGoogle, resendVerification } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [resending, setResending] = useState(false);
  const hasGoogleAuth = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  const from = location.state?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data) => {
    setSubmitting(true);
    setUnverifiedEmail('');
    try {
      await login(data);
      toast.success('Welcome back!');
      navigate(from, { replace: true });
    } catch (err) {
      const code = err.response?.data?.errors?.[0]?.code;
      const errEmail = err.response?.data?.errors?.[0]?.email || data.email;
      if (err.response?.status === 403 && code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedEmail(errEmail);
      }
      toast.error(err.response?.data?.message || 'Invalid email or password');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendFromLogin = async () => {
    if (!unverifiedEmail) return;
    setResending(true);
    try {
      await resendVerification(unverifiedEmail);
      toast.success('Verification code sent! Redirecting...');
      navigate('/verify-email', { state: { email: unverifiedEmail } });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend verification code');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-cream dark:bg-[#161614] p-4">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        {/* Main Login Card */}
        <div className="md:col-span-7 nb-card p-8">
          <Link to="/" className="inline-flex items-center gap-2.5 mb-6">
            <div className="w-9 h-9 bg-coral border-2 border-ink shadow-nb-sm rounded-[4px] flex items-center justify-center font-mono font-bold text-ink">
              ₹
            </div>
            <span className="font-serif text-xl font-bold">SplitWise+</span>
          </Link>

          <h1 className="font-serif text-3xl font-bold">Welcome back.</h1>
          <p className="text-sm text-muted mt-1 mb-6">
            Sign in to check your balances and settle up.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block font-mono text-xs font-bold uppercase tracking-wider mb-1.5">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted absolute left-3.5 top-3" />
                <input
                  type="email"
                  placeholder="you@example.com"
                  {...register('email')}
                  className="nb-input pl-10"
                />
              </div>
              {errors.email && (
                <p className="font-mono text-xs text-rose-600 mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block font-mono text-xs font-bold uppercase tracking-wider">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="font-mono text-[11px] font-bold uppercase text-ink underline hover:text-coral"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  {...register('password')}
                  className="nb-input pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-2.5 text-muted hover:text-ink"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="font-mono text-xs text-rose-600 mt-1">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="nb-btn w-full bg-coral text-ink py-3 text-sm"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {unverifiedEmail && (
            <div className="mt-4 p-4 bg-butter border-2 border-ink rounded-[4px] text-xs text-ink space-y-2">
              <p className="font-bold">
                Email verification is required for <strong>{unverifiedEmail}</strong>.
              </p>
              <div className="flex flex-wrap items-center gap-3 font-mono uppercase">
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResendFromLogin}
                  className="font-bold underline hover:text-coral"
                >
                  {resending ? 'Sending code...' : 'Resend OTP'}
                </button>
                <Link
                  to="/verify-email"
                  state={{ email: unverifiedEmail }}
                  className="font-bold underline"
                >
                  Go to Verify Email →
                </Link>
              </div>
            </div>
          )}

          {hasGoogleAuth && (
            <div className="mt-5">
              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t-[1.5px] border-ink/30" />
                <span className="flex-shrink mx-3 font-mono text-[11px] font-bold uppercase text-muted">
                  or
                </span>
                <div className="flex-grow border-t-[1.5px] border-ink/30" />
              </div>
              <div className="mt-2 flex justify-center">
                <GoogleLogin
                  onSuccess={async (credentialResponse) => {
                    try {
                      await loginWithGoogle(credentialResponse.credential);
                      toast.success('Signed in with Google!');
                      navigate(from, { replace: true });
                    } catch (err) {
                      toast.error(err.response?.data?.message || 'Google sign-in failed');
                    }
                  }}
                  onError={() => toast.error('Google sign-in failed')}
                  width="100%"
                />
              </div>
            </div>
          )}

          <p className="text-sm text-center text-muted mt-6">
            New to SplitWise+?{' '}
            <Link to="/register" className="font-bold text-ink dark:text-[#F3F0E6] underline hover:text-coral">
              Create an account
            </Link>
          </p>
        </div>

        {/* Editorial Side Panel */}
        <div className="hidden md:flex md:col-span-5 bg-mint border-2 border-ink rounded-[4px] shadow-nb p-7 flex-col justify-between text-ink">
          <div>
            <span className="nb-badge bg-paper text-ink">LEDGER STATUS • LIVE</span>
            <h2 className="font-serif text-3xl font-bold mt-4 leading-snug">
              Your groups are waiting.
            </h2>
            <p className="text-sm mt-3 leading-relaxed">
              Every rupee tracked in integer paise. No rounding drift, no awkward reminders, no
              spreadsheets.
            </p>
          </div>
          <div className="bg-paper border-2 border-ink rounded-[4px] shadow-nb-sm p-4 space-y-2">
            <div className="flex justify-between font-mono text-xs">
              <span>HIDDEN FEES</span>
              <span className="font-bold">₹0.00</span>
            </div>
            <div className="flex justify-between font-mono text-xs">
              <span>ACCURACY</span>
              <span className="font-bold">100% PAISE</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
