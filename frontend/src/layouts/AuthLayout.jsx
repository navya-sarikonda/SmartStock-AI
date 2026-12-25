import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react';
import SmartStockLogo from '../components/landing/SmartStockLogo';

const AuthLayout = () => {
  const location = useLocation();
  const isWide = location.pathname === '/register';

  return (
    <div className="auth-shell">
      <aside className="auth-brand-panel">
        <div className="auth-brand-grid" aria-hidden="true" />

        <div className="auth-brand-top">
          <Link to="/" aria-label="SmartStock AI Home">
            <SmartStockLogo />
          </Link>
          <Link to="/" className="auth-back-link">
            <ArrowLeft size={14} />
            Back to Home
          </Link>
        </div>

        <div className="auth-brand-body">
          <span className="auth-brand-badge">Secure Industrial Portal</span>
          <h1>Control every SKU, supplier, and reorder decision.</h1>
          <p>
            Sign in to access your real-time warehouse workspace powered by MongoDB Atlas and our
            embedded OpenAI inventory assistant.
          </p>

          <div className="auth-security-list">
            <div className="auth-security-item">
              <div className="auth-security-icon">
                <LockKeyhole size={16} />
              </div>
              <div>
                <strong>Bcrypt Hashed Credentials</strong>
                <span>Passwords are salted and hashed (12 rounds) — never stored in plaintext.</span>
              </div>
            </div>
            <div className="auth-security-item">
              <div className="auth-security-icon">
                <ShieldCheck size={16} />
              </div>
              <div>
                <strong>Protected JWT Sessions</strong>
                <span>Signed tokens with role-based access control and rate-limited auth routes.</span>
              </div>
            </div>
            <div className="auth-security-item">
              <div className="auth-security-icon">
                <Sparkles size={16} />
              </div>
              <div>
                <strong>AI-Assisted Stock Intelligence</strong>
                <span>Instant low-stock alerts, reorder calculations, and supplier visibility.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-brand-footer">
          <span>SmartStock AI Industrial Platform</span>
          <span>TLS · JWT · Bcrypt</span>
        </div>
      </aside>

      <main className="auth-form-stage">
        <div className="auth-mobile-header">
          <Link to="/">
            <SmartStockLogo dark showTag={false} />
          </Link>
          <Link to="/" className="auth-link" style={{ fontSize: '0.84rem' }}>
            ← Home
          </Link>
        </div>

        <section className={`auth-surface ${isWide ? 'auth-surface-wide' : ''}`}>
          <Outlet />
        </section>
      </main>
    </div>
  );
};

export default AuthLayout;
