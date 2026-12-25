import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Building2,
  Mail,
  Phone,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AuthField from '../components/auth/AuthField';
import PasswordField from '../components/auth/PasswordField';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s\-()]{7,20}$/;

const RegisterPage = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    companyName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const errors = {};
    if (form.name.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters.';
    }
    if (form.companyName.trim().length < 2) {
      errors.companyName = 'Company name is required.';
    }
    if (!EMAIL_REGEX.test(form.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!PHONE_REGEX.test(form.phone.trim())) {
      errors.phone = 'Enter a valid phone number (7–20 digits).';
    }
    if (form.password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    if (form.confirmPassword !== form.password) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setSuccessMessage('');

    if (!validate()) return;

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        companyName: form.companyName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      setSuccessMessage('Account created successfully! Redirecting to dashboard...');
      showToast('Welcome to SmartStock AI! Your workspace is ready.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <h2 className="auth-heading">Create your account</h2>
      <p className="auth-subheading">
        Set up your SmartStock AI workspace to track products, suppliers, and stock levels.
      </p>

      {serverError && (
        <div className="auth-alert auth-alert-error" role="alert">
          <AlertCircle size={16} />
          <span>{serverError}</span>
        </div>
      )}

      {successMessage && (
        <div className="auth-alert auth-alert-success" role="status">
          <CheckCircle2 size={16} />
          <span>{successMessage}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-row-2">
          <AuthField
            name="name"
            label="Full Name"
            icon={User}
            value={form.name}
            onChange={handleChange}
            placeholder="Alex Morgan"
            autoComplete="name"
            error={fieldErrors.name}
            required
          />
          <AuthField
            name="companyName"
            label="Company Name"
            icon={Building2}
            value={form.companyName}
            onChange={handleChange}
            placeholder="Apex Manufacturing"
            autoComplete="organization"
            error={fieldErrors.companyName}
            required
          />
        </div>

        <div className="auth-row-2">
          <AuthField
            name="email"
            label="Email Address"
            type="email"
            icon={Mail}
            value={form.email}
            onChange={handleChange}
            placeholder="alex@company.com"
            autoComplete="email"
            error={fieldErrors.email}
            required
          />
          <AuthField
            name="phone"
            label="Phone Number"
            type="tel"
            icon={Phone}
            value={form.phone}
            onChange={handleChange}
            placeholder="+1 555 014 8290"
            autoComplete="tel"
            error={fieldErrors.phone}
            required
          />
        </div>

        <PasswordField
          name="password"
          label="Password"
          value={form.password}
          onChange={handleChange}
          placeholder="Minimum 8 characters"
          autoComplete="new-password"
          showStrength
          error={fieldErrors.password}
          required
        />

        <PasswordField
          name="confirmPassword"
          label="Confirm Password"
          value={form.confirmPassword}
          onChange={handleChange}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          error={fieldErrors.confirmPassword}
          required
        />

        <button type="submit" className="auth-submit-btn" disabled={submitting}>
          {submitting ? (
            <>
              <span className="auth-btn-spinner" aria-hidden="true" />
              Creating account...
            </>
          ) : (
            <>
              Create Account
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>

      <p className="auth-footer-switch">
        Already have an account?{' '}
        <Link to="/login" className="auth-link">
          Sign in
        </Link>
      </p>
    </>
  );
};

export default RegisterPage;
