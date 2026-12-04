import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useLocationContext } from '../context/LocationContext';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  MapPin,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Loader2,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Camera
} from 'lucide-react';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setLocation } = useLocationContext();

  const [step, setStep] = useState(1); // 1: Mobile check + send OTP, 2: Verify OTP, 3: Complete Form
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [registrationToken, setRegistrationToken] = useState('');
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    profilePhoto: '',
    addressLabel: 'Home',
    street: '',
    locality: '',
    city: '',
    pincode: '',
    landmark: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');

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

  const handlePhoneSubmit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!/^\d{10}$/.test(phone)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    setError('');
    setStatusMessage('');
    setAlreadyRegistered(false);

    try {
      const checkRes = await api.post('/auth/customer/check-phone', { phone });
      if (checkRes?.data?.exists || checkRes?.data?.isRegistered) {
        setAlreadyRegistered(true);
        setError('This mobile number is already registered. Please log in.');
        return;
      }

      const otpRes = await api.post('/auth/customer/register/send-otp', { phone });
      if (otpRes?.success) {
        setStep(2);
        setStatusMessage('Verification OTP sent to your mobile number.');
        if (otpRes.data?.devOtp) {
          setDevOtp(otpRes.data.devOtp);
        }
      }
    } catch (err) {
      const msg = err?.message || 'Unable to send registration OTP.';
      setError(msg);
      if (err?.data?.alreadyRegistered || msg.toLowerCase().includes('already registered')) {
        setAlreadyRegistered(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(otp.trim())) {
      setError('Please enter the 4-digit OTP sent to your mobile.');
      return;
    }

    setLoading(true);
    setError('');
    setStatusMessage('');

    try {
      const res = await api.post('/auth/customer/register/verify-otp', {
        phone,
        otp: otp.trim()
      });

      if (res?.success && res.data?.registrationToken) {
        setRegistrationToken(res.data.registrationToken);
        setStep(3);
        setStatusMessage('Mobile verified! Complete your profile and delivery address.');
      }
    } catch (err) {
      const msg = err?.message || 'OTP verification failed.';
      setError(msg);
      if (err?.data?.alreadyRegistered) {
        setAlreadyRegistered(true);
        setStep(1);
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('folder', 'noodle/customers/profiles');
      const res = await api.post('/upload/image', fd);
      if (res?.success && res.data?.url) {
        setForm((prev) => ({ ...prev, profilePhoto: res.data.url }));
      }
    } catch (err) {
      setError(err?.message || 'Unable to upload profile photo right now.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleCompleteRegistration = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Please enter your full name (minimum 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (!form.street.trim() || !form.locality.trim() || !form.city.trim()) {
      setError('Please enter your complete street address, locality, and city.');
      return;
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      setError('Please enter a valid 6-digit PIN code.');
      return;
    }

    setLoading(true);
    setStatusMessage('');

    try {
      const res = await api.post('/auth/customer/register/complete', {
        registrationToken,
        phone,
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        profilePhoto: form.profilePhoto,
        addressLabel: form.addressLabel,
        street: form.street.trim(),
        locality: form.locality.trim(),
        city: form.city.trim(),
        pincode: form.pincode.trim(),
        landmark: form.landmark.trim()
      });

      if (res?.success && res.data?.token) {
        localStorage.setItem('pjm_customer_token', res.data.token);
        if (res.data.refreshToken) {
          localStorage.setItem('pjm_customer_refresh_token', res.data.refreshToken);
        }
        localStorage.setItem('pjm_customer_user', JSON.stringify(res.data.user));
        setLocation({
          label: `${form.locality.trim()}, ${form.city.trim()}`,
          locality: form.locality.trim(),
          city: form.city.trim(),
          pincode: form.pincode.trim()
        });
        window.dispatchEvent(new Event('pjm_auth_changed'));
        setStatusMessage('Account created! Redirecting to your Customer Dashboard...');
        const redirectTarget = searchParams.get('redirect') || '/dashboard';
        setTimeout(() => {
          navigate(redirectTarget, { replace: true });
        }, 500);
      }
    } catch (err) {
      setError(err?.message || 'Registration could not be completed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center p-4 bg-[#FFFAFA] py-10">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-card border border-[#F1D9DC] space-y-6">
        <div className="text-center space-y-2.5">
          <img
            src="/logo.jpg"
            alt="Noodle Logo"
            className="h-16 w-auto object-contain mx-auto rounded-2xl bg-white p-1 shadow-xs border border-[#F1D9DC]"
          />
          <h1 className="text-xl font-bold font-display text-[#24151A] tracking-tight">
            Customer Registration
          </h1>
          <p className="text-xs text-[#66565A] font-medium">
            Create your Noodle account to order delicious food delivered fast to your doorstep
          </p>

          {/* 3-Step Indicator */}
          <div className="flex items-center justify-center gap-2 pt-2 text-[11px] font-bold">
            {[
              { num: 1, label: 'Mobile' },
              { num: 2, label: 'Verify OTP' },
              { num: 3, label: 'Profile & Address' }
            ].map((s) => (
              <div
                key={s.num}
                className={`px-3 py-1 rounded-full border ${
                  step === s.num
                    ? 'bg-[#C94C5A] text-white border-[#C94C5A]'
                    : step > s.num
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-[#FFFAFA] text-[#94858A] border-[#F1D9DC]'
                }`}
              >
                {step > s.num ? '✓ ' : `${s.num}. `}
                {s.label}
              </div>
            ))}
          </div>
        </div>

        {statusMessage && !error && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl flex items-center gap-2 font-semibold">
            <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
            <span>{statusMessage}</span>
          </div>
        )}

        {error && (
          <div className="p-3.5 bg-red-50 text-red-800 text-xs rounded-2xl border border-red-200 space-y-2">
            <div className="flex items-start gap-2 font-semibold">
              <AlertCircle size={16} className="shrink-0 text-red-600 mt-0.5" />
              <span>{error}</span>
            </div>
            {alreadyRegistered && (
              <Link
                to={`/login?phone=${encodeURIComponent(phone)}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#8F2638] hover:bg-[#651B2B] text-white font-bold text-xs transition"
              >
                <span>Go to Customer Sign In</span>
                <ArrowRight size={13} />
              </Link>
            )}
          </div>
        )}

        {/* STEP 1: MOBILE CHECK + SEND OTP */}
        {step === 1 && (
          <form onSubmit={handlePhoneSubmit} className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-[#24151A] font-bold">Mobile Number (10 digits) *</label>
                <span className="text-[10px] text-[#94858A] font-mono">{phone.length}/10 digits</span>
              </div>
              <div className="relative flex items-center">
                <span className="absolute left-4 text-[#66565A] font-bold font-mono text-xs select-none">+91</span>
                <input
                  type="tel"
                  required
                  autoFocus
                  maxLength={10}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                    setError('');
                    setAlreadyRegistered(false);
                  }}
                  placeholder="10-digit mobile number"
                  className="w-full pl-12 pr-4 py-3 font-mono font-bold tracking-wider bg-[#FFFAFA] border border-[#EBD0D4] rounded-2xl focus:outline-none focus:border-[#C94C5A] focus:bg-white text-[#24151A] transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || phone.length !== 10}
              className="w-full py-3.5 bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-xs rounded-xl shadow-[0_6px_18px_-4px_rgba(143,38,56,0.28)] transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Checking Availability &amp; Sending OTP...</span>
                </>
              ) : (
                <>
                  <span>Verify Mobile &amp; Send OTP</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </form>
        )}

        {/* STEP 2: OTP VERIFICATION */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-[#24151A] font-bold">Enter 4-Digit Verification OTP *</label>
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setOtp('');
                    setDevOtp('');
                    setError('');
                    setStatusMessage('');
                  }}
                  className="text-[11px] font-semibold text-[#8F2638] hover:underline flex items-center gap-1"
                >
                  <ArrowLeft size={11} />
                  <span>Change (+91 {phone})</span>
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
                placeholder="4-digit code"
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
              className="w-full py-3.5 bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-xs rounded-xl shadow-[0_6px_18px_-4px_rgba(143,38,56,0.28)] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Verifying OTP...</span>
                </>
              ) : (
                <>
                  <span>Verify OTP &amp; Continue</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={handlePhoneSubmit}
                disabled={loading}
                className="text-[11px] text-[#66565A] hover:text-[#8F2638] font-semibold"
              >
                Didn&apos;t receive OTP? Resend Code
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: FULL REGISTRATION FORM */}
        {step === 3 && (
          <form onSubmit={handleCompleteRegistration} className="space-y-4 text-xs">
            {/* Verified Locked Mobile */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[#24151A] font-bold">Mobile Number (Verified &amp; Locked)</label>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <CheckCircle2 size={11} /> OTP Verified
                </span>
              </div>
              <input
                type="tel"
                readOnly
                value={`+91 ${phone}`}
                className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl font-mono font-bold text-slate-600 cursor-not-allowed"
              />
            </div>

            {/* Profile Photo (Optional) */}
            <div className="flex items-center gap-4 p-3 rounded-2xl bg-[#FFF3F3] border border-[#F1D9DC]">
              {form.profilePhoto ? (
                <img
                  src={form.profilePhoto}
                  alt="Profile preview"
                  className="w-14 h-14 rounded-2xl object-cover border border-[#E8A0A8]"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-white border border-[#EBD0D4] flex items-center justify-center text-[#8F2638]">
                  <Camera size={20} />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-bold text-[#24151A]">Profile Photo (Optional)</p>
                <p className="text-[11px] text-[#66565A]">Upload a clear profile picture</p>
              </div>
              <label className="px-3 py-2 rounded-xl bg-white border border-[#EBD0D4] text-[#8F2638] font-bold cursor-pointer hover:bg-[#FCE8E8] transition">
                {uploadingPhoto ? 'Uploading...' : form.profilePhoto ? 'Change' : 'Upload'}
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" disabled={uploadingPhoto} />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[#24151A] font-bold mb-1">Full Name *</label>
                <div className="relative">
                  <User size={15} className="absolute left-3.5 top-3 text-[#94858A]" />
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full pl-9 pr-3 py-2.5 bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl focus:outline-none focus:border-[#C94C5A] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#24151A] font-bold mb-1">Email Address *</label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-3 text-[#94858A]" />
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="aarav@example.com"
                    className="w-full pl-9 pr-3 py-2.5 bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl focus:outline-none focus:border-[#C94C5A] focus:bg-white"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[#24151A] font-bold mb-1">Password (min 6 characters) *</label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-3 text-[#94858A]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Create a secure password"
                  className="w-full pl-9 pr-10 py-2.5 bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl focus:outline-none focus:border-[#C94C5A] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-2.5 text-[#94858A] hover:text-[#24151A]"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Complete Delivery Address */}
            <div className="pt-2 border-t border-[#F1D9DC] space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-bold text-[#8F2638] flex items-center gap-1.5">
                  <MapPin size={14} />
                  <span>Complete Delivery Address *</span>
                </p>
                <select
                  value={form.addressLabel}
                  onChange={(e) => setForm({ ...form, addressLabel: e.target.value })}
                  className="px-2.5 py-1 rounded-lg border border-[#EBD0D4] bg-[#FFFAFA] font-bold text-[11px]"
                >
                  <option value="Home">Home</option>
                  <option value="Work">Work</option>
                  <option value="Family">Family</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <input
                type="text"
                required
                value={form.street}
                onChange={(e) => setForm({ ...form, street: e.target.value })}
                placeholder="House / Flat No., Building & Street Address *"
                className="w-full px-3.5 py-2.5 bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl focus:outline-none focus:border-[#C94C5A] focus:bg-white"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={form.locality}
                  onChange={(e) => setForm({ ...form, locality: e.target.value })}
                  placeholder="Locality / Area *"
                  className="w-full px-3.5 py-2.5 bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl focus:outline-none focus:border-[#C94C5A] focus:bg-white"
                />
                <input
                  type="text"
                  value={form.landmark}
                  onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                  placeholder="Nearby Landmark (Optional)"
                  className="w-full px-3.5 py-2.5 bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl focus:outline-none focus:border-[#C94C5A] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="City *"
                  className="w-full px-3.5 py-2.5 bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl focus:outline-none focus:border-[#C94C5A] focus:bg-white"
                />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                  placeholder="6-Digit PIN Code *"
                  className="w-full px-3.5 py-2.5 font-mono bg-[#FFFAFA] border border-[#EBD0D4] rounded-xl focus:outline-none focus:border-[#C94C5A] focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || uploadingPhoto}
              className="w-full py-3.5 bg-[#C94C5A] hover:bg-[#A93647] text-white font-bold text-xs rounded-xl shadow-[0_6px_18px_-4px_rgba(143,38,56,0.28)] transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Creating Your Customer Account...</span>
                </>
              ) : (
                <>
                  <span>Complete Registration</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-[#F1D9DC] text-center text-xs text-[#66565A] space-y-2">
          <div>
            Already have an account?{' '}
            <Link
              to={phone ? `/login?phone=${encodeURIComponent(phone)}` : '/login'}
              className="font-bold text-[#8F2638] hover:underline"
            >
              Sign In Here
            </Link>
          </div>
          <div className="flex items-center justify-center space-x-1.5 text-[10px] text-[#94858A]">
            <ShieldCheck size={12} className="text-emerald-600" />
            <span>Verified Kitchens • Fast Home Delivery</span>
          </div>
        </div>
      </div>
    </div>
  );
}
