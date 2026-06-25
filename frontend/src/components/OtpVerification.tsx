import React, { useState, useEffect, useRef } from 'react';
import { ShieldCheck, RefreshCw, KeyRound, ArrowLeft } from 'lucide-react';
import { RegisterPayload, VerifyOtpPayload } from '../services/api.js';

interface OtpVerificationProps {
  sessionId: string;
  registrationData: RegisterPayload;
  onBack: () => void;
  onSuccess: (token: string, user: any) => void;
}

export const OtpVerification: React.FC<OtpVerificationProps> = ({
  sessionId: initialSessionId,
  registrationData,
  onBack,
  onSuccess
}) => {
  const [sessionId, setSessionId] = useState(initialSessionId);
  const [otp, setOtp] = useState<string[]>(Array(6).fill(''));
  const [timer, setTimer] = useState(180); // 3 minutes validity
  const [resendTimer, setResendTimer] = useState(30); // 30 seconds resend cooldown
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // 3-minute validation timer
  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => {
      setTimer(prev => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  // 30-second resend cooldown timer
  useEffect(() => {
    if (resendTimer <= 0) return;
    const interval = setInterval(() => {
      setResendTimer(prev => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handleOtpChange = (element: HTMLInputElement, index: number) => {
    const value = element.value.replace(/[^0-9]/g, '');
    if (!value) return;

    const newOtp = [...otp];
    newOtp[index] = value[value.length - 1] || ''; // take last entered digit
    setOtp(newOtp);
    setError(null);

    // Focus next input box
    if (index < 5 && element.value) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Backspace') {
      const newOtp = [...otp];
      newOtp[index] = '';
      setOtp(newOtp);
      setError(null);
      
      // Focus previous input box
      if (index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
    if (pastedData.length === 6) {
      setOtp(pastedData.split(''));
      inputRefs.current[5]?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const otpCode = otp.join('');
    if (otpCode.length !== 6) {
      setError('Please enter all 6 digits of the OTP code.');
      return;
    }

    if (timer <= 0) {
      setError('OTP has expired. Please click resend to get a new code.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload: VerifyOtpPayload = {
        mobileNumber: registrationData.mobileNumber,
        countryCode: registrationData.countryCode,
        otp: otpCode,
        sessionId: sessionId
      };

      const { authAPI } = await import('../services/api.js');
      const response = await authAPI.verifyOTP(payload);

      if (response.status === 'success') {
        onSuccess(response.token, response.user);
      } else {
        setAttempts(prev => prev + 1);
        setError(response.error || 'Incorrect OTP code.');
      }
    } catch (err: any) {
      console.error(err);
      setAttempts(prev => prev + 1);
      setError(err.response?.data?.error || 'Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;

    setLoading(true);
    setError(null);
    setOtp(Array(6).fill(''));

    try {
      const { authAPI } = await import('../services/api.js');
      const response = await authAPI.sendOTP(registrationData);

      if (response.status === 'success') {
        setSessionId(response.sessionId);
        setTimer(180); // Reset validity to 3 minutes
        setResendTimer(30); // Reset cooldown to 30s
        setAttempts(0);
        setError(null);
        console.log('[MOCK SENDER] Resent OTP successfully.');
      } else {
        setError(response.error || 'Failed to resend OTP.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.error || 'Resend failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-white/70 backdrop-blur-md border border-slate-100 rounded-3xl shadow-xl overflow-hidden p-8 sm:p-10">
      {/* Back button */}
      <button 
        onClick={onBack}
        className="flex items-center text-xs text-slate-400 hover:text-slate-600 transition-colors mb-6 group"
      >
        <ArrowLeft size={14} className="mr-1 transform group-hover:-translate-x-0.5 transition-transform" />
        Back to Registration
      </button>

      <div className="text-center mb-8">
        <div className="h-14 w-14 bg-accent-500/10 text-accent-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <KeyRound size={26} />
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-slate-800">Verify Your Number</h2>
        <p className="text-slate-500 mt-2 text-sm">
          We have sent a 6-digit OTP code to <br />
          <span className="font-semibold text-slate-700">{registrationData.countryCode} {registrationData.mobileNumber}</span>
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-xl mb-6 text-sm">
          {error}
        </div>
      )}

      {attempts >= 5 ? (
        <div className="text-center space-y-4">
          <p className="text-red-600 font-medium">Session Locked</p>
          <p className="text-xs text-slate-400 leading-normal">
            You have exceeded the maximum of 5 OTP verification attempts. <br />
            Please go back and register your details again.
          </p>
          <button 
            onClick={onBack}
            className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-all duration-300"
          >
            Go Back
          </button>
        </div>
      ) : (
        <form onSubmit={handleVerify} className="space-y-6">
          {/* OTP inputs grid */}
          <div className="flex justify-between gap-2 max-w-sm mx-auto">
            {otp.map((data, index) => (
              <input
                key={index}
                type="text"
                maxLength={1}
                value={data}
                ref={el => (inputRefs.current[index] = el)}
                onChange={e => handleOtpChange(e.target, index)}
                onKeyDown={e => handleKeyDown(e, index)}
                onPaste={index === 0 ? handlePaste : undefined}
                className="w-12 h-14 bg-slate-50 border border-slate-200 rounded-xl text-center text-xl font-bold text-slate-800 focus:border-accent-500 focus:bg-white outline-none transition-all duration-300 shadow-inner"
              />
            ))}
          </div>

          {/* Verification Timer */}
          <div className="text-center text-xs text-slate-400">
            {timer > 0 ? (
              <p>OTP will expire in <span className="font-bold text-slate-700">{formatTimer(timer)}</span></p>
            ) : (
              <p className="text-red-500 font-semibold">OTP expired</p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || otp.join('').length !== 6}
            className="w-full bg-primary-700 hover:bg-slate-800 text-white rounded-2xl py-4 font-semibold text-sm transition-all duration-300 shadow-lg shadow-slate-900/10 hover:shadow-slate-900/25 flex items-center justify-center space-x-2 disabled:opacity-75 disabled:pointer-events-none"
          >
            {loading ? <span>Verifying OTP...</span> : <span>Verify OTP</span>}
          </button>

          {/* Resend Cooldown */}
          <div className="text-center pt-2">
            {resendTimer > 0 ? (
              <span className="text-xs text-slate-400">
                Didn't receive code? Resend in <span className="font-bold">{resendTimer}s</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                className="inline-flex items-center text-xs font-bold text-accent-500 hover:text-blue-600 transition-colors focus:outline-none"
              >
                <RefreshCw size={12} className="mr-1 animate-spin-hover" />
                Resend OTP
              </button>
            )}
          </div>
        </form>
      )}

      {/* Footer Info */}
      <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-center text-xs text-slate-400 space-x-2">
        <ShieldCheck size={14} className="text-green-500" />
        <span>Your data is encrypted and protected with industry-standard security.</span>
      </div>
    </div>
  );
};
