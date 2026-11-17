import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import {
  Bike,
  Phone,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  Sparkles,
  AlertCircle,
  RefreshCw,
  UserPlus
} from 'lucide-react';

export default function DeliveryLogin() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [autoStatus, setAutoStatus] = useState(''); // 'GENERATING_OTP' | 'FETCHING_OTP' | 'AUTO_LOGGING_IN' | 'SUCCESS'
  const [error, setError] = useState('');
  const [unregisteredPhone, setUnregisteredPhone] = useState(null);

  // Handle manual phone number entry (digits only, max 10)
  const handlePhoneChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(raw);
    setError('');
    setUnregisteredPhone(null);

    // Auto-trigger when 10 digits are typed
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
        role: 'DELIVERY_PARTNER'
      });

      if (res.success) {
        setAutoStatus('SUCCESS');
        localStorage.setItem('pjm_delivery_token', res.data.token);
        localStorage.setItem('pjm_delivery_user', JSON.stringify(res.data.user));
        setTimeout(() => {
          navigate('/delivery');
        }, 600);
      }
    } catch (err) {
      setAutoStatus('');
      if (err.data?.isRegistered === false || err.message?.toLowerCase().includes('not registered')) {
        setUnregisteredPhone(phoneToVerify);
        setOtpSent(false);
        setError('This mobile number is not registered. Please register as a delivery partner first.');
      } else {
        setError(err.message || 'OTP verification failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Send OTP -> Automatically fetch generated OTP -> Automatically log in dynamically
  const triggerSendAndAutoLogin = async (phoneNum) => {
    const targetPhone = phoneNum || phone;
    if (!targetPhone || targetPhone.length !== 10) {
      setError('Please enter a valid 10-digit registered delivery mobile number.');
      return;
    }

    setLoading(true);
    setError('');
    setUnregisteredPhone(null);
    setAutoStatus('GENERATING_OTP');

    try {
      const res = await api.post('/auth/send-otp', {
        phone: targetPhone,
        purpose: 'LOGIN',
        role: 'DELIVERY_PARTNER'
      });

      if (res.success) {
        setOtpSent(true);
        const generatedOtp = res.data?.devOtp;
        if (generatedOtp) {
          setDevOtp(generatedOtp);
          setOtp(generatedOtp);
          setAutoStatus('FETCHING_OTP');

          // Smooth real-time auto verification
          setTimeout(() => {
            performVerify(targetPhone, generatedOtp);
          }, 500);
        } else {
          setAutoStatus('');
        }
      }
    } catch (err) {
      setAutoStatus('');
      if (err.data?.isRegistered === false || err.message?.toLowerCase().includes('not registered') || err.message?.toLowerCase().includes('register first')) {
        setUnregisteredPhone(targetPhone);
        setError('This mobile number is not registered as a delivery partner. Please complete your fleet registration first.');
      } else {
        setError(err.message || 'Failed to send OTP. Please check your mobile number.');
      }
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
    setUnregisteredPhone(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-cream via-slate-50 to-cream py-6 md:py-12 px-4 flex flex-col justify-between items-center">
      <div className="w-full max-w-lg md:max-w-xl mx-auto flex flex-col justify-between space-y-6 flex-1">
        {/* Brand Header */}
        <div className="text-center pt-2 md:pt-4">
          <div className="inline-block p-2 bg-white rounded-2xl shadow-md border-2 border-saffron/40 mb-3">
            <img
              src="/logo.jpg"
              alt="Jain Rail Bhojan"
              className="h-16 md:h-20 w-auto object-contain mx-auto"
            />
          </div>
          <h1 className="text-xl md:text-2xl font-bold font-display text-maroon tracking-wide">
            JAIN RAIL BHOJAN
          </h1>
          <p className="text-xs md:text-sm text-saffron-dark font-semibold tracking-wider uppercase mt-0.5">
            Station Delivery Fleet Partner
          </p>
          <p className="text-[11px] md:text-xs text-gray-500 mt-1 max-w-sm mx-auto">
            Deliver fresh Ahimsa pure Jain meals directly to passengers at train platform seats
          </p>
        </div>

        {/* Main Login Card */}
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-xl border border-saffron/20 my-auto">
        {/* Unregistered Alert with Registration Call-to-Action */}
        {unregisteredPhone && (
          <div className="mb-4 p-3.5 bg-amber-50 border-2 border-amber-300 rounded-xl text-xs text-amber-900 animate-fadeIn">
            <div className="flex items-start space-x-2">
              <AlertCircle size={17} className="text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Unregistered Delivery Partner</p>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  Mobile +91 {unregisteredPhone} is not registered in the delivery fleet.
                </p>
                <Link
                  to={`/delivery/register?phone=${unregisteredPhone}`}
                  className="mt-2.5 inline-flex items-center space-x-1 px-3 py-1.5 bg-maroon text-white text-[11px] font-bold rounded-lg shadow hover:bg-maroon-dark transition"
                >
                  <UserPlus size={13} />
                  <span>Register as Delivery Partner Now</span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {error && !unregisteredPhone && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center space-x-2">
            <AlertCircle size={16} className="shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {!otpSent ? (
          /* Step 1: Mobile Phone Number Input */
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
                  Registered Delivery Mobile Number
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
                  placeholder="Enter 10-digit mobile number"
                  className="w-full pl-24 pr-4 py-3 text-base font-semibold tracking-wider text-gray-900 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-maroon focus:ring-2 focus:ring-maroon/20 transition disabled:bg-gray-100 placeholder:text-gray-400 placeholder:font-normal placeholder:tracking-normal placeholder:text-sm"
                />
              </div>
              <p className="text-[11px] text-gray-500 mt-2">
                Entering 10 digits will automatically fetch the OTP and log you in in real-time.
              </p>
            </div>

            {autoStatus === 'GENERATING_OTP' && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center space-x-2 text-xs text-amber-800">
                <Loader2 size={16} className="animate-spin text-amber-600 shrink-0" />
                <span className="font-medium">Sending Delivery Partner OTP...</span>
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
                  <span>Verifying Partner...</span>
                </>
              ) : (
                <>
                  <span>Send Fleet OTP & Auto-Verify</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>

            <div className="pt-2 text-center">
              <Link
                to="/delivery/register"
                className="text-xs font-bold text-maroon hover:underline flex items-center justify-center space-x-1"
              >
                <UserPlus size={14} />
                <span>New Rider? Onboard as Delivery Fleet Partner</span>
              </Link>
            </div>
          </form>
        ) : (
          /* Step 2: Auto-Fetched OTP & Dynamic Verification */
          <form onSubmit={handleManualVerify} className="space-y-4">
            <div className="flex items-center justify-between bg-amber-50/80 border border-saffron/30 rounded-xl px-3.5 py-2.5">
              <div className="flex items-center space-x-2">
                <Bike size={16} className="text-maroon shrink-0" />
                <div className="text-xs">
                  <span className="text-gray-500">Rider Phone: </span>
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
                    <p className="text-[11px] text-emerald-700">Code automatically applied for fast sign-in</p>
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
                <span className="font-medium">OTP Received. Validating delivery credentials...</span>
              </div>
            )}

            {autoStatus === 'AUTO_LOGGING_IN' && (
              <div className="p-2.5 bg-purple-50 border border-purple-200 rounded-xl flex items-center space-x-2 text-xs text-purple-800">
                <Loader2 size={15} className="animate-spin text-purple-600 shrink-0" />
                <span className="font-medium">Authenticating delivery fleet session...</span>
              </div>
            )}

            {autoStatus === 'SUCCESS' && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center space-x-2 text-xs text-emerald-800">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span className="font-bold">Access Granted! Opening Delivery Dashboard...</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5 text-center">
                Enter 4-Digit Security Code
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
                  <span>Verifying Fleet OTP...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Delivery Fleet</span>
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
                Resend OTP
              </button>
            </div>
          </form>
        )}
      </div>

        {/* Safety Footer */}
        <div className="text-center pb-6">
          <p className="text-[11px] text-gray-400 flex items-center justify-center space-x-1">
            <ShieldCheck size={14} className="text-emerald-600 inline" />
            <span>Official IRCTC Station Food Logistics Delivery Interface</span>
          </p>
        </div>
      </div>
    </div>
  );
}
