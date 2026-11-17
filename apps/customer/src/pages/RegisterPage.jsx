import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { Phone, User, Mail, ArrowRight, CheckCircle2, ShieldCheck, Loader2, Sparkles, RefreshCw } from 'lucide-react';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [autoStatus, setAutoStatus] = useState('');
  const [error, setError] = useState('');

  const handlePhoneChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(raw);
    setError('');
  };

  const performVerifyAndRegister = async (phoneToVerify, otpToVerify) => {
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

        // Update name and email if provided
        try {
          if (name || email) {
            await api.put('/customer/profile', { name, email });
          }
        } catch (e) {
          // ignore profile update error
        }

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

  const handleSendOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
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

          // Smooth real-time auto-register & login
          setTimeout(() => {
            performVerifyAndRegister(phone, generatedOtp);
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

  const handleManualVerify = (e) => {
    e.preventDefault();
    performVerifyAndRegister(phone, otp);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl border border-saffron/30 shadow-xl p-8 space-y-6 relative">
        <div className="text-center space-y-2">
          <img 
            src="/logo.jpg" 
            alt="Pavitra Jain Meals Logo" 
            className="h-16 w-auto object-contain mx-auto rounded-2xl bg-white p-1 shadow-md border border-saffron/40" 
          />
          <h1 className="text-2xl font-bold font-display text-maroon">
            Passenger Registration
          </h1>
          <p className="text-xs text-gray-500">
            Create an account to book pure Jain Satvik food across Indian Railways
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200">
            {error}
          </div>
        )}

        {/* Real-time Dynamic Auto-Login Status Banner */}
        {autoStatus && (
          <div className="p-3 rounded-2xl bg-cream border border-saffron/40 space-y-1.5 shadow-sm animate-pulse">
            <div className="flex items-center space-x-2 text-xs font-bold text-maroon">
              {autoStatus === 'GENERATING_OTP' && (
                <>
                  <Loader2 size={15} className="animate-spin text-saffron shrink-0" />
                  <span>Generating Secure Passenger OTP...</span>
                </>
              )}
              {autoStatus === 'FETCHING_OTP' && (
                <>
                  <Sparkles size={15} className="text-saffron shrink-0 animate-bounce" />
                  <span>Realtime Auto-Fetched OTP: <span className="font-mono text-sm font-black text-green-800 ml-1 tracking-widest">{devOtp}</span></span>
                </>
              )}
              {autoStatus === 'AUTO_LOGGING_IN' && (
                <>
                  <Loader2 size={15} className="animate-spin text-maroon shrink-0" />
                  <span>Verifying & Setting Up Your Passenger Dashboard...</span>
                </>
              )}
              {autoStatus === 'SUCCESS' && (
                <>
                  <CheckCircle2 size={15} className="text-green-600 shrink-0" />
                  <span className="text-green-800">Account Ready! Redirecting to Dashboard...</span>
                </>
              )}
            </div>
            <p className="text-[10px] text-gray-500 pl-6">
              Instant Ahimsa food access without manual OTP friction.
            </p>
          </div>
        )}

        {!otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-4 text-xs">
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Full Passenger Name *</label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-3 text-gray-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Paras Jain"
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-700 font-semibold mb-1">Mobile Number (10 digits) *</label>
              <div className="relative flex items-center">
                <span className="absolute left-3.5 text-gray-500 font-bold text-xs select-none">+91</span>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={handlePhoneChange}
                  placeholder="Enter 10-digit mobile number"
                  className="w-full pl-12 pr-4 py-2.5 font-bold tracking-wider border border-gray-300 rounded-xl focus:outline-none focus:border-maroon text-gray-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-700 font-semibold mb-1">Email Address (Optional)</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-3 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="paras@example.com"
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-maroon hover:bg-maroon-dark text-white font-bold text-xs rounded-xl shadow transition disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              <span>{loading ? 'Sending OTP...' : 'Send OTP & Register'}</span>
              <ArrowRight size={14} />
            </button>
          </form>
        ) : (
          <form onSubmit={handleManualVerify} className="space-y-4 text-xs">
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Enter 4-Digit OTP</label>
              <input
                type="text"
                maxLength={4}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="4-digit code"
                className="w-full text-center text-xl font-mono font-bold tracking-widest py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-maroon"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-maroon hover:bg-maroon-dark text-white font-bold text-xs rounded-xl shadow transition disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Complete Registration'}
            </button>

            <button
              type="button"
              onClick={() => { setOtpSent(false); setAutoStatus(''); }}
              className="w-full text-center text-xs text-gray-500 hover:text-maroon underline"
            >
              Change Phone Number
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-gray-100 text-center text-xs text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-maroon hover:underline">
            Sign In Here
          </Link>
        </div>

        <div className="flex items-center justify-center space-x-1.5 text-[10px] text-gray-400">
          <ShieldCheck size={12} className="text-green-600" />
          <span>Strict Ahimsa Guarantee • Verified Train Seat Delivery</span>
        </div>
      </div>
    </div>
  );
}

