import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import { notificationService } from '../services/notificationService';

const MainLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation();

  const refreshAlerts = useCallback(() => {
    notificationService
      .list('active')
      .then((res) => {
        setNotifications(res.data?.notifications || []);
        setUnreadCount(res.data?.stats?.unreadCount || 0);
      })
      .catch(() => {
        setNotifications([]);
        setUnreadCount(0);
      });
  }, []);

  useEffect(() => {
    refreshAlerts();
  }, [location.pathname, refreshAlerts]);

  useEffect(() => {
    window.addEventListener('smartstock:inventory-updated', refreshAlerts);
    return () => window.removeEventListener('smartstock:inventory-updated', refreshAlerts);
  }, [refreshAlerts]);

  return (
    <div className="app-shell">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-area">
        <Topbar
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          notifications={notifications}
          unreadCount={unreadCount}
        />
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
