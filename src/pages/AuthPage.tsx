import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Info } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import {
  getSupabaseConfigState,
  hydrateSupabaseRuntimeConfig,
  subscribeSupabaseConfig,
} from '../integrations/supabaseClient';
import {
  requestPasswordReset,
  signInWithEmail,
  signInWithFirebaseGoogle,
  signInWithOAuthProvider,
  signUpWithEmail,
  updatePassword,
} from '../services/authService';
import { AuthViewMode } from '../types';
import { validateEmail, validatePassword, validateUsername } from '../utils/validation';

interface AuthPageProps {
  mode: AuthViewMode;
  oauthError?: string | null;
  onChangeMode: (mode: AuthViewMode) => void;
  onBack: () => void;
  onAuthSuccess: (message: string) => void;
}

function GoogleBrandIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function DiscordBrandIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0 text-[#5865F2]">
      <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.099.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z" />
    </svg>
  );
}

export function AuthPage({
  mode,
  oauthError,
  onChangeMode,
  onBack,
  onAuthSuccess,
}: AuthPageProps) {
  const [supabaseState, setSupabaseState] = useState(() => getSupabaseConfigState());
  const supabaseReady = supabaseState.valid;

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(oauthError ?? null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeSupabaseConfig(() => {
      setSupabaseState(getSupabaseConfigState());
    });
    hydrateSupabaseRuntimeConfig().then((next) => {
      setSupabaseState(next);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (oauthError) {
      setErrorMsg(oauthError);
    }
  }, [oauthError]);

  const handleOAuth = async (provider: 'google' | 'discord') => {
    setErrorMsg(null);
    setInfoMsg(null);

    if (provider === 'google' && !supabaseReady) {
      setLoading(true);
      const res = await signInWithFirebaseGoogle();
      setLoading(false);
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Unable to complete Google sign-in.');
        return;
      }
      onAuthSuccess('Signed in with Google.');
      return;
    }

    if (!supabaseReady) {
      setInfoMsg(
        'Discord sign-in requires optional custom Supabase credentials. Use Continue with Google above for instant Cloud SQL sign-in.'
      );
      return;
    }

    setLoading(true);
    const res = await signInWithOAuthProvider(provider);
    setLoading(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? `Unable to start ${provider} sign-in.`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (mode === 'forgot-password') {
      const emailErr = validateEmail(email);
      if (emailErr) {
        setErrorMsg(emailErr);
        return;
      }
      if (!supabaseReady) {
        setInfoMsg(
          'Email password reset requires optional custom Supabase credentials. Use Continue with Google above.'
        );
        return;
      }
      setLoading(true);
      const res = await requestPasswordReset(email);
      setLoading(false);
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Unable to send reset email.');
        return;
      }
      setInfoMsg('Password reset instructions sent. Check your inbox to continue.');
      return;
    }

    if (mode === 'reset-password') {
      const passErr = validatePassword(password);
      if (passErr) {
        setErrorMsg(passErr);
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      if (!supabaseReady) {
        setInfoMsg(
          'Email password updates require optional custom Supabase credentials. Use Continue with Google above.'
        );
        return;
      }
      setLoading(true);
      const res = await updatePassword(password);
      setLoading(false);
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Failed to update password.');
        return;
      }
      onAuthSuccess('Password updated successfully.');
      return;
    }

    if (mode === 'signup') {
      const userErr = validateUsername(username);
      if (userErr) {
        setErrorMsg(userErr);
        return;
      }
      const emailErr = validateEmail(email);
      if (emailErr) {
        setErrorMsg(emailErr);
        return;
      }
      const passErr = validatePassword(password);
      if (passErr) {
        setErrorMsg(passErr);
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      if (!acceptedTerms) {
        setErrorMsg('Please agree to the Terms and Privacy Policy to create an account.');
        return;
      }
      if (!supabaseReady) {
        setInfoMsg(
          'Email registration requires optional custom Supabase credentials. Use Continue with Google above for instant Cloud SQL sign-in.'
        );
        return;
      }

      setLoading(true);
      const res = await signUpWithEmail({ username, email, password });
      setLoading(false);
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Unable to create account.');
        return;
      }
      if (res.data?.needsEmailConfirmation) {
        setInfoMsg('Account created! Confirm your email address via the link sent to your inbox, then sign in.');
      } else {
        onAuthSuccess('Welcome to YourUniverse!');
      }
      return;
    }

    // Login mode
    const emailErr = validateEmail(email);
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }
    if (!password) {
      setErrorMsg('Password is required.');
      return;
    }
    if (!supabaseReady) {
      setInfoMsg(
        'Email/password sign-in requires optional custom Supabase credentials. Use Continue with Google above for instant Cloud SQL sign-in.'
      );
      return;
    }
    setLoading(true);
    const res = await signInWithEmail({ email, password });
    setLoading(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Invalid email or password.');
      return;
    }
    if (!rememberSession && typeof window !== 'undefined') {
      window.sessionStorage.setItem('yu_ephemeral_session', '1');
    } else if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem('yu_ephemeral_session');
    }
    onAuthSuccess('Signed in to YourUniverse.');
  };

  return (
    <div className="min-h-screen bg-[#09090D] text-[#F4F5F8] flex flex-col justify-between px-4 py-8">
      <div className="max-w-md w-full mx-auto">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-[#9BA3B4] hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to YourUniverse
        </button>

        <div className="rounded-2xl border border-[#1E2230] bg-[#101219] p-6 sm:p-8 space-y-6">
          <div>
            <BrandMark />
            <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-[#F4F5F8]">
              {mode === 'login' && 'Welcome back'}
              {mode === 'signup' && 'Create your YourUniverse account'}
              {mode === 'forgot-password' && 'Reset your password'}
              {mode === 'reset-password' && 'Choose a new password'}
            </h1>
            <p className="mt-1.5 text-sm text-[#9BA3B4]">
              {mode === 'login' && 'Sign in to access your game library, squads, and tournaments.'}
              {mode === 'signup' && 'One Universe. Every Gamer. Endless Possibilities.'}
              {mode === 'forgot-password' && 'Enter your email address to receive a secure password reset link.'}
              {mode === 'reset-password' && 'Enter and confirm your new account password.'}
            </p>
          </div>

          {supabaseState.status === 'invalid' && (
            <div className="rounded-xl border border-[#3B2F14] bg-[#17130B] p-3.5 flex items-start gap-2.5 text-xs text-[#FDE68A]">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#FBBF24]" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#FEF3C7]">
                  Invalid Custom Supabase Configuration
                </p>
                <p className="mt-0.5 text-[#FDE68A]/85">
                  {supabaseState.message}
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-[#7F1D1D] bg-[#1A1014] p-3.5 flex items-start gap-2.5 text-xs text-[#FCA5A5]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#F87171]" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="rounded-xl border border-[#164E63] bg-[#0B1D26] p-3.5 flex items-start gap-2.5 text-xs text-[#CFFAFE]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#22D3EE]" aria-hidden="true" />
              <span>{infoMsg}</span>
            </div>
          )}

          {(mode === 'login' || mode === 'signup') && (
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleOAuth('google')}
                className="w-full flex items-center justify-center gap-3 rounded-lg border border-[#282E42] bg-[#141722] px-4 py-2.5 text-sm font-medium text-[#F4F5F8] hover:border-[#3D4663] hover:bg-[#191D2B] transition-colors disabled:opacity-60"
              >
                <GoogleBrandIcon />
                Continue with Google
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleOAuth('discord')}
                className="w-full flex items-center justify-center gap-3 rounded-lg border border-[#282E42] bg-[#141722] px-4 py-2.5 text-sm font-medium text-[#F4F5F8] hover:border-[#5865F2]/70 hover:bg-[#191D2B] transition-colors disabled:opacity-60"
              >
                <DiscordBrandIcon />
                Continue with Discord
              </button>

              <div className="relative py-2 flex items-center">
                <div className="flex-grow border-t border-[#1E2230]" />
                <span className="px-3 text-xs text-[#7F889B]">or continue with email</span>
                <div className="flex-grow border-t border-[#1E2230]" />
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-username" className="block text-xs font-medium text-[#9BA3B4] mb-1.5">
                  Username
                </label>
                <input
                  id="auth-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="aria_vanguard"
                  className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3.5 py-2.5 text-sm text-[#F4F5F8] placeholder-[#6F788C] focus:border-[#7C3AED] focus:outline-none"
                />
              </div>
            )}

            {mode !== 'reset-password' && (
              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[#9BA3B4] mb-1.5">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="player@youruniverse.gg"
                  className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3.5 py-2.5 text-sm text-[#F4F5F8] placeholder-[#6F788C] focus:border-[#7C3AED] focus:outline-none"
                />
              </div>
            )}

            {mode !== 'forgot-password' && (
              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-[#9BA3B4] mb-1.5">
                  {mode === 'reset-password' ? 'New Password' : 'Password'}
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] pl-3.5 pr-10 py-2.5 text-sm text-[#F4F5F8] placeholder-[#6F788C] focus:border-[#7C3AED] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8A93A6] hover:text-white"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {(mode === 'signup' || mode === 'reset-password') && (
              <div>
                <label htmlFor="auth-confirm-password" className="block text-xs font-medium text-[#9BA3B4] mb-1.5">
                  Confirm password
                </label>
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3.5 py-2.5 text-sm text-[#F4F5F8] placeholder-[#6F788C] focus:border-[#7C3AED] focus:outline-none"
                />
              </div>
            )}

            {mode === 'login' && (
              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="inline-flex items-center gap-2 text-[#9BA3B4] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberSession}
                    onChange={(e) => setRememberSession(e.target.checked)}
                    className="rounded border-[#262B3D] bg-[#0B0D12]"
                  />
                  Remember session
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setInfoMsg(null);
                    onChangeMode('forgot-password');
                  }}
                  className="text-[#22D3EE] hover:text-white transition-colors"
                >
                  Forgot password?
                </button>
              </div>
            )}

            {mode === 'signup' && (
              <label className="flex items-start gap-2.5 text-xs text-[#9BA3B4] cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 rounded border-[#262B3D] bg-[#0B0D12]"
                />
                <span>
                  I agree to the YourUniverse Terms of Service and Privacy Policy.
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#7C3AED] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6D28D9] transition-colors disabled:opacity-60"
            >
              {loading
                ? 'Processing...'
                : mode === 'login'
                ? 'Sign In'
                : mode === 'signup'
                ? 'Create Account'
                : mode === 'forgot-password'
                ? 'Send Reset Link'
                : 'Update Password'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#1C202E] text-center text-xs text-[#9BA3B4]">
            {mode === 'login' && (
              <>
                New to YourUniverse?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setInfoMsg(null);
                    onChangeMode('signup');
                  }}
                  className="font-semibold text-[#22D3EE] hover:text-white"
                >
                  Create an account
                </button>
              </>
            )}
            {(mode === 'signup' || mode === 'forgot-password' || mode === 'reset-password') && (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setInfoMsg(null);
                    onChangeMode('login');
                  }}
                  className="font-semibold text-[#22D3EE] hover:text-white"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <p className="mt-8 text-center text-xs text-[#7F889B]">
        {supabaseReady
          ? 'YourUniverse · Secured via Supabase Auth & Row Level Security'
          : 'YourUniverse · Secured via Firebase Authentication & Cloud SQL'}
      </p>
    </div>
  );
}
