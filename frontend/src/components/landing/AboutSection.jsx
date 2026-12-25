import { Link } from 'react-router-dom';
import { ShieldCheck, Cpu, LineChart, ArrowRight } from 'lucide-react';
import './AboutSection.css';

const PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Built for Traceability & Accountability',
    description:
      'Role-based access controls separate Admin, Manager, and Operator permissions while every inventory change is logged with user attribution.',
  },
  {
    icon: Cpu,
    title: 'Grounded AI, Not Generic Chat',
    description:
      'Our OpenAI integration injects a live snapshot of your MongoDB Atlas stock levels and supplier lead times so every answer reflects reality.',
  },
  {
    icon: LineChart,
    title: 'Clean, Scalable MERN Architecture',
    description:
      'Modular React frontend and RESTful Express API engineered for maintainability, rapid onboarding, and dependable multi-warehouse expansion.',
  },
];

const STACK = ['React + Vite', 'Node.js', 'Express.js', 'MongoDB Atlas', 'OpenAI API', 'JWT Auth'];

const AboutSection = () => {
  return (
    <section id="about" className="lp-section">
      <div className="lp-container">
        <div className="about-grid">
          <div className="about-copy">
            <span className="lp-eyebrow">About SmartStock AI</span>
            <h2>Precision inventory intelligence built for modern industry</h2>
            <p>
              Traditional spreadsheets and disconnected ERP tabs make it difficult to keep raw
              materials, spare parts, and supplier timelines in sync. SmartStock AI brings stock
              records, low-stock monitoring, and conversational AI analysis into one fast,
              dependable control room.
            </p>

            <div className="about-pillars">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div key={pillar.title} className="about-pillar">
                    <div className="about-pillar-icon">
                      <Icon size={17} />
                    </div>
                    <div>
                      <strong>{pillar.title}</strong>
                      <span>{pillar.description}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <Link to="/register" className="lp-btn lp-btn-outline-dark">
              Launch Your Workspace
              <ArrowRight size={16} />
            </Link>
          </div>

          <aside className="about-panel" aria-label="Platform architecture highlights">
            <div className="about-panel-header">
              <h3>Platform Snapshot</h3>
              <span className="about-panel-badge">v1.0 Production Ready</span>
            </div>

            <div className="about-stat-grid">
              <div className="about-stat-box">
                <strong>6</strong>
                <span>Core inventory &amp; AI modules</span>
              </div>
              <div className="about-stat-box">
                <strong>3 Roles</strong>
                <span>Admin, Manager &amp; Operator RBAC</span>
              </div>
              <div className="about-stat-box">
                <strong>100%</strong>
                <span>Audited stock movement history</span>
              </div>
              <div className="about-stat-box">
                <strong>Cloud DB</strong>
                <span>MongoDB Atlas with Mongoose</span>
              </div>
            </div>

            <p style={{ fontSize: '0.86rem', lineHeight: 1.6, color: '#94a3b8' }}>
              Designed for manufacturing teams, maintenance departments, and industrial
              distributors who need clear stock visibility without heavyweight enterprise clutter.
            </p>

            <div className="about-stack-row">
              {STACK.map((item) => (
                <span key={item} className="about-stack-chip">
                  {item}
                </span>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;

