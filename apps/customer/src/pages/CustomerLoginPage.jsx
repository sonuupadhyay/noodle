import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
        setTimeout(() => {
          navigate('/dashboard');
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
      <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-xl border border-saffron/30 space-y-6">
        <div className="text-center space-y-2">
          <img 
            src="/logo.jpg" 
            alt="Pavitra Jain Meals Logo" 
            className="h-20 w-auto object-contain mx-auto rounded-2xl bg-white p-1 shadow-md border border-saffron/30" 
          />
          <h2 className="text-xl font-bold font-display text-maroon">Passenger Sign In</h2>
          <p className="text-xs text-gray-500">Access saved journeys, order history & family dietary preferences</p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200">
            {error}
          </div>
        )}

        {/* Real-time Dynamic Status Banner */}
        {autoStatus && (
          <div className="p-3 bg-gradient-to-r from-amber-50 to-green-50 border border-green-200 rounded-xl text-xs space-y-1">
            <div className="flex items-center space-x-2 text-green-800 font-bold">
              {autoStatus === 'SUCCESS' ? (
                <CheckCircle2 size={16} className="text-green-600 shrink-0" />
              ) : (
                <Loader2 size={16} className="text-saffron-dark animate-spin shrink-0" />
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
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-bold text-gray-700">Enter Mobile Number</label>
                <span className="text-[10px] text-gray-400 font-mono">{phone.length}/10 digits</span>
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-xs font-bold text-gray-500">+91</span>
                <input
                  type="tel"
                  required
                  autoFocus
                  value={phone}
                  onChange={handlePhoneChange}
                  className="w-full pl-12 pr-4 py-2.5 text-base font-bold border rounded-xl focus:outline-none focus:border-maroon focus:ring-1 focus:ring-maroon tracking-wider"
                  placeholder="Enter 10-digit mobile number"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || phone.length !== 10}
              className="w-full py-3 bg-maroon text-white font-bold text-xs rounded-xl shadow hover:bg-maroon-dark transition disabled:opacity-50 flex items-center justify-center space-x-2"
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
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-bold text-gray-700">4-Digit Verification OTP</label>
                <button
                  type="button"
                  onClick={handleResetPhone}
                  className="text-[11px] text-maroon hover:underline font-semibold"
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
                className="w-full text-center text-2xl font-mono font-bold tracking-widest py-3 border-2 border-saffron/50 rounded-xl bg-cream/40 focus:outline-none focus:border-maroon"
              />

              {devOtp && (
                <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-lg text-center flex items-center justify-center space-x-1.5">
                  <Sparkles size={13} className="text-green-700" />
                  <span className="text-[11px] text-green-800 font-semibold">
                    Realtime Auto-Fetched OTP: <span className="font-mono font-bold text-green-900 bg-green-100 px-1.5 py-0.5 rounded">{devOtp}</span>
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-maroon text-white font-bold text-xs rounded-xl shadow hover:bg-maroon-dark transition disabled:opacity-50 flex items-center justify-center space-x-2"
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
                className="text-[11px] text-gray-500 hover:text-maroon font-semibold"
              >
                Didn't receive code? Resend OTP
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

