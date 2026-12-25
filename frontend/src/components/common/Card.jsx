const Card = ({ title, subtitle, headerRight, children, className = '', noBodyPadding = false }) => {
  return (
    <section className={`card ${className}`}>
      {(title || headerRight) && (
        <header className="card-header">
          <div>
            {title && <h3 className="card-title">{title}</h3>}
            {subtitle && <p className="card-subtitle">{subtitle}</p>}
          </div>
          {headerRight}
        </header>
      )}
      {noBodyPadding ? children : <div className="card-body">{children}</div>}
    </section>
  );
};

export default Card;

