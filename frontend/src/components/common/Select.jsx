const Select = ({ label, id, options = [], error, full = false, className = '', ...props }) => {
  const selectId = id || props.name;
  return (
    <div className={`form-group ${full ? 'full' : ''} ${className}`}>
      {label && (
        <label htmlFor={selectId} className="form-label">
          {label}
        </label>
      )}
      <select id={selectId} className="form-control" {...props}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <span className="form-error">{error}</span>}
    </div>
  );
};

export default Select;

