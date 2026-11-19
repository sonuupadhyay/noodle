import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import {
  ShieldCheck,
  Lock,
  Mail,
  AlertCircle,
  ArrowRight,
  Phone,
  CheckCircle2,
  Loader2,
  Sparkles,
  RefreshCw,
  KeyRound
} from 'lucide-react';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [loginMode, setLoginMode] = useState('OTP'); // 'OTP' or 'PASSWORD'

  // OTP Login state
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [autoStatus, setAutoStatus] = useState(''); // 'GENERATING_OTP' | 'FETCHING_OTP' | 'AUTO_LOGGING_IN' | 'SUCCESS'

  // Password Login state
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');

  // Shared UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Handle manual phone number entry (digits only, max 10)
  const handlePhoneChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(raw);
    setError('');

    // Trigger auto-login when 10 digits are reached
    if (raw.length === 10 && !loading && !otpSent) {
      triggerSendAndAutoLogin(raw);
    }
  };

  // Perform backend OTP verification and redirect
  const performVerify = async (phoneToVerify, otpToVerify) => {
    setLoading(true);
    setAutoStatus('AUTO_LOGGING_IN');
    setError('');

    try {
      const res = await api.post('/auth/verify-otp', {
        phone: phoneToVerify,
        otp: otpToVerify,
        role: 'SUPER_ADMIN'
      });

      if (res.success) {
        setAutoStatus('SUCCESS');
        localStorage.setItem('pjm_admin_token', res.data.token);
        localStorage.setItem('pjm_admin_user', JSON.stringify(res.data.admin || res.data.user));
        setTimeout(() => {
          navigate('/admin');
        }, 600);
      }
    } catch (err) {
      setAutoStatus('');
      setError(err.message || 'OTP verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Send OTP -> Automatically fetch generated OTP -> Automatically log in dynamically
  const triggerSendAndAutoLogin = async (phoneNum) => {
    const targetPhone = phoneNum || phone;
    if (!targetPhone || targetPhone.length !== 10) {
      setError('Please enter a valid 10-digit registered admin mobile number.');
      return;
    }

    setLoading(true);
    setError('');
    setAutoStatus('GENERATING_OTP');

    try {
      const res = await api.post('/auth/send-otp', {
        phone: targetPhone,
        purpose: 'LOGIN',
        role: 'SUPER_ADMIN'
      });

      if (res.success) {
        setOtpSent(true);
        const generatedOtp = res.data?.devOtp;
        if (generatedOtp) {
          setDevOtp(generatedOtp);
          setOtp(generatedOtp);
          setAutoStatus('FETCHING_OTP');

          // Smooth real-time auto verification & auto-login
          setTimeout(() => {
            performVerify(targetPhone, generatedOtp);
          }, 500);
        } else {
          setAutoStatus('');
        }
      }
    } catch (err) {
      setAutoStatus('');
      setError(err.message || 'This mobile number is not authorized as an administrator.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualVerify = (e) => {
    e.preventDefault();
    if (!otp || otp.length !== 4) {
      setError('Please enter the 4-digit security OTP.');
      return;
    }
    performVerify(phone, otp);
  };

  const handleResetPhone = () => {
    setOtpSent(false);
    setOtp('');
    setDevOtp('');
    setAutoStatus('');
    setError('');
  };

  // Password Login Handler
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/auth/admin-login', {
        emailOrPhone,
        password
      });

      if (res.success) {
        localStorage.setItem('pjm_admin_token', res.data.token);
        localStorage.setItem('pjm_admin_user', JSON.stringify(res.data.admin));
        navigate('/admin');
      } else {
        setError(res.message || 'Login failed');
      }
    } catch (err) {
      setError(err.message || 'Invalid admin credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cream via-white to-cream flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl border border-saffron/20 overflow-hidden">
        {/* Header Ribbon */}
        <div className="bg-maroon p-6 text-center text-white relative shadow-inner">
          <img
            src="/logo.jpg"
            alt="Pavitra Jain Meals Official Logo"
            className="h-20 w-auto mx-auto object-contain rounded-2xl bg-white p-1.5 shadow-xl border-2 border-saffron/40 mb-3"
          />
          <h1 className="text-xl font-bold font-display tracking-wide">PAVITRA JAIN MEALS</h1>
          <p className="text-xs text-saffron tracking-wider uppercase mt-1 font-semibold">Super Admin Enterprise ERP</p>
          <p className="text-[11px] text-white/70 mt-1">Multi-Portal Railway Food & Logistics Management</p>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-gray-100 bg-gray-50/70 p-1.5">
          <button
            type="button"
            onClick={() => { setLoginMode('OTP'); setError(''); }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center space-x-1.5 transition ${
              loginMode === 'OTP'
                ? 'bg-white text-maroon shadow-sm border border-gray-200'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <Phone size={14} />
            <span>Mobile OTP Login</span>
          </button>
          <button
            type="button"
            onClick={() => { setLoginMode('PASSWORD'); setError(''); }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg flex items-center justify-center space-x-1.5 transition ${
              loginMode === 'PASSWORD'
                ? 'bg-white text-maroon shadow-sm border border-gray-200'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <KeyRound size={14} />
            <span>Security Password</span>
          </button>
        </div>

        {/* Form Body */}
        <div className="p-8">
          {error && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start space-x-2.5 animate-fadeIn">
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-600" />
              <div className="flex-1 leading-relaxed">{error}</div>
            </div>
          )}

          {loginMode === 'OTP' ? (
            <div>
              {!otpSent ? (
                /* Step 1: Phone input */
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    triggerSendAndAutoLogin();
                  }}
                  className="space-y-4"
                >
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-xs font-semibold text-gray-700">
                        Admin Registered Mobile Number
                      </label>
                      <span className="text-[11px] text-gray-400 font-mono">
                        {phone.length}/10 digits
                      </span>
                    </div>

                    <div className="relative flex items-center">
                      <div className="absolute left-3 flex items-center pointer-events-none text-gray-600 font-semibold text-sm border-r border-gray-200 pr-2.5">
                        <Phone size={15} className="mr-1.5 text-maroon" />
                        <span>+91</span>
                      </div>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        autoFocus
                        value={phone}
                        onChange={handlePhoneChange}
                        disabled={loading}
                        placeholder="8319955741"
                        className="w-full pl-24 pr-4 py-3 text-base font-semibold tracking-wider text-gray-900 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-maroon focus:ring-2 focus:ring-maroon/20 transition disabled:bg-gray-100 placeholder:text-gray-400 placeholder:font-normal placeholder:tracking-normal placeholder:text-sm"
                      />
                    </div>
                    <div className="flex items-center justify-between mt-2 text-[11px]">
                      <span className="text-gray-500">Auto generates & logs in upon 10 digits.</span>
                      <button
                        type="button"
                        onClick={() => { setPhone('8319955741'); triggerSendAndAutoLogin('8319955741'); }}
                        className="text-maroon font-bold hover:underline inline-flex items-center space-x-1"
                      >
                        <Sparkles size={11} className="text-amber-600 mr-0.5" />
                        <span>Fill: 831 995 5741</span>
                      </button>
                    </div>
                  </div>

                  {autoStatus === 'GENERATING_OTP' && (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center space-x-2 text-xs text-amber-800">
                      <Loader2 size={16} className="animate-spin text-amber-600 shrink-0" />
                      <span className="font-medium">Generating secure Admin OTP...</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || phone.length !== 10}
                    className="w-full mt-2 py-3 px-4 bg-maroon hover:bg-maroon-dark text-white rounded-xl font-bold text-sm shadow-md transition flex items-center justify-center space-x-2 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Verifying Authorization...</span>
                      </>
                    ) : (
                      <>
                        <span>Send Admin OTP & Auto-Verify</span>
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>
                </form>
              ) : (
                /* Step 2: OTP screen with auto-fetch badge & auto-login */
                <form onSubmit={handleManualVerify} className="space-y-4">
                  <div className="flex items-center justify-between bg-amber-50/80 border border-saffron/30 rounded-xl px-3.5 py-2.5">
                    <div className="flex items-center space-x-2">
                      <ShieldCheck size={16} className="text-maroon shrink-0" />
                      <div className="text-xs">
                        <span className="text-gray-500">Admin Phone: </span>
                        <span className="font-bold text-gray-900">+91 {phone}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetPhone}
                      className="text-[11px] font-semibold text-maroon hover:underline flex items-center space-x-1"
                    >
                      <RefreshCw size={11} className="mr-0.5" />
                      <span>Change</span>
                    </button>
                  </div>

                  {/* Auto-Fetched OTP Dynamic Banner */}
                  {devOtp && (
                    <div className="p-3 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-300 rounded-xl flex items-center justify-between text-xs text-emerald-900 shadow-sm animate-pulse">
                      <div className="flex items-center space-x-2">
                        <Sparkles size={16} className="text-emerald-600 shrink-0" />
                        <div>
                          <p className="font-bold">Real-Time OTP Auto-Fetched</p>
                          <p className="text-[11px] text-emerald-700">Code automatically applied for instant login</p>
                        </div>
                      </div>
                      <span className="font-mono text-base font-extrabold bg-white px-2.5 py-1 rounded-lg border border-emerald-300 text-emerald-800 shadow-inner">
                        {devOtp}
                      </span>
                    </div>
                  )}

                  {/* Dynamic Status Progress */}
                  {autoStatus === 'FETCHING_OTP' && (
                    <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-xl flex items-center space-x-2 text-xs text-blue-800">
                      <Loader2 size={15} className="animate-spin text-blue-600 shrink-0" />
                      <span className="font-medium">OTP Received. Validating admin credentials...</span>
                    </div>
                  )}

                  {autoStatus === 'AUTO_LOGGING_IN' && (
                    <div className="p-2.5 bg-purple-50 border border-purple-200 rounded-xl flex items-center space-x-2 text-xs text-purple-800">
                      <Loader2 size={15} className="animate-spin text-purple-600 shrink-0" />
                      <span className="font-medium">Authenticating Super Admin session...</span>
                    </div>
                  )}

                  {autoStatus === 'SUCCESS' && (
                    <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center space-x-2 text-xs text-emerald-800">
                      <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                      <span className="font-bold">Access Granted! Redirecting to Enterprise Dashboard...</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5 text-center">
                      Security OTP Code
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      disabled={loading || autoStatus === 'SUCCESS'}
                      className="w-full py-3 text-center text-2xl font-mono font-bold tracking-widest text-maroon border-2 border-saffron/40 rounded-xl focus:outline-none focus:border-maroon focus:ring-2 focus:ring-maroon/20 transition bg-cream/30"
                      placeholder="••••"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading || otp.length !== 4 || autoStatus === 'SUCCESS'}
                    className="w-full mt-2 py-3 px-4 bg-maroon hover:bg-maroon-dark text-white rounded-xl font-bold text-sm shadow transition flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Verifying Security Token...</span>
                      </>
                    ) : (
                      <>
                        <span>Confirm & Enter ERP</span>
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => triggerSendAndAutoLogin()}
                      disabled={loading}
                      className="text-xs font-semibold text-gray-500 hover:text-maroon hover:underline"
                    >
                      Resend Security OTP
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            /* Password Login Mode */
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Admin Official Email or Mobile
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-3 text-gray-400" />
                  <input
                    type="text"
                    required
                    value={emailOrPhone}
                    onChange={(e) => setEmailOrPhone(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-maroon focus:ring-1 focus:ring-maroon"
                    placeholder="8319955741 or admin@pavitrajainmeals.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Security Password
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-3 text-gray-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-maroon focus:ring-1 focus:ring-maroon"
                    placeholder="••••••••••••"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 px-4 bg-maroon hover:bg-maroon-dark text-white rounded-xl font-bold text-sm shadow transition flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <span>{loading ? 'Authenticating...' : 'Sign In with Password'}</span>
                <ArrowRight size={16} />
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-gray-100 text-center">
            <p className="text-[11px] text-gray-400">
              Role-Based Access Control • TLS Secured Super Admin Portal
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
