import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { MailCheck, RefreshCw, ArrowRight, ArrowLeft } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const OTP_LENGTH = 6;

export default function VerifyEmail() {
  const { verifyEmail, resendVerification } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const initialEmail = location.state?.email || '';
  const initialExpiryMinutes = location.state?.expiresInMinutes || 10;

  const [email, setEmail] = useState(initialEmail);
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [cooldown, setCooldown] = useState(60);
  const [expirySeconds, setExpirySeconds] = useState(initialExpiryMinutes * 60);

  const inputRefs = useRef([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (expirySeconds <= 0) return undefined;
    const timer = setInterval(() => setExpirySeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [expirySeconds]);

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleDigitChange = (index, value) => {
    const cleaned = value.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, OTP_LENGTH).split('');
      const next = Array(OTP_LENGTH).fill('');
      pasted.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setDigits(next);
      setErrorMsg('');
      const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    setErrorMsg('');
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pastedText) return;
    const next = Array(OTP_LENGTH).fill('');
    pastedText.split('').forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);
    setErrorMsg('');
    const focusIdx = Math.min(pastedText.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const otpValue = digits.join('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setErrorMsg('Please enter your registered email address.');
      return;
    }
    if (otpValue.length !== OTP_LENGTH) {
      setErrorMsg('Please enter the complete 6-digit verification code.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      await verifyEmail({ email: normalizedEmail, otp: otpValue });
      toast.success('Email verified! Welcome to SplitWise+');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Verification failed. Please check the code.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setErrorMsg('Please enter your email address first.');
      return;
    }
    setResending(true);
    setErrorMsg('');
    try {
      const data = await resendVerification(normalizedEmail);
      toast.success('A new 6-digit verification code has been sent!');
      setCooldown(data?.cooldownSeconds || 60);
      setExpirySeconds((data?.expiresInMinutes || 10) * 60);
      setDigits(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not resend verification code.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-cream dark:bg-[#1C1B19] p-4">
      <div className="w-full max-w-lg bg-lavender dark:bg-[#34312C] border-2 border-ink dark:border-[#CDBBFF] rounded-[4px] shadow-nb-lg dark:shadow-[5px_5px_0px_#0D0C0B] p-6 sm:p-8">
        <div className="bg-paper dark:bg-[#2C2A26] border-2 border-ink dark:border-[#777166] rounded-[4px] p-6 sm:p-7 text-ink dark:text-[#E5DED1]">
          <div className="flex items-center justify-between mb-5">
            <span className="nb-badge bg-butter text-ink">STEP 02 • EMAIL VERIFICATION</span>
            <span className="font-mono text-xs font-bold">SplitWise+</span>
          </div>

          <div className="flex items-center gap-2.5 mb-2">
            <MailCheck className="w-5 h-5 text-ink dark:text-[#F3F0E6]" />
            <h1 className="font-serif text-2xl sm:text-3xl font-bold">Verify Your Email</h1>
          </div>
          <p className="text-sm text-muted mb-6">
            {initialEmail ? (
              <>
                One last step. We sent a 6-digit verification code to{' '}
                <strong className="text-ink dark:text-[#F3F0E6]">{initialEmail}</strong>.
              </>
            ) : (
              'Enter your email address and the 6-digit verification code sent to your inbox.'
            )}
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            {!initialEmail && (
              <div>
                <label className="block font-mono text-xs font-bold uppercase mb-1">
                  Email address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="nb-input"
                />
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="font-mono text-xs font-bold uppercase">Verification Code</label>
                <span
                  className={`nb-badge ${
                    expirySeconds > 0 ? 'bg-butter text-ink' : 'bg-coral text-ink'
                  }`}
                >
                  {expirySeconds > 0 ? `EXPIRES IN ${formatTimer(expirySeconds)}` : 'EXPIRED'}
                </span>
              </div>

              <div className="grid grid-cols-6 gap-2" onPaste={handlePaste}>
                {digits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                    maxLength={OTP_LENGTH}
                    value={digit}
                    aria-label={`OTP digit ${idx + 1}`}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    className="h-12 text-center font-mono text-xl font-bold rounded-[4px] border-2 border-ink dark:border-[#E5E0D5] bg-cream dark:bg-[#1B1A17] text-ink dark:text-[#F3F0E6] focus:bg-butter focus:text-ink focus:outline-none"
                  />
                ))}
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-coral border-2 border-ink rounded-[4px] font-mono text-xs font-bold text-ink">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || otpValue.length !== OTP_LENGTH}
              className="nb-btn w-full bg-coral text-ink py-3 text-sm"
            >
              {submitting ? 'Verifying...' : 'Verify Email'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t-2 border-ink flex items-center justify-between font-mono text-xs">
            <button
              type="button"
              disabled={resending || cooldown > 0}
              onClick={handleResend}
              className="inline-flex items-center gap-1.5 font-bold uppercase underline disabled:text-muted disabled:no-underline"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
              {cooldown > 0 ? `Resend in ${cooldown}s` : resending ? 'Sending...' : 'Resend OTP'}
            </button>

            <Link to="/login" className="inline-flex items-center gap-1 font-bold uppercase hover:underline">
              <ArrowLeft className="w-3.5 h-3.5" /> Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
