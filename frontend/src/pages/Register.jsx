import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { GoogleLogin } from '@react-oauth/google';
import { User, Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const registerSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Please enter a valid email'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, 'Include uppercase, lowercase, and a number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function Register() {
  const { register: registerUser, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const hasGoogleAuth = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({ resolver: zodResolver(registerSchema) });

  const passwordVal = watch('password') || '';
  const strengthScore =
    (passwordVal.length >= 8 ? 1 : 0) +
    (/[A-Z]/.test(passwordVal) ? 1 : 0) +
    (/[a-z]/.test(passwordVal) ? 1 : 0) +
    (/\d/.test(passwordVal) ? 1 : 0);

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const normalizedEmail = data.email.trim().toLowerCase();
      const result = await registerUser({ ...data, email: normalizedEmail });
      toast.success('Verification code sent! Please check your email.');
      navigate('/verify-email', {
        replace: true,
        state: {
          email: normalizedEmail,
          expiresInMinutes: result?.expiresInMinutes || 10,
        },
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-cream dark:bg-[#161614] p-4">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        <div className="md:col-span-7 nb-card p-8">
          <Link to="/" className="inline-flex items-center gap-2.5 mb-6">
            <div className="w-9 h-9 bg-coral border-2 border-ink shadow-nb-sm rounded-[4px] flex items-center justify-center font-mono font-bold text-ink">
              ₹
            </div>
            <span className="font-serif text-xl font-bold">SplitWise+</span>
          </Link>

          <h1 className="font-serif text-3xl font-bold">Join SplitWise+</h1>
          <p className="text-sm text-muted mt-1 mb-6">
            Start splitting bills without the spreadsheet headache.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block font-mono text-xs font-bold uppercase tracking-wider mb-1">
                Full name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-muted absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Rahul Sharma"
                  {...register('name')}
                  className="nb-input pl-10"
                />
              </div>
              {errors.name && (
                <p className="font-mono text-xs text-rose-600 mt-1">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label className="block font-mono text-xs font-bold uppercase tracking-wider mb-1">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted absolute left-3.5 top-3" />
                <input
                  type="email"
                  placeholder="rahul@example.com"
                  {...register('email')}
                  className="nb-input pl-10"
                />
              </div>
              {errors.email && (
                <p className="font-mono text-xs text-rose-600 mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block font-mono text-xs font-bold uppercase tracking-wider mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted absolute left-3.5 top-3" />
                <input
                  type="password"
                  placeholder="Min 8 chars, upper, lower & number"
                  {...register('password')}
                  className="nb-input pl-10"
                />
              </div>
              <div className="grid grid-cols-4 gap-1.5 mt-2">
                {[1, 2, 3, 4].map((bar) => (
                  <div
                    key={bar}
                    className={`h-1.5 border border-ink rounded-[2px] ${
                      strengthScore >= bar
                        ? strengthScore === 4
                          ? 'bg-mint'
                          : 'bg-butter'
                        : 'bg-cream'
                    }`}
                  />
                ))}
              </div>
              {errors.password && (
                <p className="font-mono text-xs text-rose-600 mt-1">{errors.password.message}</p>
              )}
            </div>

            <div>
              <label className="block font-mono text-xs font-bold uppercase tracking-wider mb-1">
                Confirm password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted absolute left-3.5 top-3" />
                <input
                  type="password"
                  placeholder="Re-enter password"
                  {...register('confirmPassword')}
                  className="nb-input pl-10"
                />
              </div>
              {errors.confirmPassword && (
                <p className="font-mono text-xs text-rose-600 mt-1">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="nb-btn w-full bg-coral text-ink py-3 text-sm"
            >
              {submitting ? 'Creating account...' : 'Create Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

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
                      toast.success('Account ready! Welcome to SplitWise+');
                      navigate('/dashboard', { replace: true });
                    } catch (err) {
                      toast.error(err.response?.data?.message || 'Google sign-up failed');
                    }
                  }}
                  onError={() => toast.error('Google sign-up failed')}
                  text="signup_with"
                  width="100%"
                />
              </div>
            </div>
          )}

          <p className="text-sm text-center text-muted mt-6">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-ink dark:text-[#F3F0E6] underline hover:text-coral">
              Sign in
            </Link>
          </p>
        </div>

        {/* Right Editorial Panel */}
        <div className="hidden md:flex md:col-span-5 bg-butter border-2 border-ink rounded-[4px] shadow-nb p-7 flex-col justify-between text-ink">
          <div>
            <span className="nb-badge bg-lavender text-ink">6-DIGIT OTP SECURED</span>
            <h2 className="font-serif text-3xl font-bold mt-4 leading-snug">
              Split smarter from day one.
            </h2>
          </div>
          <div className="space-y-3">
            <div className="bg-paper border-2 border-ink rounded-[4px] shadow-nb-sm p-3.5">
              <p className="font-mono text-[11px] uppercase text-muted">FLATMATES • RENT</p>
              <p className="font-serif text-lg font-bold">₹18,000.00</p>
              <span className="nb-badge bg-mint text-ink mt-1">3 EQUAL SHARES</span>
            </div>
            <div className="bg-lavender border-2 border-ink rounded-[4px] shadow-nb-sm p-3.5">
              <p className="font-mono text-[11px] uppercase">DINNER • MAINLAND CHINA</p>
              <p className="font-serif text-lg font-bold">₹1,200.00</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
