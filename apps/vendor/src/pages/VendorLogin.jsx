import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Store, Phone, ArrowRight, CheckCircle2, Loader2, Sparkles, AlertCircle } from 'lucide-react';

export default function VendorLogin() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [autoStatus, setAutoStatus] = useState('');
  const [error, setError] = useState('');
  const [unregisteredPhone, setUnregisteredPhone] = useState(null);

  const handlePhoneChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(raw);
    setError('');
    setUnregisteredPhone(null);
  };

  const performVerify = async (phoneToVerify, otpToVerify) => {
    setLoading(true);
    setAutoStatus('AUTO_LOGGING_IN');
    setError('');
    try {
      const res = await api.post('/auth/verify-otp', {
        phone: phoneToVerify,
        otp: otpToVerify,
        role: 'VENDOR'
      });
      if (res.success) {
        setAutoStatus('SUCCESS');
        localStorage.setItem('pjm_vendor_token', res.data.token);
        localStorage.setItem('pjm_vendor_user', JSON.stringify(res.data.user));
        setTimeout(() => {
          navigate('/vendor');
        }, 600);
      }
    } catch (err) {
      setAutoStatus('');
      if (err.data?.isRegistered === false || err.message?.toLowerCase().includes('not registered')) {
        setUnregisteredPhone(phoneToVerify);
        setOtpSent(false);
        setError('This mobile number is not registered. Please register your kitchen first.');
      } else if (err.message === 'Network Error' || err.code === 'ERR_NETWORK') {
        setError('Unable to reach server. Please check your internet connection or verify the backend is running.');
      } else {
        setError(err.message || 'Invalid verification OTP. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!phone || phone.length !== 10) {
      setError('Please enter a valid 10-digit registered kitchen mobile number.');
      return;
    }

    setLoading(true);
    setError('');
    setUnregisteredPhone(null);
    setAutoStatus('CHECKING_REGISTRATION');

    try {
      const res = await api.post('/auth/send-otp', {
        phone,
        purpose: 'LOGIN',
        role: 'VENDOR'
      });

      if (res.success) {
        setOtpSent(true);
        const generatedOtp = res.data?.devOtp;
        if (generatedOtp) {
          setDevOtp(generatedOtp);
          setOtp(generatedOtp);
          setAutoStatus('FETCHING_OTP');

          setTimeout(() => {
            performVerify(phone, generatedOtp);
          }, 600);
        } else {
          setAutoStatus('');
        }
      }
    } catch (err) {
      setAutoStatus('');
      if (err.data?.isRegistered === false || err.message?.toLowerCase().includes('not registered') || err.message?.toLowerCase().includes('register your kitchen')) {
        setUnregisteredPhone(phone);
        setError('This mobile number is not registered as a kitchen partner. If you are a new vendor, you must register your kitchen first.');
      } else if (err.message === 'Network Error' || err.code === 'ERR_NETWORK') {
        setError('Unable to reach backend server. Please verify your connection or ensure the backend is running.');
      } else {
        setError(err.message || 'Failed to send OTP. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleManualVerify = (e) => {
    e.preventDefault();
    performVerify(phone, otp);
  };

  const handleResetPhone = () => {
    setOtpSent(false);
    setOtp('');
    setDevOtp('');
    setAutoStatus('');
    setError('');
    setUnregisteredPhone(null);
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col justify-between p-4 max-w-md mx-auto">
      <div className="text-center pt-8">
        <img 
          src="/logo.jpg" 
          alt="Noodle Official Logo" 
          className="h-24 w-auto mx-auto object-contain rounded-2xl bg-white p-1.5 shadow-xl border-2 border-saffron/40 mb-3" 
        />
        <h1 className="text-2xl font-bold font-display text-maroon">Noodle</h1>
        <p className="text-xs font-semibold text-saffron-dark uppercase tracking-wider mt-0.5">Kitchen Partner Operations</p>
        <p className="text-xs text-gray-600 mt-1">Cook Great Food • Deliver Fast Across Your City</p>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-md border border-saffron/30 my-6">
        {error && !unregisteredPhone && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 text-xs rounded-lg border border-red-200">
            {error}
          </div>
        )}

        {autoStatus && (
          <div className="mb-4 p-3 bg-gradient-to-r from-amber-50 to-green-50 border border-green-200 rounded-xl text-xs space-y-1">
            <div className="flex items-center space-x-2 text-green-800 font-bold">
              {autoStatus === 'SUCCESS' ? (
                <CheckCircle2 size={16} className="text-green-600 shrink-0" />
              ) : (
                <Loader2 size={16} className="text-saffron-dark animate-spin shrink-0" />
              )}
              <span>
                {autoStatus === 'CHECKING_REGISTRATION' && 'Verifying kitchen registration status...'}
                {autoStatus === 'GENERATING_OTP' && 'Generating & Sending secure OTP...'}
                {autoStatus === 'FETCHING_OTP' && `Auto-Fetched OTP: ${devOtp} • Verifying...`}
                {autoStatus === 'AUTO_LOGGING_IN' && 'Logging you in automatically in real-time...'}
                {autoStatus === 'SUCCESS' && 'Verified! Redirecting to Kitchen Dashboard...'}
              </span>
            </div>
          </div>
        )}

        {unregisteredPhone ? (
          /* Unregistered New Vendor Callout */
          <div className="space-y-4 py-2 text-center animate-in fade-in zoom-in duration-200">
            <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto border-2 border-amber-300">
              <Store size={28} />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-base">New Kitchen Partner?</h3>
              <p className="text-xs text-gray-600 mt-1 max-w-xs mx-auto">
                Mobile number <span className="font-mono font-bold text-gray-900">+91 {unregisteredPhone}</span> is not registered on Noodle Kitchen Partner Portal.
              </p>
              <p className="text-[11px] text-amber-800 font-medium mt-1">
                New partners must register their kitchen, FSSAI license &amp; hygiene declaration before logging in.
              </p>
            </div>

            <div className="pt-2 space-y-2">
              <button
                type="button"
                onClick={() => navigate(`/vendor/register?phone=${unregisteredPhone}`)}
                className="w-full py-3 bg-maroon text-white font-bold text-xs rounded-xl shadow-md hover:bg-maroon-dark transition flex items-center justify-center space-x-2"
              >
                <span>Register Kitchen First</span>
                <ArrowRight size={15} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setUnregisteredPhone(null);
                  setError('');
                  setPhone('');
                }}
                className="w-full py-2 text-xs font-semibold text-gray-500 hover:text-gray-800 transition"
              >
                Try a Different Mobile Number
              </button>
            </div>
          </div>
        ) : !otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-bold text-gray-700">Registered Kitchen Mobile Number</label>
                <span className="text-[10px] text-gray-400 font-mono">{phone.length}/10 digits</span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-3 text-xs font-bold text-gray-500">+91</span>
                <input
                  type="tel"
                  required
                  autoFocus
                  value={phone}
                  onChange={handlePhoneChange}
                  placeholder="Enter 10-digit mobile number"
                  className="w-full pl-12 pr-4 py-2.5 text-base border border-gray-300 rounded-xl font-bold focus:outline-none focus:border-maroon focus:ring-1 focus:ring-maroon tracking-wider"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || phone.length !== 10}
              className="w-full py-3 bg-maroon text-white font-bold text-sm rounded-xl shadow flex items-center justify-center space-x-2 disabled:opacity-50 hover:bg-maroon-dark transition"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Checking Registration...</span>
                </>
              ) : (
                <>
                  <span>Send Kitchen OTP & Login</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>

            <div className="pt-2 text-center text-xs text-gray-600">
              New Restaurant Partner?{' '}
              <a href="/vendor/register" className="font-bold text-maroon hover:underline">
                Register Kitchen Here →
              </a>
            </div>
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
                className="w-full text-center tracking-widest text-2xl font-mono font-bold py-3 border-2 border-saffron/50 rounded-xl bg-cream/40 focus:outline-none focus:border-maroon"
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
              className="w-full py-3 bg-maroon text-white font-bold text-sm rounded-xl shadow flex items-center justify-center space-x-2 disabled:opacity-50 hover:bg-maroon-dark transition"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Logging in dynamically...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Kitchen Dashboard</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>

            <div className="pt-2 text-center text-xs text-gray-600">
              New Restaurant Partner?{' '}
              <a href="/vendor/register" className="font-bold text-maroon hover:underline">
                Register Kitchen Here →
              </a>
            </div>
          </form>
        )}
      </div>

      <div className="text-center pb-4 text-[11px] text-gray-500">
        <p>Verified Restaurant Partners &amp; Cloud Kitchens ERP</p>
      </div>
    </div>
  );
}
