import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  ArrowDownToLine,
  ArrowUpFromLine,
  Truck,
  FileBarChart2,
  Bell,
  Sparkles,
  Settings,
  LogOut,
  Boxes,
} from 'lucide-react';
import SmartStockLogo from '../landing/SmartStockLogo';
import { NAV_ITEMS } from '../../utils/constants';
import { getInitials } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';

const ICON_MAP = {
  LayoutDashboard,
  Package,
  Tags,
  ArrowDownToLine,
  ArrowUpFromLine,
  Truck,
  FileBarChart2,
  Bell,
  Sparkles,
  Settings,
};

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();

  const grouped = NAV_ITEMS.reduce((acc, item) => {
    if (!acc[item.section]) acc[item.section] = [];
    acc[item.section].push(item);
    return acc;
  }, {});

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <Link to="/dashboard" onClick={onClose} aria-label="SmartStock AI Dashboard">
            <SmartStockLogo />
          </Link>
        </div>

        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          {Object.entries(grouped).map(([section, items]) => (
            <div key={section}>
              <div className="nav-section-label">{section}</div>
              {items.map((item) => {
                const Icon = ICON_MAP[item.icon] || Boxes;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/dashboard'}
                    onClick={onClose}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user" style={{ marginBottom: '0.7rem' }}>
            <div className="user-avatar">{getInitials(user?.name)}</div>
            <div className="user-meta">
              <strong>{user?.name || 'Operator'}</strong>
              <span>{user?.companyName || user?.role || 'operator'}</span>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={() => {
              onClose();
              logout();
            }}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
