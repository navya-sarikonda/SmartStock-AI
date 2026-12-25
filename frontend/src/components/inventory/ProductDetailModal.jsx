import { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Badge from '../common/Badge';
import LoadingSpinner from '../common/LoadingSpinner';
import { productService } from '../../services/productService';
import {
  formatCurrency,
  formatDateTime,
  formatLocation,
  getMovementTypeMeta,
  getStockStatusMeta,
} from '../../utils/formatters';

const ProductDetailModal = ({ isOpen, onClose, productId, onEdit }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !productId) return;
    setLoading(true);
    setError('');
    productService
      .getById(productId)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [isOpen, productId]);

  const product = data?.product;
  const movements = data?.movements || [];
  const statusMeta = product ? getStockStatusMeta(product.status) : null;
  const purchasePrice = product ? product.purchasePrice ?? product.unitCost ?? 0 : 0;
  const sellingPrice = product ? product.sellingPrice ?? purchasePrice : 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={product ? `Product Details — ${product.sku}` : 'Product Details'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {product && onEdit && (
            <Button
              onClick={() => {
                onClose();
                onEdit(product);
              }}
            >
              Edit Product
            </Button>
          )}
        </>
      }
    >
      {loading && <LoadingSpinner label="Loading product details..." />}
      {error && <div className="alert-banner alert-danger">{error}</div>}

      {!loading && !error && product && (
        <div>
          <div className="detail-hero">
            <div>
              <h4>{product.name}</h4>
              <div className="mono text-muted" style={{ marginTop: 4 }}>
                SKU: {product.sku} · Bin: {formatLocation(product.location)}
              </div>
            </div>
            <Badge variant={statusMeta.variant} dot>
              {statusMeta.label}
            </Badge>
          </div>

          <div className="detail-grid">
            <div className="detail-item">
              <span>Category</span>
              <strong>{product.category?.name || 'Uncategorized'}</strong>
            </div>
            <div className="detail-item">
              <span>Supplier</span>
              <strong>
                {product.supplier?.name || 'Unassigned'}
                {product.supplier?.leadTimeDays ? ` (${product.supplier.leadTimeDays}d lead)` : ''}
              </strong>
            </div>
            <div className="detail-item">
              <span>Quantity / Min Level</span>
              <strong className="mono">
                {product.quantity} / {product.minStockLevel} {product.unit}
              </strong>
            </div>
            <div className="detail-item">
              <span>Date Added</span>
              <strong>{formatDateTime(product.createdAt)}</strong>
            </div>
            <div className="detail-item">
              <span>Purchase Price</span>
              <strong className="mono">{formatCurrency(purchasePrice)}</strong>
            </div>
            <div className="detail-item">
              <span>Selling Price</span>
              <strong className="mono">{formatCurrency(sellingPrice)}</strong>
            </div>
            <div className="detail-item">
              <span>Total Value (At Cost)</span>
              <strong className="mono">{formatCurrency(product.quantity * purchasePrice)}</strong>
            </div>
            <div className="detail-item">
              <span>Profit Margin</span>
              <strong className="mono">
                {sellingPrice > 0
                  ? `${(((sellingPrice - purchasePrice) / sellingPrice) * 100).toFixed(1)}%`
                  : '0.0%'}
              </strong>
            </div>
          </div>

          <div className="detail-description">
            <strong style={{ display: 'block', fontSize: '0.75rem', color: '#64748b', marginBottom: 4 }}>
              DESCRIPTION
            </strong>
            {product.description || 'No description provided for this product.'}
          </div>

          <div className="detail-movements">
            <h5>Recent Stock Movements ({movements.length})</h5>
            {movements.length === 0 ? (
              <p className="text-muted" style={{ fontSize: '0.84rem' }}>
                No stock movements logged for this SKU yet.
              </p>
            ) : (
              <div className="table-wrapper" style={{ border: '1px solid #e2e8f0', borderRadius: 8 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th className="text-right">Qty</th>
                      <th>Reference</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movements.slice(0, 6).map((mov) => {
                      const meta = getMovementTypeMeta(mov.type);
                      return (
                        <tr key={mov._id}>
                          <td>
                            <Badge variant={meta.variant}>{meta.label}</Badge>
                          </td>
                          <td className="text-right mono">
                            {mov.previousQuantity} → {mov.newQuantity}
                          </td>
                          <td className="mono text-secondary">{mov.referenceCode || '—'}</td>
                          <td className="text-muted" style={{ fontSize: '0.76rem' }}>
                            {formatDateTime(mov.createdAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};

export default ProductDetailModal;

