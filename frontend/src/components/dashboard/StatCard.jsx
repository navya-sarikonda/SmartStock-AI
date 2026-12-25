const StatCard = ({ label, value, hint, icon: Icon, tone = 'blue' }) => {
  return (
    <article className="card stat-card kpi-card-enhanced">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
      {Icon && (
        <div className={`stat-icon stat-icon-${tone}`}>
          <Icon size={20} />
        </div>
      )}
    </article>
  );
};

export default StatCard;
