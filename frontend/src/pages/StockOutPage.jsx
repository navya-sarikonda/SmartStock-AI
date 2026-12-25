import { useCallback, useEffect, useState } from 'react';
import { ArrowUpFromLine, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { productService } from '../services/productService';
import { transactionService, notifyInventoryUpdated } from '../services/transactionService';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import DataTable from '../components/common/DataTable';
import Pagination from '../components/common/Pagination';
import { formatDateTime } from '../utils/formatters';

const DISPATCH_REASONS = [
  { value: 'Sold / Customer Order', label: 'Sold / Customer Order' },
  { value: 'Used in Production', label: 'Used in Production' },
  { value: 'Maintenance / Repair', label: 'Maintenance / Repair' },
  { value: 'Internal Dispatch', label: 'Internal Dispatch' },
  { value: 'Damaged / Defective', label: 'Damaged / Defective' },
  { value: 'Returned to Supplier', label: 'Returned to Supplier' },
];

const getLocalDateInputValue = () => new Date().toISOString().slice(0, 16);

const StockOutPage = () => {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [lowStockBanner, setLowStockBanner] = useState(null);
  const [lastSuccess, setLastSuccess] = useState('');
  const [errors, setErrors] = useState({});

  const [form, setForm] = useState({
    productId: '',
    quantity: 1,
    transactionDate: getLocalDateInputValue(),
    reason: DISPATCH_REASONS[0].value,
    referenceNumber: '',
    notes: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, txRes] = await Promise.all([
        productService.list({ limit: 100, sort: 'name' }),
        transactionService.list({ type: 'OUT', page, limit }),
      ]);
      const prodItems = prodRes.data || [];
      setProducts(prodItems);
      setTransactions(txRes.data || []);
      setMeta(txRes.meta || { page: 1, limit, total: (txRes.data || []).length, totalPages: 1 });
      setForm((prev) => ({
        ...prev,
        productId: prev.productId || prodItems[0]?._id || '',
      }));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, limit, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedProduct = products.find((p) => p._id === form.productId);
  const qtyNum = Number(form.quantity) || 0;
  const previewRemaining = selectedProduct ? selectedProduct.quantity - qtyNum : 0;
  const willExceedStock = selectedProduct ? qtyNum > selectedProduct.quantity : false;
  const willTriggerLow =
    selectedProduct && !willExceedStock && previewRemaining <= selectedProduct.minStockLevel;

  const validate = () => {
    const next = {};
    if (!form.productId) next.productId = 'Please select a product.';
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      next.quantity = 'Quantity dispatched must be greater than 0.';
    } else if (selectedProduct && qtyNum > selectedProduct.quantity) {
      next.quantity = `Cannot dispatch ${qtyNum} ${selectedProduct.unit}. Only ${selectedProduct.quantity} available.`;
    }
    if (!form.transactionDate) next.transactionDate = 'Transaction date is required.';
    if (!form.reason.trim()) next.reason = 'Reason is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLastSuccess('');
    setLowStockBanner(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await transactionService.recordStockOut({
        productId: form.productId,
        quantity: Number(form.quantity),
        transactionDate: form.transactionDate,
        reason: form.reason.trim(),
        referenceNumber: form.referenceNumber.trim(),
        notes: form.notes.trim(),
      });
      const tx = res.data.transaction;
      setLastSuccess(
        `Dispatched ${tx.quantity} ${res.data.product.unit} of ${res.data.product.sku} (${tx.previousStock} → ${tx.updatedStock}).`
      );
      if (res.data.lowStockAlert) {
        setLowStockBanner(res.data.lowStockAlert);
        showToast(res.data.lowStockAlert.message, 'warning', 6000);
      } else {
        showToast('Stock Out recorded successfully.', 'success');
      }
      notifyInventoryUpdated();
      setForm((prev) => ({
        ...prev,
        quantity: 1,
        transactionDate: getLocalDateInputValue(),
        referenceNumber: '',
        notes: '',
      }));
      setPage(1);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: 'transactionDate',
      label: 'Date & Time',
      render: (row) => (
        <span className="text-muted" style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
          {formatDateTime(row.transactionDate || row.createdAt)}
        </span>
      ),
    },
    {
      key: 'product',
      label: 'Product / SKU',
      render: (row) => (
        <div>
          <div className="fw-semibold">{row.product?.name || 'Removed SKU'}</div>
          <div className="mono text-muted">{row.product?.sku || '—'}</div>
        </div>
      ),
    },
    {
      key: 'quantity',
      label: 'Dispatched',
      align: 'right',
      render: (row) => (
        <span className="mono text-danger fw-semibold">
          -{row.quantity} {row.product?.unit || ''}
        </span>
      ),
    },
    {
      key: 'stockChange',
      label: 'Prev → Updated',
      align: 'right',
      render: (row) => (
        <span className="mono">
          {row.previousStock ?? row.previousQuantity} →{' '}
          <strong>{row.updatedStock ?? row.newQuantity}</strong>
        </span>
      ),
    },
    {
      key: 'reason',
      label: 'Reason',
      render: (row) => row.reason || '—',
    },
    {
      key: 'referenceNumber',
      label: 'Reference',
      render: (row) => (
        <span className="mono text-secondary">{row.referenceNumber || row.referenceCode || '—'}</span>
      ),
    },
    {
      key: 'alert',
      label: 'Alert',
      render: (row) =>
        row.lowStockTriggered ? (
          <Badge variant={(row.updatedStock ?? 0) <= 0 ? 'danger' : 'warning'} dot>
            {(row.updatedStock ?? 0) <= 0 ? 'Out of Stock' : 'Low Stock'}
          </Badge>
        ) : (
          <Badge variant="success">Normal</Badge>
        ),
    },
    {
      key: 'performedBy',
      label: 'Operator',
      render: (row) => row.performedBy?.name || 'System',
    },
  ];

  return (
    <div className="flex-col gap-4">
      <div className="page-header" style={{ marginBottom: 4 }}>
        <div>
          <h2>Stock Out — Dispatch Inventory</h2>
          <p>
            Record inventory sold, used in production, or dispatched. Negative stock is blocked
            atomically and low-stock alerts trigger automatically.
          </p>
        </div>
      </div>

      {lowStockBanner && (
        <div
          className={`alert-banner ${
            lowStockBanner.severity === 'critical' ? 'alert-danger' : 'alert-warning'
          }`}
          role="alert"
        >
          <AlertTriangle size={18} />
          <span>
            <strong>
              {lowStockBanner.severity === 'critical' ? 'Out of Stock Alert:' : 'Low Stock Alert:'}
            </strong>{' '}
            {lowStockBanner.message}
          </span>
        </div>
      )}

      {lastSuccess && !lowStockBanner && (
        <div className="alert-banner alert-info" role="status">
          <CheckCircle2 size={18} />
          <span>{lastSuccess}</span>
        </div>
      )}

      <div className="quick-stock-grid">
        <Card title="Record Stock Out" subtitle="Prevents stock from going below zero">
          <form className="form-grid" onSubmit={handleSubmit} noValidate>
            <Select
              label="Product *"
              value={form.productId}
              onChange={(e) => {
                setForm({ ...form, productId: e.target.value });
                setErrors({});
              }}
              error={errors.productId}
              options={
                products.length === 0
                  ? [{ value: '', label: 'No products available' }]
                  : products.map((p) => ({
                      value: p._id,
                      label: `${p.sku} — ${p.name} (Available: ${p.quantity} ${p.unit})`,
                    }))
              }
              required
              full
            />
            <Input
              label="Quantity Dispatched *"
              type="number"
              min="1"
              max={selectedProduct ? selectedProduct.quantity : undefined}
              value={form.quantity}
              onChange={(e) => {
                setForm({ ...form, quantity: e.target.value });
                if (errors.quantity) setErrors((prev) => ({ ...prev, quantity: '' }));
              }}
              error={errors.quantity}
              required
            />
            <Input
              label="Date & Time *"
              type="datetime-local"
              value={form.transactionDate}
              onChange={(e) => setForm({ ...form, transactionDate: e.target.value })}
              error={errors.transactionDate}
              required
            />
            <Select
              label="Reason *"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              options={DISPATCH_REASONS}
              error={errors.reason}
              full
            />
            <Input
              label="Reference Number"
              value={form.referenceNumber}
              onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })}
              placeholder="WO-2026-0812 / INV-441"
              full
            />

            {selectedProduct && (
              <div className="margin-preview">
                <span>
                  Stock Update:{' '}
                  <strong className={willExceedStock ? 'text-danger' : ''}>
                    {selectedProduct.quantity} → {willExceedStock ? 'BLOCKED' : previewRemaining}{' '}
                    {selectedProduct.unit}
                  </strong>
                </span>
                {willExceedStock ? (
                  <span className="text-danger fw-semibold">Insufficient stock</span>
                ) : willTriggerLow ? (
                  <span style={{ color: '#d97706', fontWeight: 600 }}>
                    Triggers {previewRemaining <= 0 ? 'Out of Stock' : 'Low Stock'} alert
                  </span>
                ) : (
                  <span className="text-success fw-semibold">
                    Above min ({selectedProduct.minStockLevel})
                  </span>
                )}
              </div>
            )}

            <div className="form-group full">
              <label htmlFor="stockout-notes" className="form-label">
                Notes
              </label>
              <textarea
                id="stockout-notes"
                className="form-control"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Customer, department, line number, or shipping carrier notes..."
              />
            </div>

            <div className="form-group full">
              <Button
                type="submit"
                disabled={submitting || products.length === 0 || willExceedStock}
              >
                <ArrowUpFromLine size={16} />
                {submitting ? 'Recording...' : 'Record Stock Out'}
              </Button>
            </div>
          </form>
        </Card>

        <Card title="Stock Out History" subtitle="Complete outbound transaction ledger" noBodyPadding>
          <DataTable
            columns={columns}
            data={transactions}
            loading={loading}
            emptyIcon={ArrowUpFromLine}
            emptyTitle="No Stock Out transactions yet"
            emptyDescription="Record your first dispatch or usage entry using the form."
          />
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
          />
        </Card>
      </div>
    </div>
  );
};

export default StockOutPage;
