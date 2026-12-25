const Input = ({ label, id, error, full = false, className = '', ...props }) => {
  const inputId = id || props.name;
  return (
    <div className={`form-group ${full ? 'full' : ''} ${className}`}>
      {label && (
        <label htmlFor={inputId} className="form-label">
          {label}
        </label>
      )}
      <input id={inputId} className="form-control" {...props} />
      {error && <span className="form-error">{error}</span>}
    </div>
  );
};

export default Input;

