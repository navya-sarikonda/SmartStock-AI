import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  AlertTriangle,
  PackageX,
  CheckCheck,
  Check,
  ArrowDownToLine,
  RefreshCw,
} from 'lucide-react';
import { notificationService } from '../services/notificationService';
import { notifyInventoryUpdated } from '../services/transactionService';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const FILTER_TABS = [
  { id: 'active', label: 'Active' },
  { id: 'unread', label: 'Unread' },
  { id: 'out_of_stock', label: 'Out of Stock' },
  { id: 'low_stock', label: 'Low Stock' },
  { id: 'resolved', label: 'Resolved' },
];

const NotificationsPage = () => {
  const { showToast } = useToast();
  const [filter, setFilter] = useState('active');
  const [notifications, setNotifications] = useState([]);
  const [stats, setStats] = useState({
    totalActive: 0,
    unreadCount: 0,
    outOfStockCount: 0,
    lowStockCount: 0,
    resolvedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationService.list(filter);
      setNotifications(res.data?.notifications || []);
      setStats(
        res.data?.stats || {
          totalActive: 0,
          unreadCount: 0,
          outOfStockCount: 0,
          lowStockCount: 0,
          resolvedCount: 0,
        }
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [filter, showToast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    setBusyId(id);
    try {
      await notificationService.markAsRead(id);
      showToast('Notification marked as read.', 'success');
      notifyInventoryUpdated();
      loadNotifications();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    setBusyId('all');
    try {
      await notificationService.markAllAsRead();
      showToast('All active notifications marked as read.', 'success');
      notifyInventoryUpdated();
      loadNotifications();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex-col gap-4">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h2>Notifications &amp; Low Stock Alerts</h2>
          <p>
            Real-time alerts generated directly from MongoDB inventory records with reorder
            suggestions.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleMarkAllRead}
            disabled={stats.unreadCount === 0 || busyId === 'all'}
          >
            <CheckCheck size={15} />
            Mark All Read
          </Button>
          <Button variant="primary" size="sm" onClick={loadNotifications}>
            <RefreshCw size={14} />
            Sync Alerts
          </Button>
        </div>
      </div>

      <div className="product-summary-strip">
        <div className="product-summary-tile">
          <span>Active Alerts</span>
          <strong>{stats.totalActive}</strong>
        </div>
        <div className="product-summary-tile">
          <span>Unread</span>
          <strong style={{ color: '#2563eb' }}>{stats.unreadCount}</strong>
        </div>
        <div className="product-summary-tile">
          <span>Low Stock</span>
          <strong style={{ color: '#d97706' }}>{stats.lowStockCount}</strong>
        </div>
        <div className="product-summary-tile">
          <span>Out of Stock</span>
          <strong className="text-danger">{stats.outOfStockCount}</strong>
        </div>
      </div>

      <Card noBodyPadding>
        <div className="toolbar">
          <div className="flex gap-2 flex-wrap" role="tablist">
            {FILTER_TABS.map((tab) => (
              <Button
                key={tab.id}
                size="sm"
                variant={filter === tab.id ? 'primary' : 'secondary'}
                onClick={() => setFilter(tab.id)}
              >
                {tab.label}
              </Button>
            ))}
          </div>
          <span className="text-muted" style={{ fontSize: '0.8rem' }}>
            {notifications.length} record(s)
          </span>
        </div>

        {loading ? (
          <LoadingSpinner label="Checking live inventory alerts..." />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={
              filter === 'resolved' ? 'No resolved alerts yet' : 'No stock alerts in this view'
            }
            description={
              filter === 'active'
                ? 'All tracked products are currently above their minimum stock thresholds.'
                : 'Try switching filter tabs to review other inventory alerts.'
            }
          />
        ) : (
          <div className="notif-page-list">
            {notifications.map((alert) => {
              const prod = alert.product;
              const unit = prod?.unit || 'pcs';
              const unitCost = Number(prod?.purchasePrice ?? prod?.unitCost ?? 0);
              const reorderCost = unitCost * Number(alert.suggestedReorderQty || 0);
              const isCritical = alert.type === 'OUT_OF_STOCK';

              return (
                <article
                  key={alert._id}
                  className={`notif-card ${alert.resolved ? 'resolved' : isCritical ? 'crit' : 'warn'} ${
                    !alert.isRead && !alert.resolved ? 'unread' : ''
                  }`}
                >
                  <div className="notif-card-main">
                    <div className={`notif-item-icon ${isCritical ? 'crit' : 'warn'}`}>
                      {isCritical ? <PackageX size={16} /> : <AlertTriangle size={16} />}
                    </div>

                    <div className="notif-card-body">
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong style={{ fontSize: '0.96rem', color: '#0f172a' }}>
                          {prod?.name || alert.title}
                        </strong>
                        <span className="mono text-muted">{prod?.sku || ''}</span>
                        {alert.resolved ? (
                          <Badge variant="success">Resolved</Badge>
                        ) : (
                          <Badge variant={isCritical ? 'danger' : 'warning'} dot>
                            {isCritical ? 'Out of Stock' : 'Low Stock'}
                          </Badge>
                        )}
                        {!alert.isRead && !alert.resolved && <Badge variant="primary">Unread</Badge>}
                      </div>

                      <p className="notif-card-msg">{alert.message}</p>

                      <div className="notif-card-metrics">
                        <span>
                          Current Qty:{' '}
                          <strong className={`mono ${isCritical ? 'text-danger' : ''}`}>
                            {alert.currentQuantity} {unit}
                          </strong>
                        </span>
                        <span>
                          Min Level:{' '}
                          <strong className="mono">
                            {alert.minStockLevel} {unit}
                          </strong>
                        </span>
                        {!alert.resolved && (
                          <>
                            <span>
                              Suggested Reorder:{' '}
                              <strong className="mono" style={{ color: '#2563eb' }}>
                                +{alert.suggestedReorderQty} {unit}
                              </strong>
                            </span>
                            {unitCost > 0 && (
                              <span>
                                Est. Cost: <strong className="mono">{formatCurrency(reorderCost)}</strong>
                              </span>
                            )}
                          </>
                        )}
                        {prod?.supplier && (
                          <span>
                            Supplier:{' '}
                            <strong>
                              {prod.supplier.companyName || prod.supplier.name}
                              {prod.supplier.leadTimeDays
                                ? ` (${prod.supplier.leadTimeDays}d lead)`
                                : ''}
                            </strong>
                          </span>
                        )}
                        <span className="text-muted">
                          Updated: {formatDateTime(alert.updatedAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {!alert.resolved && (
                    <div className="notif-card-actions">
                      <Link to="/stock-in">
                        <Button size="sm" variant="primary">
                          <ArrowDownToLine size={14} />
                          Restock
                        </Button>
                      </Link>
                      {!alert.isRead && (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busyId === alert._id}
                          onClick={() => handleMarkRead(alert._id)}
                        >
                          <Check size={14} />
                          Mark Read
                        </Button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};

export default NotificationsPage;

