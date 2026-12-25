import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Clock, ArrowRight } from 'lucide-react';
import SmartStockLogo from './SmartStockLogo';
import './LandingFooter.css';

const LandingFooter = () => {
  const year = new Date().getFullYear();

  return (
    <>
      <section className="lp-section lp-section-alt" style={{ paddingTop: '3.5rem', paddingBottom: '4.5rem' }}>
        <div className="lp-container">
          <div className="lp-cta-band">
            <div>
              <h2>Ready to modernize your warehouse inventory?</h2>
              <p>
                Create your SmartStock AI workspace to track stock in real time, monitor suppliers,
                and unlock AI-powered replenishment recommendations.
              </p>
            </div>
            <div className="lp-cta-actions">
              <Link to="/register" className="lp-btn lp-btn-primary">
                Get Started
                <ArrowRight size={16} />
              </Link>
              <Link to="/login" className="lp-btn lp-btn-outline-light">
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer id="contact" className="lp-footer">
        <div className="lp-container">
          <div className="lp-footer-grid">
            <div className="lp-footer-brand">
              <SmartStockLogo />
              <p>
                Industrial inventory management powered by AI. Built to help manufacturing plants,
                warehouses, and supply teams track stock accurately and prevent downtime.
              </p>
            </div>

            <div className="lp-footer-col">
              <h4>Navigation</h4>
              <ul className="lp-footer-links">
                <li>
                  <a href="#home">Home</a>
                </li>
                <li>
                  <a href="#features">Features</a>
                </li>
                <li>
                  <a href="#how-it-works">How It Works</a>
                </li>
                <li>
                  <a href="#about">About</a>
                </li>
              </ul>
            </div>

            <div className="lp-footer-col">
              <h4>Platform</h4>
              <ul className="lp-footer-links">
                <li>
                  <Link to="/login">Login</Link>
                </li>
                <li>
                  <Link to="/register">Get Started</Link>
                </li>
                <li>
                  <Link to="/dashboard">Operations Dashboard</Link>
                </li>
                <li>
                  <Link to="/ai-assistant">AI Inventory Assistant</Link>
                </li>
              </ul>
            </div>

            <div className="lp-footer-col">
              <h4>Contact</h4>
              <div className="lp-footer-links">
                <div className="lp-contact-item">
                  <Mail size={15} />
                  <span>support@smartstock.ai</span>
                </div>
                <div className="lp-contact-item">
                  <Phone size={15} />
                  <span>+1 (800) 555-0194</span>
                </div>
                <div className="lp-contact-item">
                  <MapPin size={15} />
                  <span>420 Industrial Park Way, Suite 300, Austin, TX</span>
                </div>
                <div className="lp-contact-item">
                  <Clock size={15} />
                  <span>Mon – Fri · 08:00 – 18:00 CST</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lp-footer-bottom">
            <span>© {year} SmartStock AI. All rights reserved.</span>
            <div className="lp-footer-bottom-links">
              <a href="#about">Platform Overview</a>
              <a href="#contact">Support</a>
              <Link to="/login">Console Login</Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
};

export default LandingFooter;

