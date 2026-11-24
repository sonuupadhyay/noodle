import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { Phone, ArrowRight, CheckCircle2, ShieldCheck, Loader2, Sparkles, RefreshCw } from 'lucide-react';

export default function CustomerLoginPage() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [autoStatus, setAutoStatus] = useState(''); // 'GENERATING_OTP', 'FETCHING_OTP', 'AUTO_LOGGING_IN', 'SUCCESS'
  const [error, setError] = useState('');

  // Handle manual phone number entry (digits only, max 10)
  const handlePhoneChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(raw);
    setError('');
  };

  // Core verify logic: verifies OTP, saves session, and redirects
  const performVerify = async (phoneToVerify, otpToVerify) => {
    setLoading(true);
    setAutoStatus('AUTO_LOGGING_IN');
    setError('');
    try {
      const res = await api.post('/auth/verify-otp', {
        phone: phoneToVerify,
        otp: otpToVerify,
        role: 'CUSTOMER'
      });
      if (res.success) {
        setAutoStatus('SUCCESS');
        localStorage.setItem('pjm_customer_token', res.data.token);
        localStorage.setItem('pjm_customer_user', JSON.stringify(res.data.user));
        window.dispatchEvent(new Event('pjm_auth_changed'));
        const redirectUrl = new URLSearchParams(window.location.search).get('redirect') || '/dashboard';
        setTimeout(() => {
          navigate(redirectUrl);
        }, 600);
      }
    } catch (err) {
      setAutoStatus('');
      setError(err.message || 'Invalid verification OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Send OTP -> Automatically fetch generated OTP -> Automatically log in dynamically
  const handleSendOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!phone || phone.length !== 10) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setLoading(true);
    setError('');
    setAutoStatus('GENERATING_OTP');
    try {
      const res = await api.post('/auth/send-otp', { phone, purpose: 'LOGIN' });
      if (res.success) {
        setOtpSent(true);
        const generatedOtp = res.data?.devOtp;
        if (generatedOtp) {
          setDevOtp(generatedOtp);
          setOtp(generatedOtp);
          setAutoStatus('FETCHING_OTP');

          // Smooth real-time auto-login
          setTimeout(() => {
            performVerify(phone, generatedOtp);
          }, 600);
        } else {
          setAutoStatus('');
        }
      }
    } catch (err) {
      setAutoStatus('');
      setError(err.message || 'Failed to send OTP. Please check mobile number.');
    } finally {
      setLoading(false);
    }
  };

  // Manual verify submission if user edits the code
  const handleManualVerify = (e) => {
    e.preventDefault();
    performVerify(phone, otp);
  };

  // Reset to enter another phone number
  const handleResetPhone = () => {
    setOtpSent(false);
    setOtp('');
    setDevOtp('');
    setAutoStatus('');
    setError('');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-card border border-slate-200/80 space-y-6">
        <div className="text-center space-y-2.5">
          <img 
            src="/logo.jpg" 
            alt="Pavitra Jain Meals Logo" 
            className="h-16 w-auto object-contain mx-auto rounded-2xl bg-white p-1 shadow-xs border border-slate-200" 
          />
          <h2 className="text-xl font-bold font-display text-slate-900 tracking-tight">Passenger Sign In</h2>
          <p className="text-xs text-slate-500 font-medium">Access saved journeys, order history & family dietary preferences</p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-700 text-xs rounded-2xl border border-red-200">
            {error}
          </div>
        )}

        {/* Real-time Dynamic Status Banner */}
        {autoStatus && (
          <div className="p-3.5 bg-gradient-to-r from-brand-50 to-emerald-50 border border-brand-200/60 rounded-2xl text-xs space-y-1">
            <div className="flex items-center space-x-2 text-slate-800 font-bold">
              {autoStatus === 'SUCCESS' ? (
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
              ) : (
                <Loader2 size={16} className="text-brand-600 animate-spin shrink-0" />
              )}
              <span>
                {autoStatus === 'GENERATING_OTP' && 'Generating & Sending secure OTP...'}
                {autoStatus === 'FETCHING_OTP' && `Auto-Fetched OTP: ${devOtp} • Verifying...`}
                {autoStatus === 'AUTO_LOGGING_IN' && 'Logging you in automatically in real-time...'}
                {autoStatus === 'SUCCESS' && 'Verified successfully! Redirecting to Dashboard...'}
              </span>
            </div>
          </div>
        )}

        {!otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-bold text-slate-700">Enter Mobile Number</label>
                <span className="text-[10px] text-slate-400 font-mono">{phone.length}/10 digits</span>
              </div>
              <div className="relative">
                <span className="absolute left-4 top-3 text-xs font-bold text-slate-500 font-mono">+91</span>
                <input
                  type="tel"
                  required
                  autoFocus
                  value={phone}
                  onChange={handlePhoneChange}
                  className="w-full pl-12 pr-4 py-3 text-sm font-mono font-bold bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-500/10 tracking-wider text-slate-900 transition"
                  placeholder="10-digit mobile number"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || phone.length !== 10}
              className="w-full py-3.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-full shadow-[0_4px_14px_-4px_rgba(34,94,223,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Generating & Sending OTP...</span>
                </>
              ) : (
                <>
                  <span>Send Login OTP & Auto-Verify</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleManualVerify} className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-bold text-slate-700">4-Digit Verification OTP</label>
                <button
                  type="button"
                  onClick={handleResetPhone}
                  className="text-[11px] text-brand-600 hover:underline font-semibold"
                >
                  Change Mobile (+91 {phone})
                </button>
              </div>

              <input
                type="text"
                maxLength={4}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="4-digit code"
                className="w-full text-center text-2xl font-mono font-bold tracking-widest py-3 border-2 border-brand-200 rounded-2xl bg-brand-50/40 focus:outline-none focus:border-brand-600 focus:bg-white text-slate-900 transition"
              />

              {devOtp && (
                <div className="mt-2.5 p-2 bg-emerald-50 border border-emerald-200 rounded-xl text-center flex items-center justify-center space-x-1.5">
                  <Sparkles size={13} className="text-emerald-700" />
                  <span className="text-[11px] text-emerald-800 font-semibold">
                    Realtime Auto-Fetched OTP: <span className="font-mono font-bold text-emerald-900 bg-emerald-100 px-2 py-0.5 rounded-full">{devOtp}</span>
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-full shadow-[0_4px_14px_-4px_rgba(34,94,223,0.5)] hover:-translate-y-0.5 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Logging in dynamically...</span>
                </>
              ) : (
                <span>Sign In to Account</span>
              )}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={loading}
                className="text-[11px] text-slate-500 hover:text-brand-600 font-semibold transition"
              >
                Didn't receive code? Resend OTP
              </button>
            </div>
          </form>
        )}

        <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
          Don't have an account?{' '}
          <Link to="/register" className="font-bold text-brand-600 hover:underline">
            Register Here
          </Link>
        </div>
      </div>
    </div>
  );
}
