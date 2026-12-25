const Badge = ({ children, variant = 'neutral', dot = false }) => {
  return (
    <span className={`badge badge-${variant}`}>
      {dot && <span className="status-dot" />}
      {children}
    </span>
  );
};

export default Badge;

