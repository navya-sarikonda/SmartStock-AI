import { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

const getPasswordStrength = (value = '') => {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  const map = {
    0: { label: 'Too short', level: 'weak' },
    1: { label: 'Weak', level: 'weak' },
    2: { label: 'Fair', level: 'fair' },
    3: { label: 'Good', level: 'good' },
    4: { label: 'Strong', level: 'strong' },
  };
  return { score, ...map[score] };
};

const PasswordField = ({
  id,
  name,
  label,
  value,
  onChange,
  placeholder = 'Enter password',
  error = '',
  autoComplete = 'current-password',
  showStrength = false,
  required = false,
}) => {
  const [visible, setVisible] = useState(false);
  const strength = showStrength ? getPasswordStrength(value) : null;

  return (
    <div className="auth-field">
      <label htmlFor={id || name} className="auth-label">
        {label}
      </label>
      <div className="auth-input-wrap">
        <span className="auth-input-icon" aria-hidden="true">
          <Lock size={16} />
        </span>
        <input
          id={id || name}
          name={name}
          type={visible ? 'text' : 'password'}
          className={`auth-input with-icon with-toggle ${error ? 'has-error' : ''}`}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          aria-invalid={Boolean(error)}
        />
        <button
          type="button"
          className="auth-toggle-btn"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          tabIndex={0}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>

      {showStrength && value.length > 0 && (
        <div className="pw-strength" aria-live="polite">
          <div className="pw-strength-bars">
            {[1, 2, 3, 4].map((idx) => (
              <span
                key={idx}
                className={idx <= strength.score ? `active-${strength.level}` : ''}
              />
            ))}
          </div>
          <span className="pw-strength-label">
            Strength: <strong>{strength.label}</strong> (use 8+ chars, numbers &amp; symbols)
          </span>
        </div>
      )}

      {error && <span className="auth-field-error">{error}</span>}
    </div>
  );
};

export default PasswordField;

