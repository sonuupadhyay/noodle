import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Sparkles,
  AlertCircle,
  UserPlus,
  ShieldCheck
} from 'lucide-react';

export default function CustomerLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');
  const [error, setError] = useState('');
  const [needsRegistration, setNeedsRegistration] = useState(false);

  const redirectTarget = searchParams.get('redirect') || '/dashboard';

  useEffect(() => {
    const prefill = searchParams.get('phone');
    if (prefill) {
      setPhone(prefill.replace(/\D/g, '').slice(0, 10));
    }
    const existingToken = localStorage.getItem('pjm_customer_token');
    if (existingToken) {
      navigate('/dashboard', { replace: true });
    }
  }, [searchParams, navigate]);

  const handlePhoneChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(raw);
    setError('');
    setNeedsRegistration(false);
  };

  const handleSendOtp = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!/^\d{10}$/.test(phone)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    setError('');
    setStatusNotice('');
    setNeedsRegistration(false);

    try {
      const res = await api.post('/auth/customer/login/send-otp', { phone });
      if (res.success) {
        setOtpSent(true);
        setStatusNotice('OTP sent to your registered mobile number.');
        const generatedOtp = res.data?.devOtp;
        if (generatedOtp) {
          setDevOtp(generatedOtp);
        }
      }
    } catch (err) {
      const msg = err?.message || 'Unable to verify account right now.';
      setError(msg);
      if (
        err?.data?.requiresRegistration ||
        err?.data?.isRegistered === false ||
        msg.toLowerCase().includes("don't have an account") ||
        msg.toLowerCase().includes('register first')
      ) {
        setNeedsRegistration(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLoginOtp = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!/^\d{4}$/.test(otp.trim())) {
      setError('Please enter the 4-digit OTP.');
      return;
    }

    setLoading(true);
    setError('');
    setStatusNotice('');

    try {
      const res = await api.post('/auth/customer/login/verify-otp', {
        phone,
        otp: otp.trim()
      });

      if (res.success && res.data?.token) {
        localStorage.setItem('pjm_customer_token', res.data.token);
        if (res.data.refreshToken) {
          localStorage.setItem('pjm_customer_refresh_token', res.data.refreshToken);
        }
        localStorage.setItem('pjm_customer_user', JSON.stringify(res.data.user));
        window.dispatchEvent(new Event('pjm_auth_changed'));
        setStatusNotice('Verified! Redirecting to your Customer Dashboard...');
        setTimeout(() => {
          navigate(redirectTarget, { replace: true });
        }, 450);
      }
    } catch (err) {
      const msg = err?.message || 'Invalid or expired OTP. Please try again.';
      setError(msg);
      if (err?.data?.requiresRegistration || err?.data?.isRegistered === false) {
        setNeedsRegistration(true);
        setOtpSent(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPhone = () => {
    setOtpSent(false);
    setOtp('');
    setDevOtp('');
    setStatusNotice('');
    setError('');
    setNeedsRegistration(false);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 bg-[#FFFAFA]">
      <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-card border border-[#F1D9DC] space-y-6">
        <div className="text-center space-y-2.5">
          <img
            src="/logo.jpg"
            alt="Noodle Logo"
            className="h-16 w-auto object-contain mx-auto rounded-2xl bg-white p-1 shadow-xs border border-[#F1D9DC]"
          />
          <h2 className="text-xl font-bold font-display text-[#24151A] tracking-tight">Customer Sign In</h2>
          <p className="text-xs text-[#66565A] font-medium">
            Access saved delivery addresses, order history &amp; favourite restaurants
          </p>
        </div>

        {statusNotice && !error && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl flex items-center gap-2 font-semibold">
            <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
            <span>{statusNotice}</span>
          </div>
        )}

        {error && (
          <div className="p-3.5 bg-red-50 text-red-800 text-xs rounded-2xl border border-red-200 space-y-2">
            <div className="flex items-start gap-2 font-semibold">
              <AlertCircle size={16} className="shrink-0 text-red-600 mt-0.5" />
              <span>{error}</span>
            </div>
            {needsRegistration && (
              <Link
                to={`/register?phone=${encodeURIComponent(phone)}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-xs transition"
              >
                <UserPlus size={13} />
                <span>Register Now</span>
                <ArrowRight size={13} />
              </Link>
            )}
          </div>
        )}

        {!otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-bold text-[#24151A]">Enter Registered Mobile Number</label>
                <span className="text-[10px] text-[#94858A] font-mono">{phone.length}/10 digits</span>
              </div>
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-xs font-bold text-[#66565A] font-mono">+91</span>
                <input
                  type="tel"
                  required
                  autoFocus
                  value={phone}
                  onChange={handlePhoneChange}
                  className="w-full pl-12 pr-4 py-3 text-sm font-mono font-bold bg-[#FFFAFA] border border-[#EBD0D4] rounded-2xl focus:outline-none focus:border-[#C94C5A] focus:bg-white tracking-wider text-[#24151A] transition"
                  placeholder="10-digit mobile number"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || phone.length !== 10}
              className="w-full py-3.5 bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-xs rounded-xl shadow-[0_6px_18px_-4px_rgba(143,38,56,0.28)] hover:-translate-y-0.5 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Checking Account &amp; Sending OTP...</span>
                </>
              ) : (
                <>
                  <span>Send Login OTP</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyLoginOtp} className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-bold text-[#24151A]">4-Digit Login OTP</label>
                <button
                  type="button"
                  onClick={handleResetPhone}
                  className="text-[11px] text-[#8F2638] hover:underline font-semibold"
                >
                  Change Mobile (+91 {phone})
                </button>
              </div>

              <input
                type="text"
                maxLength={4}
                required
                autoFocus
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setError('');
                }}
                placeholder="Enter 4-digit OTP"
                className="w-full text-center text-2xl font-mono font-bold tracking-widest py-3 border-2 border-[#EBD0D4] rounded-2xl bg-[#FFF3F3]/40 focus:outline-none focus:border-[#C94C5A] focus:bg-white text-[#24151A] transition"
              />

              {devOtp && (
                <div className="mt-2.5 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-2">
                  <span className="text-[11px] text-emerald-800 font-semibold flex items-center gap-1.5">
                    <Sparkles size={13} className="text-emerald-700 shrink-0" />
                    <span>
                      Dev OTP: <strong className="font-mono bg-emerald-100 px-1.5 py-0.5 rounded">{devOtp}</strong>
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOtp(devOtp)}
                    className="text-[10px] font-bold text-emerald-800 bg-white border border-emerald-300 px-2 py-1 rounded-lg hover:bg-emerald-100 transition"
                  >
                    Fill OTP
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || otp.length !== 4}
              className="w-full py-3.5 bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-xs rounded-xl shadow-[0_6px_18px_-4px_rgba(143,38,56,0.28)] hover:-translate-y-0.5 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Verifying OTP...</span>
                </>
              ) : (
                <>
                  <span>Verify OTP &amp; Sign In</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={loading}
                className="text-[11px] text-[#66565A] hover:text-[#8F2638] font-semibold transition"
              >
                Didn&apos;t receive code? Resend OTP
              </button>
            </div>
          </form>
        )}

        <div className="pt-4 border-t border-[#F1D9DC] text-center text-xs text-[#66565A] space-y-2">
          <div>
            Don&apos;t have an account?{' '}
            <Link
              to={phone ? `/register?phone=${encodeURIComponent(phone)}` : '/register'}
              className="font-bold text-[#8F2638] hover:underline"
            >
              Register Here
            </Link>
          </div>
          <div className="flex items-center justify-center gap-1.5 text-[10px] text-[#94858A]">
            <ShieldCheck size={12} className="text-emerald-600" />
            <span>Verified Customer Login • Encrypted JWT Session</span>
          </div>
        </div>
      </div>
    </div>
  );
}
