import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ArrowRight } from 'lucide-react';
import SmartStockLogo from './SmartStockLogo';
import { useAuth } from '../../context/AuthContext';
import './LandingNavbar.css';

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Features', href: '#features' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

const LandingNavbar = () => {
  const { isAuthenticated } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const closeMenu = () => setMobileOpen(false);

  return (
    <header className={`lp-navbar ${scrolled ? 'scrolled' : ''}`}>
      <div className="lp-container lp-navbar-inner">
        <a href="#home" aria-label="SmartStock AI Home" onClick={closeMenu}>
          <SmartStockLogo />
        </a>

        <nav aria-label="Primary navigation">
          <ul className="lp-nav-links">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="lp-nav-link">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="lp-nav-actions">
          {isAuthenticated ? (
            <Link to="/dashboard" className="lp-btn lp-btn-primary lp-btn-sm">
              Open Dashboard
              <ArrowRight size={15} />
            </Link>
          ) : (
            <>
              <Link to="/login" className="lp-nav-login">
                Login
              </Link>
              <Link to="/register" className="lp-btn lp-btn-primary lp-btn-sm">
                Get Started
                <ArrowRight size={15} />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="lp-mobile-toggle"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <div className={`lp-mobile-drawer ${mobileOpen ? 'open' : ''}`}>
        <div className="lp-mobile-links">
          {NAV_LINKS.map((item) => (
            <a key={item.href} href={item.href} onClick={closeMenu}>
              {item.label}
            </a>
          ))}
        </div>
        <div className="lp-mobile-actions">
          {isAuthenticated ? (
            <Link
              to="/dashboard"
              className="lp-btn lp-btn-primary lp-btn-sm"
              style={{ gridColumn: '1 / -1' }}
              onClick={closeMenu}
            >
              Open Dashboard
              <ArrowRight size={15} />
            </Link>
          ) : (
            <>
              <Link to="/login" className="lp-btn lp-btn-outline-light lp-btn-sm" onClick={closeMenu}>
                Login
              </Link>
              <Link to="/register" className="lp-btn lp-btn-primary lp-btn-sm" onClick={closeMenu}>
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default LandingNavbar;

