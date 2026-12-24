import { useState } from 'react';
import { supabase } from '../lib/supabase';

export default function Login({ passwordRecovery = false }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberEmail, setRememberEmail] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const activeMode = passwordRecovery ? 'reset' : mode;

  function switchMode(nextMode) {
    setMode(nextMode);
    setPassword('');
    setConfirmPassword('');
    setError('');
    setSuccess('');
  }

  async function handleLogin(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (loginError) throw loginError;
    } catch (loginError) {
      setError(loginError.message || 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const redirectUrl = new URL('/', window.location.origin);
      redirectUrl.searchParams.set('password_recovery', '1');

      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: redirectUrl.toString() }
      );

      if (resetError) throw resetError;

      setSuccess(
        'If an account exists for this email, a password reset link has been sent.'
      );
    } catch (resetError) {
      setError(resetError.message || 'Unable to send a password reset link.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordReset(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) throw updateError;

      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.delete('password_recovery');
      window.history.replaceState(
        {},
        document.title,
        `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`
      );

      await supabase.auth.signOut();
      setPassword('');
      setConfirmPassword('');
      setMode('login');
      setSuccess('Password updated. Sign in with your new password.');
    } catch (resetError) {
      setError(resetError.message || 'Unable to update your password.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSignup(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setError('Please enter your email address.');
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }

    try {
      const { data, error: signupError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });

      if (signupError) throw signupError;

      setSuccess(
        data.session
          ? 'Account created successfully. You can now sign in.'
          : 'Account created. Check your email to confirm your account, then sign in.'
      );
      setPassword('');
      setConfirmPassword('');
    } catch (signupError) {
      setError(signupError.message || 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-eyebrow">OUTSTATION MANAGEMENT</div>
        <h1>DIGITAL NOTEPAD</h1>

        {activeMode === 'login' && (
          <>
            <p>Sign in to continue.</p>
            <form onSubmit={handleLogin} autoComplete="off">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                name="notepad-login-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your email"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck="false"
                required
              />

              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                name="notepad-login-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />

              <label className="remember-option">
                <input
                  type="checkbox"
                  checked={rememberEmail}
                  onChange={(event) => setRememberEmail(event.target.checked)}
                />
                <span>Remember this email</span>
              </label>

              {error && <div className="auth-error">{error}</div>}
              {success && <div className="auth-success">{success}</div>}

              <button type="submit" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <div className="auth-link-row">
              <button
                type="button"
                className="auth-switch"
                onClick={() => switchMode('forgot')}
              >
                Forgot password?
              </button>
            </div>

            <div className="signup-prompt">
              <span>To create an account,</span>
              <button
                type="button"
                className="auth-switch"
                onClick={() => switchMode('signup')}
              >
                Sign Up
              </button>
            </div>
          </>
        )}

        {activeMode === 'forgot' && (
          <>
            <p>Enter your account email and we&apos;ll send a reset link.</p>
            <form onSubmit={handleForgotPassword} autoComplete="on">
              <label htmlFor="forgot-email">Email</label>
              <input
                id="forgot-email"
                name="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck="false"
                required
              />

              {error && <div className="auth-error">{error}</div>}
              {success && <div className="auth-success">{success}</div>}

              <button type="submit" disabled={loading}>
                {loading ? 'Sending link...' : 'Send Reset Link'}
              </button>
            </form>

            <div className="signup-prompt">
              <span>Remembered your password?</span>
              <button
                type="button"
                className="auth-switch"
                onClick={() => switchMode('login')}
              >
                Back to Sign In
              </button>
            </div>
          </>
        )}

        {activeMode === 'reset' && (
          <>
            <p>Choose a new password for your account.</p>
            <form onSubmit={handlePasswordReset} autoComplete="off">
              <label htmlFor="reset-password">New Password</label>
              <input
                id="reset-password"
                name="new-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter a new password"
                autoComplete="new-password"
                minLength={6}
                required
              />

              <label htmlFor="reset-confirm-password">Confirm New Password</label>
              <input
                id="reset-confirm-password"
                name="confirm-new-password"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Enter the new password again"
                autoComplete="new-password"
                minLength={6}
                required
              />

              {error && <div className="auth-error">{error}</div>}

              <button type="submit" disabled={loading}>
                {loading ? 'Updating password...' : 'Update Password'}
              </button>
            </form>
          </>
        )}

        {activeMode === 'signup' && (
          <>
            <p>Create an account with an email authorized by a superadmin.</p>
            <form onSubmit={handleSignup} autoComplete="off">
              <label htmlFor="signup-email">Email</label>
              <input
                id="signup-email"
                name="notepad-signup-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your authorized email"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck="false"
                required
              />

              <label htmlFor="signup-password">Create Password</label>
              <input
                id="signup-password"
                name="notepad-new-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Create your password"
                autoComplete="new-password"
                minLength={6}
                required
              />

              <label htmlFor="signup-confirm-password">Confirm Password</label>
              <input
                id="signup-confirm-password"
                name="notepad-confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Enter your password again"
                autoComplete="new-password"
                minLength={6}
                required
              />

              {error && <div className="auth-error">{error}</div>}
              {success && <div className="auth-success">{success}</div>}

              <button type="submit" disabled={loading}>
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>

            <div className="signup-prompt">
              <span>Already have an account?</span>
              <button
                type="button"
                className="auth-switch"
                onClick={() => switchMode('login')}
              >
                Sign In
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
