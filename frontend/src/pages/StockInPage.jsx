import { useCallback, useEffect, useState } from 'react';
import { ArrowDownToLine, CheckCircle2 } from 'lucide-react';
import { productService } from '../services/productService';
import { supplierService } from '../services/supplierService';
import { transactionService, notifyInventoryUpdated } from '../services/transactionService';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import DataTable from '../components/common/DataTable';
import Pagination from '../components/common/Pagination';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const getLocalDateInputValue = () => new Date().toISOString().slice(0, 16);

const StockInPage = () => {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [lastSuccess, setLastSuccess] = useState('');
  const [errors, setErrors] = useState({});

  const [form, setForm] = useState({
    productId: '',
    quantity: 1,
    supplierId: '',
    purchasePrice: '',
    transactionDate: getLocalDateInputValue(),
    referenceNumber: '',
    notes: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, supRes, txRes] = await Promise.all([
        productService.list({ limit: 100, sort: 'name' }),
        supplierService.list({ status: 'active' }),
        transactionService.list({ type: 'IN', page, limit }),
      ]);
      const prodItems = prodRes.data || [];
      setProducts(prodItems);
      setSuppliers(supRes.data || []);
      setTransactions(txRes.data || []);
      setMeta(txRes.meta || { page: 1, limit, total: (txRes.data || []).length, totalPages: 1 });

      setForm((prev) => {
        const selectedId = prev.productId || prodItems[0]?._id || '';
        const selectedProd = prodItems.find((p) => p._id === selectedId);
        return {
          ...prev,
          productId: selectedId,
          supplierId: prev.supplierId || selectedProd?.supplier?._id || '',
          purchasePrice:
            prev.purchasePrice !== ''
              ? prev.purchasePrice
              : selectedProd
              ? String(selectedProd.purchasePrice ?? selectedProd.unitCost ?? 0)
              : '',
        };
      });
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
  const priceNum = Number(form.purchasePrice) || 0;
  const previewUpdated = selectedProduct ? selectedProduct.quantity + Math.max(0, qtyNum) : 0;

  const handleProductChange = (e) => {
    const productId = e.target.value;
    const prod = products.find((p) => p._id === productId);
    setForm((prev) => ({
      ...prev,
      productId,
      supplierId: prod?.supplier?._id || '',
      purchasePrice: prod ? String(prod.purchasePrice ?? prod.unitCost ?? 0) : '',
    }));
  };

  const validate = () => {
    const next = {};
    if (!form.productId) next.productId = 'Please select a product.';
    if (!Number.isFinite(Number(form.quantity)) || Number(form.quantity) <= 0) {
      next.quantity = 'Quantity received must be greater than 0.';
    }
    if (form.purchasePrice !== '' && Number(form.purchasePrice) < 0) {
      next.purchasePrice = 'Purchase price cannot be negative.';
    }
    if (!form.transactionDate) next.transactionDate = 'Transaction date is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLastSuccess('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await transactionService.recordStockIn({
        productId: form.productId,
        quantity: Number(form.quantity),
        supplierId: form.supplierId || null,
        purchasePrice: form.purchasePrice !== '' ? Number(form.purchasePrice) : undefined,
        transactionDate: form.transactionDate,
        referenceNumber: form.referenceNumber.trim(),
        notes: form.notes.trim(),
        reason: 'Purchased / Received Stock',
      });
      const tx = res.data.transaction;
      setLastSuccess(
        `Received ${tx.quantity} ${res.data.product.unit} of ${res.data.product.sku} (${tx.previousStock} → ${tx.updatedStock}).`
      );
      showToast(res.message || 'Stock In recorded successfully.', 'success');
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
      key: 'supplier',
      label: 'Supplier',
      render: (row) => <span className="text-secondary">{row.supplier?.name || '—'}</span>,
    },
    {
      key: 'quantity',
      label: 'Received',
      align: 'right',
      render: (row) => (
        <span className="mono text-success fw-semibold">
          +{row.quantity} {row.product?.unit || ''}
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
      key: 'totalValue',
      label: 'Total Cost',
      align: 'right',
      render: (row) => <span className="mono">{formatCurrency(row.totalValue || 0)}</span>,
    },
    {
      key: 'referenceNumber',
      label: 'Reference',
      render: (row) => (
        <span className="mono text-secondary">{row.referenceNumber || row.referenceCode || '—'}</span>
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
          <h2>Stock In — Receive Inventory</h2>
          <p>
            Record newly purchased or received shipments. Product quantities and dashboard totals
            update atomically in MongoDB Atlas.
          </p>
        </div>
      </div>

      {lastSuccess && (
        <div className="alert-banner alert-info" role="status">
          <CheckCircle2 size={18} />
          <span>{lastSuccess}</span>
        </div>
      )}

      <div className="quick-stock-grid">
        <Card title="Record Stock In" subtitle="All fields saved permanently in transaction log">
          <form className="form-grid" onSubmit={handleSubmit} noValidate>
            <Select
              label="Product *"
              value={form.productId}
              onChange={handleProductChange}
              error={errors.productId}
              options={
                products.length === 0
                  ? [{ value: '', label: 'No products available — add one first' }]
                  : products.map((p) => ({
                      value: p._id,
                      label: `${p.sku} — ${p.name} (On hand: ${p.quantity} ${p.unit})`,
                    }))
              }
              required
              full
            />
            <Input
              label="Quantity Received *"
              type="number"
              min="1"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              error={errors.quantity}
              required
            />
            <Input
              label="Purchase Price (USD)"
              type="number"
              step="0.01"
              min="0"
              value={form.purchasePrice}
              onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
              error={errors.purchasePrice}
            />
            <Select
              label="Supplier"
              value={form.supplierId}
              onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
              options={[
                { value: '', label: 'Select supplier (optional)' },
                ...suppliers.map((s) => ({
                  value: s._id,
                  label: `${s.companyName || s.name} (${s.code})`,
                })),
              ]}
              full
            />
            <Input
              label="Date & Time *"
              type="datetime-local"
              value={form.transactionDate}
              onChange={(e) => setForm({ ...form, transactionDate: e.target.value })}
              error={errors.transactionDate}
              required
            />
            <Input
              label="Reference Number"
              value={form.referenceNumber}
              onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })}
              placeholder="PO-2026-1048"
            />

            {selectedProduct && (
              <div className="margin-preview">
                <span>
                  Stock Update:{' '}
                  <strong>
                    {selectedProduct.quantity} → {previewUpdated} {selectedProduct.unit}
                  </strong>
                </span>
                <span>
                  Batch Value: <strong>{formatCurrency(Math.max(0, qtyNum) * priceNum)}</strong>
                </span>
              </div>
            )}

            <div className="form-group full">
              <label htmlFor="stockin-notes" className="form-label">
                Notes
              </label>
              <textarea
                id="stockin-notes"
                className="form-control"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Batch number, inspection notes, or warehouse bay..."
              />
            </div>

            <div className="form-group full">
              <Button type="submit" disabled={submitting || products.length === 0}>
                <ArrowDownToLine size={16} />
                {submitting ? 'Recording...' : 'Record Stock In'}
              </Button>
            </div>
          </form>
        </Card>

        <Card title="Stock In History" subtitle="Complete inbound transaction ledger" noBodyPadding>
          <DataTable
            columns={columns}
            data={transactions}
            loading={loading}
            emptyIcon={ArrowDownToLine}
            emptyTitle="No Stock In transactions yet"
            emptyDescription="Record your first purchase or supplier receipt using the form."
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

export default StockInPage;
