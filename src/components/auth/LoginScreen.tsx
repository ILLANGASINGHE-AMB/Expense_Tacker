import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  Loader2,
  Lock,
  Mail,
  User,
  Wallet,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import './LoginScreen.css';

type AuthSubView = 'login' | 'signup' | 'forgot' | 'biometric';

interface LoginScreenProps {
  onAuthenticated: (user: { email: string; fullName: string }) => void;
  returningUserName?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function computePasswordStrength(pw: string): number {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score += 1;
  return score;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onAuthenticated,
  returningUserName,
}) => {
  const [view, setView] = useState<AuthSubView>(
    returningUserName ? 'biometric' : 'login'
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('alex.morgan@pocketflow.app');
  const [password, setPassword] = useState('••••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);

  const [resetSent, setResetSent] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCountdown]);

  const trimmedEmail = email.trim().toLowerCase();
  const isEmailValid = EMAIL_REGEX.test(trimmedEmail);
  const isNameValid = fullName.trim().length >= 2 && fullName.trim().length <= 60;
  const pwStrength = computePasswordStrength(password);

  const emailError =
    emailTouched && !trimmedEmail
      ? 'Enter your email address'
      : emailTouched && !isEmailValid
      ? "That email doesn't look right"
      : null;

  const passwordError =
    passwordTouched && !password
      ? 'Enter your password'
      : view === 'signup' && passwordTouched && (password.length < 8 || !/[0-9]/.test(password))
      ? 'Use 8+ characters with at least 1 number'
      : null;

  const nameError =
    view === 'signup' && nameTouched && !isNameValid
      ? 'Enter your full name (2–60 characters)'
      : null;

  const triggerErrorShake = (msg?: string) => {
    if (msg) setFormError(msg);
    setShakeKey((k) => k + 1);
  };

  const completeLogin = (resolvedEmail: string, resolvedName: string) => {
    setSubmitting(false);
    setLoginSuccess(true);
    window.setTimeout(() => {
      onAuthenticated({ email: resolvedEmail, fullName: resolvedName });
    }, 420);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setEmailTouched(true);
    setPasswordTouched(true);
    setNameTouched(true);

    if (view === 'forgot') {
      if (!isEmailValid) {
        triggerErrorShake();
        emailRef.current?.focus();
        return;
      }
      setSubmitting(true);
      if (supabase) {
        await supabase.auth.resetPasswordForEmail(trimmedEmail).catch(() => null);
      } else {
        await new Promise((r) => setTimeout(r, 500));
      }
      setSubmitting(false);
      setResetSent(true);
      setResendCountdown(30);
      return;
    }

    if (view === 'signup' && !isNameValid) {
      triggerErrorShake();
      nameRef.current?.focus();
      return;
    }
    if (!isEmailValid) {
      triggerErrorShake();
      emailRef.current?.focus();
      return;
    }
    if (!password || (view === 'signup' && (password.length < 8 || !/[0-9]/.test(password)))) {
      triggerErrorShake();
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);

    if (supabase && isSupabaseConfigured) {
      try {
        if (view === 'signup') {
          const { data, error } = await supabase.auth.signUp({
            email: trimmedEmail,
            password,
            options: { data: { full_name: fullName.trim() } },
          });
          if (error) {
            setSubmitting(false);
            triggerErrorShake('Email or password is incorrect. Try again or reset your password.');
            return;
          }
          completeLogin(
            data.user?.email ?? trimmedEmail,
            fullName.trim() || 'Alex Morgan'
          );
          return;
        } else {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: trimmedEmail,
            password,
          });
          if (error) {
            setSubmitting(false);
            triggerErrorShake('Email or password is incorrect. Try again or reset your password.');
            return;
          }
          const metaName =
            (data.user?.user_metadata?.full_name as string | undefined) ||
            trimmedEmail.split('@')[0];
          completeLogin(data.user?.email ?? trimmedEmail, metaName);
          return;
        }
      } catch {
        setSubmitting(false);
        triggerErrorShake("Can't connect. Check your internet and retry.");
        return;
      }
    }

    // Interactive Demo Auth when Supabase env vars are not yet added
    await new Promise((r) => setTimeout(r, 550));
    const displayName =
      view === 'signup'
        ? fullName.trim()
        : trimmedEmail === 'alex.morgan@pocketflow.app'
        ? 'Alex Morgan'
        : trimmedEmail
            .split('@')[0]
            .replace(/[._-]/g, ' ')
            .replace(/\b\w/g, (l) => l.toUpperCase());

    if (rememberMe) {
      localStorage.setItem('pocketflow_saved_name', displayName);
    }
    completeLogin(trimmedEmail, displayName);
  };

  const handleQuickOAuthOrBio = async (provider: 'google' | 'apple' | 'biometric') => {
    setFormError(null);
    setSubmitting(true);
    if (supabase && isSupabaseConfigured && (provider === 'google' || provider === 'apple')) {
      const { error } = await supabase.auth.signInWithOAuth({ provider });
      if (error) {
        setSubmitting(false);
        triggerErrorShake(error.message);
      }
      return;
    }
    await new Promise((r) => setTimeout(r, 450));
    completeLogin('alex.morgan@pocketflow.app', returningUserName || 'Alex Morgan');
  };

  const heroTitle =
    view === 'signup'
      ? 'Create your account'
      : view === 'forgot'
      ? 'Password recovery'
      : returningUserName && view === 'biometric'
      ? `Welcome back, ${returningUserName.split(' ')[0]} 👋`
      : 'Welcome back 👋';

  const heroSubtitle =
    view === 'signup'
      ? 'Start tracking in minutes.'
      : 'Track every dollar, reach every goal.';

  const strengthColors = ['#E5384F', '#F08A2B', '#4A9AF0', '#2FB36D'];

  return (
    <main className="login-page">
      <header className="login-hero">
        <div className="login-hero__chip login-hero__chip--left" aria-hidden="true">
          <span className="chip-dot chip-dot--green" /> +$784 this week
        </div>
        <div className="login-hero__chip login-hero__chip--right" aria-hidden="true">
          <span className="chip-dot chip-dot--coral" /> Goal 57%
        </div>

        <div className="login-hero__logo" aria-hidden="true">
          <Wallet size={30} color="#FFFFFF" strokeWidth={2.2} />
        </div>
        <h1>{heroTitle}</h1>
        <p>{heroSubtitle}</p>

        {/* Desktop split-view preview card */}
        <div className="login-hero__desktop-preview" aria-hidden="true">
          <div className="preview-stat">
            <span>Current Balance</span>
            <strong>$87,457.85</strong>
          </div>
          <div className="preview-pill">✨ Gemini AI Forecast Active</div>
        </div>
      </header>

      <section className="login-sheet" aria-labelledby="auth-sheet-heading">
        <div className="sheet-handle" aria-hidden="true" />

        {view === 'biometric' ? (
          <div className="bio-unlock-view">
            <h2 id="auth-sheet-heading">Quick Unlock</h2>
            <p className="bio-sub">
              Use Face ID or Touch ID to jump back into your finances in one tap.
            </p>
            <button
              type="button"
              className={`login-btn-primary ${loginSuccess ? 'success' : ''}`}
              onClick={() => handleQuickOAuthOrBio('biometric')}
              disabled={submitting}
            >
              {submitting ? (
                <Loader2 size={20} className="spin" />
              ) : loginSuccess ? (
                <Check size={22} />
              ) : (
                <>
                  <Fingerprint size={20} /> Unlock with Face ID / Fingerprint
                </>
              )}
            </button>
            <button
              type="button"
              className="text-link-btn"
              onClick={() => setView('login')}
            >
              Use password instead
            </button>
          </div>
        ) : view === 'forgot' ? (
          <div>
            <button
              type="button"
              className="back-inline-btn"
              onClick={() => {
                setView('login');
                setResetSent(false);
                setFormError(null);
              }}
            >
              <ArrowLeft size={18} /> Back to Log in
            </button>
            <h2 id="auth-sheet-heading">Reset password</h2>

            {resetSent ? (
              <div className="reset-success-box" role="status">
                <div className="reset-icon">
                  <CheckCircle2 size={36} color="#2FB36D" />
                </div>
                <h3>Check your inbox</h3>
                <p>
                  We sent a password reset link to <strong>{trimmedEmail}</strong>.
                </p>
                <button
                  type="button"
                  className="text-link-btn"
                  disabled={resendCountdown > 0}
                  onClick={() => setResendCountdown(30)}
                >
                  {resendCountdown > 0
                    ? `Resend link in ${resendCountdown}s`
                    : 'Resend reset link'}
                </button>
              </div>
            ) : (
              <form key={shakeKey} onSubmit={handleSubmit} noValidate>
                <div className={`login-field ${emailError ? 'invalid' : ''}`}>
                  <label htmlFor="reset-email">Email</label>
                  <div className="login-input-wrap">
                    <Mail size={20} className="lead-icon" aria-hidden="true" />
                    <input
                      ref={emailRef}
                      id="reset-email"
                      type="email"
                      name="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onBlur={() => setEmailTouched(true)}
                      placeholder="you@example.com"
                      autoComplete="username"
                      inputMode="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      aria-describedby={emailError ? 'reset-email-err' : undefined}
                      required
                    />
                  </div>
                  {emailError && (
                    <p id="reset-email-err" className="field-error" role="alert">
                      {emailError}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  className="login-btn-primary"
                  disabled={submitting}
                  aria-busy={submitting}
                >
                  {submitting ? <Loader2 size={20} className="spin" /> : 'Send reset link'}
                </button>
              </form>
            )}
          </div>
        ) : (
          <div key={shakeKey} className={shakeKey > 0 && (formError || emailError || passwordError || nameError) ? 'shake' : ''}>
            <h2 id="auth-sheet-heading">
              {view === 'signup' ? 'Create account' : 'Log in'}
            </h2>

            {formError && (
              <div className="server-error-banner" role="alert">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate aria-busy={submitting}>
              {view === 'signup' && (
                <div className={`login-field ${nameError ? 'invalid' : ''}`}>
                  <label htmlFor="signup-name">Full name</label>
                  <div className="login-input-wrap">
                    <User size={20} className="lead-icon" aria-hidden="true" />
                    <input
                      ref={nameRef}
                      id="signup-name"
                      type="text"
                      name="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      onBlur={() => setNameTouched(true)}
                      placeholder="Alex Morgan"
                      autoComplete="name"
                      disabled={submitting}
                      aria-describedby={nameError ? 'name-err' : undefined}
                      required
                    />
                  </div>
                  {nameError && (
                    <p id="name-err" className="field-error" role="alert">
                      {nameError}
                    </p>
                  )}
                </div>
              )}

              <div className={`login-field ${emailError ? 'invalid' : ''}`}>
                <label htmlFor="login-email">Email</label>
                <div className="login-input-wrap">
                  <Mail size={20} className="lead-icon" aria-hidden="true" />
                  <input
                    ref={emailRef}
                    id="login-email"
                    type="email"
                    name="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => setEmailTouched(true)}
                    placeholder="you@example.com"
                    autoComplete="username"
                    inputMode="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    disabled={submitting}
                    aria-describedby={emailError ? 'email-err' : undefined}
                    required
                  />
                  {isEmailValid && (
                    <CheckCircle2
                      size={18}
                      color="#2FB36D"
                      aria-label="Valid email"
                    />
                  )}
                </div>
                {emailError && (
                  <p id="email-err" className="field-error" role="alert">
                    {emailError}
                  </p>
                )}
              </div>

              <div className={`login-field ${passwordError ? 'invalid' : ''}`}>
                <label htmlFor="login-password">Password</label>
                <div className="login-input-wrap">
                  <Lock size={20} className="lead-icon" aria-hidden="true" />
                  <input
                    ref={passwordRef}
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onBlur={() => setPasswordTouched(true)}
                    placeholder="Enter your password"
                    autoComplete={view === 'signup' ? 'new-password' : 'current-password'}
                    disabled={submitting}
                    aria-describedby={passwordError ? 'pw-err' : undefined}
                    required
                  />
                  <button
                    type="button"
                    className="pw-toggle-btn"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {passwordError && (
                  <p id="pw-err" className="field-error" role="alert">
                    {passwordError}
                  </p>
                )}

                {view === 'signup' && (
                  <div className="pw-strength" aria-live="polite">
                    <div className="pw-strength__bars">
                      {[0, 1, 2, 3].map((idx) => (
                        <span
                          key={idx}
                          style={{
                            background:
                              idx < pwStrength
                                ? strengthColors[Math.max(0, pwStrength - 1)]
                                : 'var(--line)',
                          }}
                        />
                      ))}
                    </div>
                    <p className="pw-strength__hint">
                      Use 8+ characters with a number.
                    </p>
                  </div>
                )}
              </div>

              {view === 'login' && (
                <div className="login-row">
                  <label className="remember-check">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    className="inline-link"
                    onClick={() => {
                      setView('forgot');
                      setFormError(null);
                    }}
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                className={`login-btn-primary ${loginSuccess ? 'success' : ''}`}
                disabled={submitting}
              >
                {submitting ? (
                  <Loader2 size={20} className="spin" />
                ) : loginSuccess ? (
                  <Check size={22} />
                ) : view === 'signup' ? (
                  'Create account'
                ) : (
                  'Log in'
                )}
              </button>
            </form>

            <div className="login-divider">
              <span>or continue with</span>
            </div>

            <div className="social-grid">
              <button
                type="button"
                className="social-btn"
                onClick={() => handleQuickOAuthOrBio('google')}
                aria-label="Continue with Google"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
                  />
                </svg>
              </button>

              <button
                type="button"
                className="social-btn"
                onClick={() => handleQuickOAuthOrBio('apple')}
                aria-label="Continue with Apple"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                </svg>
              </button>

              <button
                type="button"
                className="social-btn social-btn--bio"
                onClick={() => handleQuickOAuthOrBio('biometric')}
                aria-label="Use biometrics"
              >
                <Fingerprint size={24} />
              </button>
            </div>

            {view === 'signup' && (
              <p className="legal-copy">
                By continuing you agree to our Terms and Privacy Policy.
              </p>
            )}

            <p className="login-footer">
              {view === 'signup' ? (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    className="inline-link"
                    onClick={() => {
                      setView('login');
                      setFormError(null);
                    }}
                  >
                    Log in
                  </button>
                </>
              ) : (
                <>
                  New here?{' '}
                  <button
                    type="button"
                    className="inline-link"
                    onClick={() => {
                      setView('signup');
                      setPassword('');
                      setPasswordTouched(false);
                      setFormError(null);
                    }}
                  >
                    Create account
                  </button>
                </>
              )}
            </p>
          </div>
        )}
      </section>
    </main>
  );
};
