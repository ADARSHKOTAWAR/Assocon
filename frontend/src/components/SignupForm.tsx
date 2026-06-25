import React, { useState } from 'react';
import { Mail, Phone, Lock, User, Globe, ArrowRight, ShieldCheck, HelpCircle } from 'lucide-react';
import { RegisterPayload } from '../services/api.js';

interface SignupFormProps {
  onSuccess: (sessionId: string, registrationData: RegisterPayload) => void;
}

export const SignupForm: React.FC<SignupFormProps> = ({ onSuccess }) => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    countryCode: '+91',
    mobileNumber: '',
    password: '',
    confirmPassword: '',
    agreeToTerms: false,
  });

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const countryCodes = [
    { code: '+91', label: 'India (🇮🇳)' },
    { code: '+1', label: 'US/Canada (🇺🇸/🇨🇦)' },
    { code: '+44', label: 'UK (🇬🇧)' },
    { code: '+61', label: 'Australia (🇦🇺)' },
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    
    setFormData(prev => ({
      ...prev,
      [name]: val
    }));
    setError(null);
  };

  const validateForm = () => {
    if (!formData.firstName.trim()) return 'First name is required';
    if (formData.firstName.trim().length < 2) return 'First name must be at least 2 characters';
    if (!formData.lastName.trim()) return 'Last name is required';
    if (formData.lastName.trim().length < 2) return 'Last name must be at least 2 characters';
    if (!formData.email.trim()) return 'Email is required';
    if (!formData.mobileNumber.trim()) return 'Mobile number is required';
    if (formData.password.length < 8) return 'Password must be at least 8 characters long';
    if (!/[A-Z]/.test(formData.password)) return 'Password must contain at least one uppercase letter';
    if (!/[0-9]/.test(formData.password)) return 'Password must contain at least one number';
    if (!/[^A-Za-z0-9]/.test(formData.password)) return 'Password must contain at least one special character';
    if (formData.password !== formData.confirmPassword) return 'Passwords do not match';
    if (!formData.agreeToTerms) return 'You must agree to the Terms of Use and Privacy Policy';
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload: RegisterPayload = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        countryCode: formData.countryCode,
        mobileNumber: formData.mobileNumber,
        password: formData.password
      };
      
      const { authAPI } = await import('../services/api.js');
      const response = await authAPI.sendOTP(payload);
      
      if (response.status === 'success') {
        onSuccess(response.sessionId, payload);
      } else {
        setError(response.error || 'Failed to send OTP.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || 'Server error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-white/70 backdrop-blur-md border border-slate-100 rounded-3xl shadow-xl overflow-hidden p-8 sm:p-10">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold tracking-tight text-slate-800">Create Your Account</h2>
        <p className="text-slate-500 mt-2">Join ASSOCON and unlock infinite possibilities.</p>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-xl mb-6 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* First & Last Name */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-slate-700 font-medium mb-2 text-sm">First Name *</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                <User size={18} />
              </span>
              <input
                type="text"
                name="firstName"
                placeholder="First name"
                value={formData.firstName}
                onChange={handleInputChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-slate-700 font-medium mb-2 text-sm">Last Name *</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                <User size={18} />
              </span>
              <input
                type="text"
                name="lastName"
                placeholder="Last name"
                value={formData.lastName}
                onChange={handleInputChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                required
              />
            </div>
          </div>
        </div>

        {/* Email Address */}
        <div>
          <label className="block text-slate-700 font-medium mb-2 text-sm">Email Address *</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
              <Mail size={18} />
            </span>
            <input
              type="email"
              name="email"
              placeholder="Enter email address"
              value={formData.email}
              onChange={handleInputChange}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
              required
            />
          </div>
        </div>

        {/* Phone & Country Code */}
        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-1">
            <label className="block text-slate-700 font-medium mb-2 text-sm">Code *</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                <Globe size={18} />
              </span>
              <select
                name="countryCode"
                value={formData.countryCode}
                onChange={handleInputChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-10 pr-2 text-slate-800 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm appearance-none cursor-pointer"
              >
                {countryCodes.map(c => (
                  <option key={c.code} value={c.code}>{c.code}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="col-span-2">
            <label className="block text-slate-700 font-medium mb-2 text-sm">Mobile Number *</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                <Phone size={18} />
              </span>
              <input
                type="tel"
                name="mobileNumber"
                placeholder="Enter mobile number"
                value={formData.mobileNumber}
                onChange={handleInputChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
                required
              />
            </div>
          </div>
        </div>

        {/* Password */}
        <div>
          <label className="block text-slate-700 font-medium mb-2 text-sm">Password *</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
              <Lock size={18} />
            </span>
            <input
              type="password"
              name="password"
              placeholder="Create a strong password"
              value={formData.password}
              onChange={handleInputChange}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
              required
            />
          </div>
          {/* Password complexity helper */}
          <div className="mt-2 text-xs text-slate-400 space-y-1 pl-2">
            <p className={formData.password.length >= 8 ? "text-green-500" : ""}>✓ Minimum 8 characters</p>
            <p className={/[A-Z]/.test(formData.password) ? "text-green-500" : ""}>✓ At least 1 uppercase letter (A-Z)</p>
            <p className={/[0-9]/.test(formData.password) ? "text-green-500" : ""}>✓ At least 1 number (0-9)</p>
            <p className={/[^A-Za-z0-9]/.test(formData.password) ? "text-green-500" : ""}>✓ At least 1 special character (!@#$%)</p>
          </div>
        </div>

        {/* Confirm Password */}
        <div>
          <label className="block text-slate-700 font-medium mb-2 text-sm">Confirm Password *</label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
              <Lock size={18} />
            </span>
            <input
              type="password"
              name="confirmPassword"
              placeholder="Confirm your password"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-slate-800 placeholder-slate-400 outline-none focus:border-accent-500 focus:bg-white transition-all duration-300 text-sm"
              required
            />
          </div>
        </div>

        {/* Terms and Updates Checkboxes */}
        <div className="space-y-3 pt-2">
          <label className="flex items-start cursor-pointer group">
            <input
              type="checkbox"
              name="agreeToTerms"
              checked={formData.agreeToTerms}
              onChange={handleInputChange}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-accent-500 focus:ring-accent-500 cursor-pointer"
            />
            <span className="ml-3 text-xs text-slate-500 leading-normal group-hover:text-slate-700 transition-colors">
              I agree to the <span className="text-accent-500 font-semibold underline">Terms of Use</span> and <span className="text-accent-500 font-semibold underline">Privacy Policy</span> *
            </span>
          </label>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full mt-4 bg-primary-700 hover:bg-slate-800 text-white rounded-2xl py-4 font-semibold text-sm transition-all duration-300 shadow-lg shadow-slate-900/10 hover:shadow-slate-900/25 flex items-center justify-center space-x-2 group disabled:opacity-75 disabled:pointer-events-none"
        >
          {loading ? (
            <span>Sending Verification OTP...</span>
          ) : (
            <>
              <span>Send OTP</span>
              <ArrowRight size={16} className="transform group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>
      </form>

      {/* Footer Info */}
      <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
        <span className="flex items-center"><ShieldCheck size={14} className="mr-1 text-green-500" /> Secure & Encrypted</span>
        <span className="flex items-center"><HelpCircle size={14} className="mr-1" /> Need Help?</span>
      </div>
    </div>
  );
};
