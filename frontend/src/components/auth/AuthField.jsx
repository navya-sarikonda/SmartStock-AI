const AuthField = ({
  id,
  name,
  label,
  type = 'text',
  icon: Icon,
  value,
  onChange,
  placeholder = '',
  error = '',
  autoComplete,
  required = false,
}) => {
  return (
    <div className="auth-field">
      <label htmlFor={id || name} className="auth-label">
        {label}
      </label>
      <div className="auth-input-wrap">
        {Icon && (
          <span className="auth-input-icon" aria-hidden="true">
            <Icon size={16} />
          </span>
        )}
        <input
          id={id || name}
          name={name}
          type={type}
          className={`auth-input ${Icon ? 'with-icon' : ''} ${error ? 'has-error' : ''}`}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          aria-invalid={Boolean(error)}
        />
      </div>
      {error && <span className="auth-field-error">{error}</span>}
    </div>
  );
};

export default AuthField;

