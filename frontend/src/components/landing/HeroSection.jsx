import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Activity, CheckCircle2, Layers } from 'lucide-react';
import './HeroSection.css';

const PREVIEW_ROWS = [
  { name: 'Hydraulic Relief Valve 3/4"', sku: 'HYD-1042 · Bin A-02', qty: '8 / 15', status: 'low', label: 'Low Stock' },
  { name: 'Proximity Sensor M12', sku: 'ELC-2091 · Bin B-01', qty: '42 / 20', status: 'ok', label: 'Healthy' },
  { name: 'Ball Bearing 6205-2RS', sku: 'BRG-3310 · Bin C-04', qty: '0 / 30', status: 'crit', label: 'Critical' },
  { name: '24V Solid State Relay', sku: 'ELC-2204 · Bin B-03', qty: '6 / 12', status: 'low', label: 'Low Stock' },
];

const SECTORS = [
  'Manufacturing Plants',
  'Heavy Equipment',
  'Automotive Supply',
  'Energy & Utilities',
  'Logistics Warehouses',
];

const HeroSection = () => {
  return (
    <section id="home" className="hero-section">
      <div className="hero-grid-bg" aria-hidden="true" />

      <div className="lp-container">
        <div className="hero-inner">
          <div className="lp-animate-in">
            <span className="lp-eyebrow lp-eyebrow-dark">
              <span className="hero-live-dot" aria-hidden="true" />
              Industrial Inventory Control Platform
            </span>

            <h1 className="hero-title">
              Smart Inventory Management{' '}
              <span className="hero-title-accent">Powered by AI</span>
            </h1>

            <p className="hero-description">
              SmartStock AI helps industrial teams manage finished products, raw materials,
              suppliers, stock availability, and auditable inventory records from one unified
              platform — backed by an intelligent AI assistant that flags risks before production
              slows down.
            </p>

            <div className="hero-actions">
              <Link to="/register" className="lp-btn lp-btn-primary">
                Get Started
                <ArrowRight size={17} />
              </Link>
              <a href="#features" className="lp-btn lp-btn-outline-light">
                <Layers size={16} />
                Explore Features
              </a>
            </div>

            <div className="hero-metrics">
              <div className="hero-metric">
                <strong>99.4%</strong>
                <span>Stock record accuracy</span>
              </div>
              <div className="hero-metric">
                <strong>24/7</strong>
                <span>AI threshold monitoring</span>
              </div>
              <div className="hero-metric">
                <strong>3.2×</strong>
                <span>Faster reorder decisions</span>
              </div>
            </div>
          </div>

          <div className="hero-visual lp-animate-in lp-delay-2" aria-label="SmartStock AI Dashboard Preview">
            <div className="hero-panel">
              <div className="hero-panel-bar">
                <div className="hero-window-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </div>
                <span className="hero-panel-label">
                  <Activity size={13} color="#38bdf8" />
                  warehouse-alpha · live telemetry
                </span>
              </div>

              <div className="hero-panel-body">
                <div className="hero-kpi-strip">
                  <div className="hero-kpi-tile">
                    <span>Tracked SKUs</span>
                    <strong>1,482</strong>
                  </div>
                  <div className="hero-kpi-tile">
                    <span>Inventory Value</span>
                    <strong>$842.6k</strong>
                  </div>
                  <div className="hero-kpi-tile warn">
                    <span>Reorder Alerts</span>
                    <strong>11 SKUs</strong>
                  </div>
                </div>

                <div className="hero-stock-list">
                  {PREVIEW_ROWS.map((row) => (
                    <div key={row.sku} className="hero-stock-row">
                      <div className="hero-stock-name">
                        <strong>{row.name}</strong>
                        <small>{row.sku}</small>
                      </div>
                      <div className="hero-stock-qty">{row.qty}</div>
                      <span className={`hero-pill ${row.status}`}>{row.label}</span>
                    </div>
                  ))}
                </div>

                <div className="hero-ai-bar">
                  <div className="hero-ai-icon">
                    <Sparkles size={15} />
                  </div>
                  <p>
                    <strong>AI Recommendation:</strong> Order <strong>60 pcs</strong> of{' '}
                    <code>BRG-3310</code> from Nordic Precision Parts today (10-day lead time) to
                    prevent Line-2 assembly downtime.
                  </p>
                </div>
              </div>
            </div>

            <div className="hero-float-card">
              <div className="hero-float-icon">
                <CheckCircle2 size={18} />
              </div>
              <div>
                <strong>Audit Trail Synced</strong>
                <span>42 stock movements verified today</span>
              </div>
            </div>
          </div>
        </div>

        <div className="hero-sectors lp-animate-in lp-delay-3">
          <span className="hero-sectors-label">Built for industrial operations</span>
          <div className="hero-sectors-list">
            {SECTORS.map((sector) => (
              <span key={sector}>{sector}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;

