import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Layers,
  AlertTriangle,
  PackageX,
  Truck,
  DollarSign,
  RefreshCw,
  ArrowDownToLine,
  ArrowUpFromLine,
} from 'lucide-react';
import { dashboardService } from '../services/dashboardService';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/dashboard/StatCard';
import MonthlyStockChart from '../components/dashboard/MonthlyStockChart';
import CategoryDistributionChart from '../components/dashboard/CategoryDistributionChart';
import InventoryOverviewChart from '../components/dashboard/InventoryOverviewChart';
import RecentActivitiesPanel from '../components/dashboard/RecentActivitiesPanel';
import LowStockPanel from '../components/dashboard/LowStockPanel';
import RecentlyAddedPanel from '../components/dashboard/RecentlyAddedPanel';
import RecentTransactionsPanel from '../components/dashboard/RecentTransactionsPanel';
import Button from '../components/common/Button';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { formatCurrency, formatNumber } from '../utils/formatters';

const DashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardService.getOverview();
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    window.addEventListener('smartstock:inventory-updated', fetchOverview);
    return () => window.removeEventListener('smartstock:inventory-updated', fetchOverview);
  }, [fetchOverview]);

  if (loading) return <LoadingSpinner label="Loading live warehouse analytics..." />;

  const kpis = data?.kpis || {
    totalProducts: 0,
    totalCategories: 0,
    totalSuppliers: 0,
    activeSuppliers: 0,
    totalUnits: 0,
    totalInventoryValue: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    healthyStockCount: 0,
  };

  return (
    <div className="flex-col gap-4">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h2>Inventory Dashboard</h2>
          <p>
            Welcome back, <strong>{user?.name || 'Operator'}</strong>
            {user?.companyName ? ` · ${user.companyName}` : ''} — live analytics from MongoDB Atlas.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link to="/stock-in">
            <Button variant="secondary" size="sm">
              <ArrowDownToLine size={15} />
              Stock In
            </Button>
          </Link>
          <Link to="/stock-out">
            <Button variant="secondary" size="sm">
              <ArrowUpFromLine size={15} />
              Stock Out
            </Button>
          </Link>
          <Button variant="primary" size="sm" onClick={fetchOverview}>
            <RefreshCw size={14} />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="alert-banner alert-danger" role="alert">
          {error}
        </div>
      )}

      {/* 6 Dynamic Overview Cards */}
      <div className="grid-kpi-6">
        <StatCard
          label="Total Products"
          value={formatNumber(kpis.totalProducts)}
          hint={`Across ${formatNumber(kpis.totalCategories)} categories`}
          icon={Package}
          tone="blue"
        />
        <StatCard
          label="Total Stock Quantity"
          value={formatNumber(kpis.totalUnits)}
          hint={`${formatNumber(kpis.healthyStockCount)} healthy SKUs`}
          icon={Layers}
          tone="sky"
        />
        <StatCard
          label="Low Stock Products"
          value={formatNumber(kpis.lowStockCount)}
          hint="At or below min threshold"
          icon={AlertTriangle}
          tone="amber"
        />
        <StatCard
          label="Out of Stock Products"
          value={formatNumber(kpis.outOfStockCount)}
          hint="Requires urgent restocking"
          icon={PackageX}
          tone="red"
        />
        <StatCard
          label="Total Suppliers"
          value={formatNumber(kpis.totalSuppliers)}
          hint={`${formatNumber(kpis.activeSuppliers)} currently active`}
          icon={Truck}
          tone="slate"
        />
        <StatCard
          label="Total Inventory Value"
          value={formatCurrency(kpis.totalInventoryValue)}
          hint="Live on-hand valuation"
          icon={DollarSign}
          tone="emerald"
        />
      </div>

      {/* Recharts Visual Analytics */}
      <div className="dash-charts-top">
        <MonthlyStockChart data={data?.monthlyStockFlow || []} />
        <CategoryDistributionChart data={data?.categoryBreakdown || []} />
      </div>

      <div className="grid-2">
        <InventoryOverviewChart data={data?.inventoryOverview || []} />
        <RecentActivitiesPanel movements={data?.recentMovements || []} />
      </div>

      {/* Live Operational Tables */}
      <div className="grid-2">
        <LowStockPanel items={data?.lowStockProducts || []} />
        <RecentlyAddedPanel products={data?.recentlyAddedProducts || []} />
      </div>

      <RecentTransactionsPanel transactions={data?.recentTransactions || []} />
    </div>
  );
};

export default DashboardPage;
