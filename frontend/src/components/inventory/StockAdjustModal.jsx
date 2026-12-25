import { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Input from '../common/Input';
import Select from '../common/Select';
import { MOVEMENT_TYPES } from '../../utils/constants';

const StockAdjustModal = ({ isOpen, onClose, onSubmit, product, submitting = false }) => {
  const [type, setType] = useState('IN');
  const [quantity, setQuantity] = useState(1);
  const [referenceCode, setReferenceCode] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (isOpen) {
      setType('IN');
      setQuantity(1);
      setReferenceCode('');
      setReason('');
    }
  }, [isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      productId: product._id,
      type,
      quantity: Number(quantity),
      referenceCode: referenceCode.trim(),
      reason: reason.trim(),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={product ? `Adjust Stock — ${product.sku}` : 'Adjust Stock'}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="adjust-stock-form" disabled={submitting}>
            {submitting ? 'Updating...' : 'Record Movement'}
          </Button>
        </>
      }
    >
      {product && (
        <div className="alert-banner alert-info">
          <div>
            <strong>{product.name}</strong>
            <div style={{ fontSize: '0.8rem' }}>
              Current stock: <span className="mono">{product.quantity} {product.unit}</span> (Min: {product.minStockLevel})
            </div>
          </div>
        </div>
      )}

      <form id="adjust-stock-form" className="form-grid" onSubmit={handleSubmit}>
        <Select
          label="Movement Type"
          name="type"
          value={type}
          onChange={(e) => setType(e.target.value)}
          options={MOVEMENT_TYPES}
          full
        />
        <Input
          label={type === 'ADJUSTMENT' ? 'New Total Quantity' : 'Quantity'}
          name="quantity"
          type="number"
          min={type === 'ADJUSTMENT' ? '0' : '1'}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          required
          full
        />
        <Input
          label="Reference Code (PO / WO)"
          name="referenceCode"
          value={referenceCode}
          onChange={(e) => setReferenceCode(e.target.value)}
          placeholder="e.g. PO-2026-0412"
          full
        />
        <Input
          label="Reason / Notes"
          name="reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Weekly replenishment shipment"
          full
        />
      </form>
    </Modal>
  );
};

export default StockAdjustModal;

