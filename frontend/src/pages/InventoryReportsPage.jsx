import { useCallback, useEffect, useState } from 'react';
import {
  Package,
  AlertTriangle,
  PackageX,
  ArrowDownToLine,
  ArrowUpFromLine,
  Layers,
  Truck,
  CalendarRange,
  FileDown,
  FileSpreadsheet,
  Printer,
  RefreshCw,
  ArrowUpDown,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { reportService } from '../services/reportService';
import { productService } from '../services/productService';
import { useInventory } from '../context/InventoryContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useDebounce from '../hooks/useDebounce';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import SearchBar from '../components/common/SearchBar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import {
  exportReportToExcel,
  exportReportToPDF,
  formatReportCell,
  printCurrentReport,
} from '../utils/reportExports';
import { formatDateTime } from '../utils/formatters';

const REPORT_TABS = [
  { id: 'current-stock', label: 'Current Stock', icon: Package },
  { id: 'low-stock', label: 'Low Stock', icon: AlertTriangle },
  { id: 'out-of-stock', label: 'Out of Stock', icon: PackageX },
  { id: 'stock-in', label: 'Stock In', icon: ArrowDownToLine },
  { id: 'stock-out', label: 'Stock Out', icon: ArrowUpFromLine },
  { id: 'product-wise', label: 'Product-wise', icon: Layers },
  { id: 'supplier-wise', label: 'Supplier-wise', icon: Truck },
  { id: 'monthly', label: 'Monthly Inventory', icon: CalendarRange },
];

const InventoryReportsPage = () => {
  const { user } = useAuth();
  const { categories, refreshMetadata } = useInventory();
  const { showToast } = useToast();

  const [reportType, setReportType] = useState('current-stock');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [productId, setProductId] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');

  const [productsList, setProductsList] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    refreshMetadata();
    productService
      .list({ limit: 100, sort: 'name' })
      .then((res) => setProductsList(res.data || []))
      .catch(() => setProductsList([]));
  }, [refreshMetadata]);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reportService.generate({
        type: reportType,
        startDate,
        endDate,
        categoryId,
        productId,
        search: debouncedSearch,
        sortBy,
        sortOrder,
      });
      setReport(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [reportType, startDate, endDate, categoryId, productId, debouncedSearch, sortBy, sortOrder, showToast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleSortColumn = (colKey) => {
    if (sortBy === colKey) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(colKey);
      setSortOrder('asc');
    }
  };

  const handleResetFilters = () => {
    setStartDate('');
    setEndDate('');
    setCategoryId('');
    setProductId('');
    setSearch('');
    setSortBy('');
    setSortOrder('desc');
  };

  const companyName = user?.companyName || 'SmartStock AI';
  const showDateFilter = ['stock-in', 'stock-out', 'product-wise', 'supplier-wise', 'monthly'].includes(
    reportType
  );
  const showProductFilters = reportType !== 'supplier-wise';

  return (
    <div className="flex-col gap-4">
      <div className="print-only-header">
        <h2>SmartStock AI — {report?.title || 'Inventory Report'}</h2>
        <p>
          {companyName} · Generated: {formatDateTime(report?.generatedAt || new Date())}
        </p>
      </div>

      <div className="page-header no-print" style={{ marginBottom: 4 }}>
        <div>
          <h2>Inventory Reports</h2>
          <p>Real-time MongoDB Atlas aggregations with PDF, Excel, and print-ready exports.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            disabled={!report || report.rows.length === 0}
            onClick={() => {
              exportReportToPDF(report, companyName);
              showToast('PDF report downloaded.', 'success');
            }}
          >
            <FileDown size={15} />
            Export PDF
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!report || report.rows.length === 0}
            onClick={() => {
              exportReportToExcel(report, companyName);
              showToast('Excel workbook downloaded.', 'success');
            }}
          >
            <FileSpreadsheet size={15} />
            Export Excel
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!report}
            onClick={printCurrentReport}
          >
            <Printer size={15} />
            Print
          </Button>
          <Button variant="primary" size="sm" onClick={loadReport}>
            <RefreshCw size={14} />
            Refresh
          </Button>
        </div>
      </div>

      {/* 8 Report Type Selector Tabs */}
      <div className="report-tabs-grid" role="tablist" aria-label="Report types">
        {REPORT_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={reportType === tab.id}
              className={`report-tab-btn ${reportType === tab.id ? 'active' : ''}`}
              onClick={() => {
                setReportType(tab.id);
                setSortBy('');
              }}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filters Bar */}
      <Card className="no-print">
        <div className="report-filters-bar">
          <div className="form-group">
            <label className="form-label">Search</label>
            <SearchBar value={search} onChange={setSearch} placeholder="Filter rows..." />
          </div>

          {showDateFilter && (
            <>
              <Input
                label="Start Date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <Input
                label="End Date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </>
          )}

          {showProductFilters && (
            <>
              <Select
                label="Category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                options={[
                  { value: '', label: 'All Categories' },
                  ...categories.map((c) => ({ value: c._id, label: c.name })),
                ]}
              />
              <Select
                label="Product"
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                options={[
                  { value: '', label: 'All Products' },
                  ...productsList.map((p) => ({ value: p._id, label: `${p.sku} — ${p.name}` })),
                ]}
              />
            </>
          )}

          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={handleResetFilters}>
              Clear Filters
            </Button>
          </div>
        </div>
      </Card>

      {loading ? (
        <LoadingSpinner label="Running live MongoDB aggregation..." />
      ) : !report ? (
        <Card>
          <EmptyState title="Report unavailable" description="Could not load report data." />
        </Card>
      ) : (
        <>
          {/* Summary Statistics */}
          <div className="product-summary-strip">
            {report.summary.map((item) => (
              <div key={item.label} className="product-summary-tile">
                <span>{item.label}</span>
                <strong>{formatReportCell(item.value, item.type)}</strong>
              </div>
            ))}
          </div>

          {/* Chart Visualization */}
          {report.chart?.data?.length > 0 && (
            <Card title={report.chart.title} subtitle={`Visual breakdown — ${report.title}`}>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={report.chart.data}
                    margin={{ top: 8, right: 16, left: -6, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey={report.chart.xKey}
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 10,
                        border: '1px solid #e2e8f0',
                        fontSize: 12,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                    {report.chart.series.map((series) => (
                      <Bar
                        key={series.key}
                        dataKey={series.key}
                        name={series.name}
                        fill={series.color}
                        radius={[5, 5, 0, 0]}
                        maxBarSize={36}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          {/* Sortable Data Table */}
          <Card
            title={report.title}
            subtitle={`${report.rows.length} record(s) · Click column headers to sort`}
            noBodyPadding
          >
            {report.rows.length === 0 ? (
              <EmptyState
                title="No matching records"
                description="Try adjusting your date range, category, product, or search filters."
              />
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      {report.columns.map((col) => (
                        <th
                          key={col.key}
                          className={`report-sort-th ${col.align === 'right' ? 'text-right' : ''}`}
                          onClick={() => handleSortColumn(col.key)}
                        >
                          <span className="inline-flex" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            {col.label}
                            <ArrowUpDown size={11} style={{ opacity: sortBy === col.key ? 1 : 0.35 }} />
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {report.rows.map((row, idx) => (
                      <tr key={row.sku || row.code || row.period || idx}>
                        {report.columns.map((col) => (
                          <td
                            key={col.key}
                            className={`${col.align === 'right' ? 'text-right mono' : ''} ${
                              col.key === 'sku' || col.key === 'code' ? 'mono fw-semibold' : ''
                            }`}
                          >
                            {formatReportCell(row[col.key], col.type)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
};

export default InventoryReportsPage;
