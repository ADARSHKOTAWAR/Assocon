import React, { useState } from 'react';
import { SignupForm } from './components/SignupForm.jsx';
import { OtpVerification } from './components/OtpVerification.jsx';
import { AssociationWizard } from './components/AssociationWizard.jsx';
import { AdminQueue } from './components/AdminQueue.jsx';
import { RegisterPayload } from './services/api.js';
import { Sparkles, Shield, UserCheck, ArrowRight, CheckCircle2, Clock } from 'lucide-react';

type ScreenState = 'SIGNUP' | 'VERIFICATION' | 'SUCCESS' | 'ASSOCIATION_WIZARD' | 'ASSOCIATION_SUCCESS' | 'ADMIN_DASHBOARD';

interface ActivatedUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  platformRole: string;
}

export const App: React.FC = () => {
  const [screen, setScreen] = useState<ScreenState>('SIGNUP');
  const [sessionId, setSessionId] = useState<string>('');
  const [registrationData, setRegistrationData] = useState<RegisterPayload | null>(null);
  const [token, setToken] = useState<string>('');
  const [user, setUser] = useState<ActivatedUser | null>(null);
  const [associationId, setAssociationId] = useState<string>('');
  const [applicationId, setApplicationId] = useState<string>('');

  const handleSignupSuccess = (session: string, data: RegisterPayload) => {
    setSessionId(session);
    setRegistrationData(data);
    setScreen('VERIFICATION');
  };

  const handleVerificationSuccess = (accessToken: string, activatedUser: ActivatedUser) => {
    setToken(accessToken);
    setUser(activatedUser);
    setScreen('SUCCESS');
  };

  const handleBackToSignup = () => {
    setScreen('SIGNUP');
  };

  const handleAssociationSuccess = (appId: string, assocId: string) => {
    setApplicationId(appId);
    setAssociationId(assocId);
    setScreen('ASSOCIATION_SUCCESS');
  };

  const handleRestart = () => {
    setSessionId('');
    setRegistrationData(null);
    setToken('');
    setUser(null);
    setAssociationId('');
    setApplicationId('');
    setScreen('SIGNUP');
  };

  const handleCancelWizard = () => {
    setScreen('SUCCESS');
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr from-slate-900 via-slate-800 to-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background radial highlight */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-accent-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Header Bar */}
      <div className="w-full max-w-6xl flex items-center justify-between mb-8 relative z-10">
        <div className="flex items-center space-x-3">
          <div className="h-10 w-10 bg-accent-500 rounded-xl flex items-center justify-center text-white font-extrabold text-2xl tracking-tighter shadow-lg shadow-accent-500/20">
            A
          </div>
          <span className="text-2xl font-bold tracking-widest text-white">ASSOCON</span>
        </div>
        
        {/* Role Switcher Toggle (only visible when logged in) */}
        {token && (
          <div className="flex bg-slate-800/80 backdrop-blur border border-slate-700 rounded-2xl p-1 text-[10px] font-bold">
            <button
              onClick={() => setScreen(screen === 'ADMIN_DASHBOARD' ? 'SUCCESS' : 'ADMIN_DASHBOARD')}
              className={`px-3 py-1.5 rounded-xl transition-all duration-300 ${
                screen === 'ADMIN_DASHBOARD'
                  ? 'bg-accent-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-205'
              }`}
            >
              Platform Admin Dashboard
            </button>
            <button
              onClick={() => {
                if (screen === 'ADMIN_DASHBOARD') {
                  setScreen(applicationId ? 'ASSOCIATION_SUCCESS' : 'SUCCESS');
                }
              }}
              className={`px-3 py-1.5 rounded-xl transition-all duration-300 ${
                screen !== 'ADMIN_DASHBOARD'
                  ? 'bg-primary-700 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-205'
              }`}
            >
              User Portal
            </button>
          </div>
        )}
      </div>

      <main className="w-full relative z-10">
        {screen === 'SIGNUP' && (
          <SignupForm onSuccess={handleSignupSuccess} />
        )}

        {screen === 'VERIFICATION' && registrationData && (
          <OtpVerification
            sessionId={sessionId}
            registrationData={registrationData}
            onBack={handleBackToSignup}
            onSuccess={handleVerificationSuccess}
          />
        )}

        {screen === 'SUCCESS' && user && (
          <div className="w-full max-w-lg mx-auto bg-white/70 backdrop-blur-md border border-slate-100 rounded-3xl shadow-xl overflow-hidden p-8 sm:p-10 text-center space-y-6 animate-fade-in">
            <div className="h-16 w-16 bg-green-500/10 text-green-500 rounded-2xl flex items-center justify-center mx-auto mb-2">
              <UserCheck size={32} />
            </div>

            <h2 className="text-3xl font-bold tracking-tight text-slate-800 flex items-center justify-center space-x-2">
              <span>Account Activated!</span>
              <Sparkles size={20} className="text-amber-500 fill-amber-500" />
            </h2>

            <p className="text-slate-500 text-sm max-w-sm mx-auto">
              Congratulations, <span className="font-semibold text-slate-800">{user.firstName} {user.lastName}</span>! 
              Your profile has been verified and registered successfully.
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-left text-sm space-y-2 max-w-sm mx-auto font-mono">
              <p className="text-slate-600"><span className="font-semibold text-slate-800 font-sans">User ID:</span> {user.id}</p>
              <p className="text-slate-600"><span className="font-semibold text-slate-800 font-sans">Email:</span> {user.email}</p>
              <p className="text-slate-600"><span className="font-semibold text-slate-800 font-sans">Role:</span> {user.platformRole}</p>
              <div className="pt-3 border-t border-slate-200">
                <span className="font-semibold text-slate-800 font-sans block mb-1">JWT Session Token:</span>
                <textarea 
                  readOnly 
                  value={token}
                  className="w-full h-16 bg-white border border-slate-200 rounded-lg p-2 text-xs outline-none resize-none break-all"
                />
              </div>
            </div>

            <div className="space-y-3 pt-4">
              <button
                onClick={() => setScreen('ASSOCIATION_WIZARD')}
                className="w-full bg-accent-500 hover:bg-accent-600 text-white rounded-2xl py-4 font-semibold text-sm transition-all duration-300 shadow-lg shadow-accent-500/15 hover:shadow-accent-500/25 flex items-center justify-center space-x-2"
              >
                <span>Onboard Your Association</span>
                <ArrowRight size={16} />
              </button>

              <button
                onClick={handleRestart}
                className="w-full bg-primary-700 hover:bg-slate-800 text-white rounded-2xl py-4 font-semibold text-sm transition-all duration-300 shadow-lg shadow-slate-900/10 hover:shadow-slate-900/25 flex items-center justify-center space-x-2"
              >
                <span>Register Another Account</span>
              </button>
              
              <span className="inline-flex items-center text-xs text-slate-400">
                <Shield size={12} className="mr-1" />
                This is a secure connection. Keep this session private.
              </span>
            </div>
          </div>
        )}

        {screen === 'ASSOCIATION_WIZARD' && (
          <AssociationWizard 
            token={token}
            onSuccess={handleAssociationSuccess}
            onCancel={handleCancelWizard}
          />
        )}

        {screen === 'ADMIN_DASHBOARD' && (
          <AdminQueue token={token} />
        )}

        {screen === 'ASSOCIATION_SUCCESS' && (
          <div className="w-full max-w-xl mx-auto bg-white/70 backdrop-blur-md border border-slate-100 rounded-3xl shadow-xl overflow-hidden p-8 sm:p-10 text-center space-y-6 animate-fade-in">
            <div className="h-16 w-16 bg-green-500/10 text-green-500 rounded-2xl flex items-center justify-center mx-auto mb-2">
              <CheckCircle2 size={32} />
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-slate-800">
              Onboarding Application Submitted!
            </h2>

            <p className="text-slate-500 text-sm max-w-md mx-auto">
              Your application has been registered successfully. You can track its progress below.
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-left text-sm space-y-3 max-w-md mx-auto">
              <div className="flex justify-between items-center pb-2 border-b border-slate-200 font-mono">
                <span className="text-slate-500 font-sans text-xs">Application ID</span>
                <span className="font-bold text-slate-800">{applicationId}</span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b border-slate-200 font-mono">
                <span className="text-slate-500 font-sans text-xs">Association ID</span>
                <span className="font-bold text-slate-800 text-xs">{associationId}</span>
              </div>
              
              {/* Onboarding Status Timeline */}
              <div className="pt-2 space-y-4">
                <span className="font-semibold text-slate-700 text-xs block mb-1">Onboarding Progress:</span>
                
                {/* Stage 1: Submission */}
                <div className="flex items-start space-x-3">
                  <div className="mt-0.5 h-5 w-5 bg-green-500 text-white rounded-full flex items-center justify-center shrink-0">
                    <CheckCircle2 size={12} className="text-white" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">Application Submitted</p>
                    <p className="text-[10px] text-slate-400">Signatory consent recorded & core metadata saved.</p>
                  </div>
                </div>

                {/* Stage 2: Document verification */}
                <div className="flex items-start space-x-3">
                  <div className="mt-0.5 h-5 w-5 bg-slate-100 border border-slate-200 text-slate-400 rounded-full flex items-center justify-center shrink-0">
                    <Clock size={12} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500">Document Upload & Audit</p>
                    <p className="text-[10px] text-slate-400">Corporate legal credentials verification (Epic 2.2).</p>
                  </div>
                </div>

                {/* Stage 3: Virtual verification */}
                <div className="flex items-start space-x-3">
                  <div className="mt-0.5 h-5 w-5 bg-slate-100 border border-slate-200 text-slate-400 rounded-full flex items-center justify-center shrink-0">
                    <Clock size={12} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500">Virtual Verification</p>
                    <p className="text-[10px] text-slate-400">Live WebRTC audit call with verification officer.</p>
                  </div>
                </div>

                {/* Stage 4: Approved */}
                <div className="flex items-start space-x-3">
                  <div className="mt-0.5 h-5 w-5 bg-slate-100 border border-slate-200 text-slate-400 rounded-full flex items-center justify-center shrink-0">
                    <Clock size={12} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500">Approval & Tenant Provisioning</p>
                    <p className="text-[10px] text-slate-400">Platform Admin approval and custom domain/workspace launch.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 max-w-md mx-auto">
              <button
                onClick={handleRestart}
                className="w-full bg-primary-700 hover:bg-slate-800 text-white rounded-2xl py-4 font-semibold text-sm transition-all duration-300 shadow-lg shadow-slate-900/10"
              >
                Start Over
              </button>
            </div>
          </div>
        )}

        {screen === 'ADMIN_DASHBOARD' && (
          <AdminQueue token={token} />
        )}
      </main>
    </div>
  );
};

export default App;
