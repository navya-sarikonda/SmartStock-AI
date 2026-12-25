import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, KeyRound, AlertCircle, CheckCircle2, Info, ArrowRight } from 'lucide-react';
import { authService } from '../services/authService';
import AuthField from '../components/auth/AuthField';
import PasswordField from '../components/auth/PasswordField';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState('request'); // 'request' | 'reset'
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devTokenHint, setDevTokenHint] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!EMAIL_REGEX.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      setSuccess(res.message);
      if (res.data?.devResetToken) {
        setDevTokenHint(res.data.devResetToken);
        setToken(res.data.devResetToken);
      }
      setStep('reset');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!token.trim()) {
      setError('Please enter your reset token.');
      return;
    }
    if (password.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.resetPassword({
        token: token.trim(),
        password,
        confirmPassword,
      });
      navigate('/login', {
        replace: true,
        state: { successMessage: res.message },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <h2 className="auth-heading">
        {step === 'request' ? 'Reset your password' : 'Set a new password'}
      </h2>
      <p className="auth-subheading">
        {step === 'request'
          ? 'Enter your account email and we will generate a secure 30-minute reset token.'
          : 'Enter the reset token and choose a new password for your SmartStock AI account.'}
      </p>

      {error && (
        <div className="auth-alert auth-alert-error" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="auth-alert auth-alert-success" role="status">
          <CheckCircle2 size={16} />
          <span>{success}</span>
        </div>
      )}

      {devTokenHint && step === 'reset' && (
        <div className="auth-alert auth-alert-info">
          <Info size={16} />
          <div>
            <strong>Local development mode:</strong> Email delivery is not configured, so your
            reset token has been pre-filled below:
            <div className="auth-token-preview">{devTokenHint}</div>
          </div>
        </div>
      )}

      {step === 'request' ? (
        <form className="auth-form" onSubmit={handleRequestReset} noValidate>
          <AuthField
            name="email"
            label="Registered Email Address"
            type="email"
            icon={Mail}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            autoComplete="email"
            required
          />
          <button type="submit" className="auth-submit-btn" disabled={submitting}>
            {submitting ? (
              <>
                <span className="auth-btn-spinner" aria-hidden="true" />
                Sending reset instructions...
              </>
            ) : (
              <>
                Send Reset Token
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      ) : (
        <form className="auth-form" onSubmit={handleResetPassword} noValidate>
          <AuthField
            name="token"
            label="Reset Token"
            icon={KeyRound}
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste reset token"
            required
          />
          <PasswordField
            name="password"
            label="New Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            showStrength
            required
          />
          <PasswordField
            name="confirmPassword"
            label="Confirm New Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            autoComplete="new-password"
            required
          />
          <button type="submit" className="auth-submit-btn" disabled={submitting}>
            {submitting ? (
              <>
                <span className="auth-btn-spinner" aria-hidden="true" />
                Updating password...
              </>
            ) : (
              <>
                Update Password
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      )}

      <p className="auth-footer-switch">
        Remembered your password?{' '}
        <Link to="/login" className="auth-link">
          Back to login
        </Link>
      </p>
    </>
  );
};

export default ForgotPasswordPage;

