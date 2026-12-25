import { Database, ScanLine, ShieldAlert, BrainCircuit } from 'lucide-react';
import './HowItWorksSection.css';

const STEPS = [
  {
    number: '01',
    icon: Database,
    title: 'Register Catalog & Suppliers',
    description:
      'Set up categories, industrial SKUs, raw materials, unit costs, warehouse bin locations, and supplier lead times in minutes.',
  },
  {
    number: '02',
    icon: ScanLine,
    title: 'Record Stock Movements',
    description:
      'Log every inbound receipt, production dispatch, transfer, and cycle count adjustment with reference codes and operator attribution.',
  },
  {
    number: '03',
    icon: ShieldAlert,
    title: 'Detect Risks Automatically',
    description:
      'SmartStock AI evaluates quantities against minimum thresholds and flags low-stock and out-of-stock SKUs in real time.',
  },
  {
    number: '04',
    icon: BrainCircuit,
    title: 'Act on AI Insights',
    description:
      'Query the embedded AI assistant to prioritize purchase orders, compute reorder quantities, and brief management with live data.',
  },
];

const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="lp-section lp-section-alt">
      <div className="lp-container">
        <div className="lp-section-header">
          <span className="lp-eyebrow">Workflow</span>
          <h2 className="lp-section-title">How SmartStock AI works</h2>
          <p className="lp-section-subtitle">
            From warehouse onboarding to AI-assisted procurement — a streamlined operational loop
            designed for plant managers and floor operators alike.
          </p>
        </div>

        <div className="how-steps">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <article key={step.number} className="how-step-card">
                <div className="how-step-head">
                  <div className="how-step-icon">
                    <Icon size={20} />
                  </div>
                  <span className="how-step-number">Step {step.number}</span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;

