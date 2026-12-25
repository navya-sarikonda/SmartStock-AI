import { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Badge from '../common/Badge';
import LoadingSpinner from '../common/LoadingSpinner';
import { supplierService } from '../../services/supplierService';
import {
  formatCurrency,
  formatDateTime,
  getMovementTypeMeta,
  getStockStatusMeta,
} from '../../utils/formatters';

const SupplierDetailModal = ({ isOpen, onClose, supplierId, onEdit }) => {
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !supplierId) return;
    setActiveTab('overview');
    setLoading(true);
    setError('');
    supplierService
      .getById(supplierId)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [isOpen, supplierId]);

  const supplier = data?.supplier;
  const products = data?.products || [];
  const transactions = data?.transactions || [];
  const stats = data?.stats || { productCount: 0, transactionCount: 0, totalPurchaseValue: 0 };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={supplier ? `Supplier Details — ${supplier.code}` : 'Supplier Details'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {supplier && onEdit && (
            <Button
              onClick={() => {
                onClose();
                onEdit(supplier);
              }}
            >
              Edit Supplier
            </Button>
          )}
        </>
      }
    >
      {loading && <LoadingSpinner label="Loading supplier details..." />}
      {error && <div className="alert-banner alert-danger">{error}</div>}

      {!loading && !error && supplier && (
        <div>
          <div className="detail-hero">
            <div>
              <h4>{supplier.companyName || supplier.name}</h4>
              <div className="mono text-muted" style={{ marginTop: 4 }}>
                ID: {supplier.code} · Contact: {supplier.name}
              </div>
            </div>
            <Badge variant={supplier.status === 'active' ? 'success' : 'neutral'} dot>
              {supplier.status}
            </Badge>
          </div>

          <div className="flex gap-2 mb-4" role="tablist">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'products', label: `Products (${products.length})` },
              { id: 'transactions', label: `Transactions (${transactions.length})` },
            ].map((tab) => (
              <Button
                key={tab.id}
                size="sm"
                variant={activeTab === tab.id ? 'primary' : 'secondary'}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </Button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <div>
              <div className="detail-grid">
                <div className="detail-item">
                  <span>Email</span>
                  <strong>{supplier.email || '—'}</strong>
                </div>
                <div className="detail-item">
                  <span>Phone Number</span>
                  <strong>{supplier.phone || '—'}</strong>
                </div>
                <div className="detail-item">
                  <span>Registration Date</span>
                  <strong>{formatDateTime(supplier.registrationDate || supplier.createdAt)}</strong>
                </div>
                <div className="detail-item">
                  <span>Lead Time</span>
                  <strong className="mono">{supplier.leadTimeDays} days</strong>
                </div>
                <div className="detail-item">
                  <span>Linked SKUs</span>
                  <strong className="mono">{stats.productCount}</strong>
                </div>
                <div className="detail-item">
                  <span>Total Inbound Value</span>
                  <strong className="mono">{formatCurrency(stats.totalPurchaseValue)}</strong>
                </div>
              </div>

              <div className="detail-description">
                <strong style={{ display: 'block', fontSize: '0.72rem', color: '#64748b', marginBottom: 4 }}>
                  ADDRESS
                </strong>
                {supplier.address || 'No address recorded.'}
              </div>

              <div className="detail-description">
                <strong style={{ display: 'block', fontSize: '0.72rem', color: '#64748b', marginBottom: 6 }}>
                  SUPPLIED PRODUCT CATEGORIES / TAGS
                </strong>
                {supplier.suppliedProducts?.length > 0 ? (
                  <div className="flex gap-2 flex-wrap">
                    {supplier.suppliedProducts.map((tag) => (
                      <span key={tag} className="badge badge-info">
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-muted">No product tags listed yet.</span>
                )}
              </div>
            </div>
          )}

          {activeTab === 'products' && (
            <div>
              {products.length === 0 ? (
                <p className="text-muted" style={{ fontSize: '0.86rem' }}>
                  No products are linked to this supplier yet. Assign this supplier when adding or
                  editing a product.
                </p>
              ) : (
                <div className="table-wrapper" style={{ border: '1px solid #e2e8f0', borderRadius: 8 }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Product / SKU</th>
                        <th className="text-right">Qty</th>
                        <th className="text-right">Purchase</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((prod) => {
                        const statusMeta = getStockStatusMeta(prod.status);
                        return (
                          <tr key={prod._id}>
                            <td>
                              <div className="fw-semibold">{prod.name}</div>
                              <div className="mono text-muted">{prod.sku}</div>
                            </td>
                            <td className="text-right mono">
                              {prod.quantity} {prod.unit}
                            </td>
                            <td className="text-right mono">
                              {formatCurrency(prod.purchasePrice ?? prod.unitCost ?? 0)}
                            </td>
                            <td>
                              <Badge variant={statusMeta.variant} dot>
                                {statusMeta.label}
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'transactions' && (
            <div>
              {transactions.length === 0 ? (
                <p className="text-muted" style={{ fontSize: '0.86rem' }}>
                  No transactions have been recorded for this supplier yet.
                </p>
              ) : (
                <div className="table-wrapper" style={{ border: '1px solid #e2e8f0', borderRadius: 8 }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Product</th>
                        <th>Type</th>
                        <th className="text-right">Qty</th>
                        <th className="text-right">Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((tx) => {
                        const meta = getMovementTypeMeta(tx.type);
                        return (
                          <tr key={tx._id}>
                            <td className="text-muted" style={{ fontSize: '0.76rem' }}>
                              {formatDateTime(tx.transactionDate || tx.createdAt)}
                            </td>
                            <td>
                              <div className="fw-semibold">{tx.product?.name || 'Removed SKU'}</div>
                              <div className="mono text-muted">{tx.product?.sku || '—'}</div>
                            </td>
                            <td>
                              <Badge variant={meta.variant}>{meta.label}</Badge>
                            </td>
                            <td className="text-right mono">
                              {tx.quantity} {tx.product?.unit || ''}
                            </td>
                            <td className="text-right mono">
                              {formatCurrency(tx.totalValue || 0)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};

export default SupplierDetailModal;

