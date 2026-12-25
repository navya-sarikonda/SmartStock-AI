const LoadingSpinner = ({ label = 'Loading...' }) => {
  return (
    <div className="spinner-wrapper" role="status" aria-live="polite">
      <div className="ent-spinner-ring" aria-hidden="true">
        <span />
        <span />
      </div>
      <span>{label}</span>
    </div>
  );
};

export default LoadingSpinner;
