import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Search, Bell, Building2, AlertTriangle, PackageX } from 'lucide-react';
import SmartStockLogo from '../landing/SmartStockLogo';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/formatters';

const Topbar = ({ onToggleSidebar, notifications = [], unreadCount = 0 }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/inventory?search=${encodeURIComponent(trimmed)}` : '/inventory');
  };

  return (
    <header className="topbar dash-topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="menu-toggle"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
        >
          <Menu size={18} />
        </button>

        <Link to="/dashboard" className="topbar-mobile-logo" aria-label="SmartStock AI">
          <SmartStockLogo dark showTag={false} />
        </Link>

        <form className="topbar-search" onSubmit={handleSearch} role="search">
          <Search size={16} className="topbar-search-icon" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products, SKU, or suppliers..."
            aria-label="Search inventory"
          />
        </form>
      </div>

      <div className="topbar-right">
        <div className="topbar-company" title="Active Company">
          <Building2 size={14} />
          <span className="truncate">
            {user?.companyName || user?.department || 'Industrial Workspace'}
          </span>
        </div>

        <div className="notif-anchor" ref={notifRef}>
          <button
            type="button"
            className="topbar-icon-btn"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Stock notifications"
            aria-expanded={notifOpen}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>

          {notifOpen && (
            <div className="notif-dropdown" role="menu">
              <div className="notif-dropdown-header">
                <strong>Stock Alerts</strong>
                <span>{unreadCount} unread</span>
              </div>
              <div className="notif-dropdown-body">
                {notifications.length === 0 ? (
                  <p className="notif-empty">All inventory levels are currently healthy.</p>
                ) : (
                  notifications.slice(0, 6).map((alert) => {
                    const isOut = alert.type === 'OUT_OF_STOCK';
                    return (
                      <Link
                        key={alert._id}
                        to="/notifications"
                        className="notif-item"
                        style={!alert.isRead ? { background: '#f8fafc' } : undefined}
                        onClick={() => setNotifOpen(false)}
                      >
                        <span className={`notif-item-icon ${isOut ? 'crit' : 'warn'}`}>
                          {isOut ? <PackageX size={14} /> : <AlertTriangle size={14} />}
                        </span>
                        <div className="notif-item-text">
                          <strong>{alert.product?.name || alert.title}</strong>
                          <span>
                            {alert.currentQuantity}/{alert.minStockLevel}{' '}
                            {alert.product?.unit || 'pcs'} · Reorder +{alert.suggestedReorderQty}
                          </span>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
              <Link
                to="/notifications"
                className="notif-dropdown-footer"
                onClick={() => setNotifOpen(false)}
              >
                View All Notifications →
              </Link>
            </div>
          )}
        </div>

        <Link to="/settings" className="topbar-profile">
          <span className="topbar-avatar">{getInitials(user?.name)}</span>
          <span className="topbar-profile-meta">
            <strong>{user?.name || 'User'}</strong>
            <span>{user?.role || 'operator'}</span>
          </span>
        </Link>
      </div>
    </header>
  );
};

export default Topbar;
