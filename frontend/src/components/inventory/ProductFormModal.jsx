import { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Input from '../common/Input';
import Select from '../common/Select';
import { formatCurrency } from '../../utils/formatters';

const UNIT_SUGGESTIONS = ['pcs', 'pairs', 'kg', 'g', 'liters', 'meters', 'boxes', 'sets', 'rolls'];

const INITIAL_STATE = {
  sku: '',
  name: '',
  description: '',
  category: '',
  supplier: '',
  unit: 'pcs',
  quantity: 0,
  minStockLevel: 10,
  purchasePrice: 0,
  sellingPrice: 0,
  zone: 'A',
  aisle: '01',
  bin: '01',
};

const ProductFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  product = null,
  categories = [],
  suppliers = [],
  submitting = false,
}) => {
  const [form, setForm] = useState(INITIAL_STATE);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    if (product) {
      const pPrice = product.purchasePrice ?? product.unitCost ?? 0;
      setForm({
        sku: product.sku || '',
        name: product.name || '',
        description: product.description || '',
        category: product.category?._id || product.category || '',
        supplier: product.supplier?._id || product.supplier || '',
        unit: product.unit || 'pcs',
        quantity: product.quantity ?? 0,
        minStockLevel: product.minStockLevel ?? 10,
        purchasePrice: pPrice,
        sellingPrice: product.sellingPrice ?? pPrice,
        zone: product.location?.zone || 'A',
        aisle: product.location?.aisle || '01',
        bin: product.location?.bin || '01',
      });
    } else {
      setForm({
        ...INITIAL_STATE,
        category: categories[0]?._id || '',
      });
    }
  }, [product, categories, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.sku.trim()) next.sku = 'Product ID / SKU is required.';
    if (form.name.trim().length < 2) next.name = 'Product name must be at least 2 characters.';
    if (!form.category) next.category = 'Please select a category.';
    if (!form.unit.trim()) next.unit = 'Unit is required.';
    if (Number(form.quantity) < 0) next.quantity = 'Quantity cannot be negative.';
    if (Number(form.minStockLevel) < 0) next.minStockLevel = 'Minimum stock cannot be negative.';
    if (Number(form.purchasePrice) < 0) next.purchasePrice = 'Purchase price cannot be negative.';
    if (Number(form.sellingPrice) < 0) next.sellingPrice = 'Selling price cannot be negative.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const purchasePrice = Number(form.purchasePrice);
    const sellingPrice = Number(form.sellingPrice);

    onSubmit({
      sku: form.sku.trim().toUpperCase(),
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      supplier: form.supplier || '',
      unit: form.unit.trim() || 'pcs',
      quantity: Number(form.quantity),
      minStockLevel: Number(form.minStockLevel),
      purchasePrice,
      sellingPrice,
      unitCost: purchasePrice,
      location: {
        zone: form.zone.trim() || 'A',
        aisle: form.aisle.trim() || '01',
        bin: form.bin.trim() || '01',
      },
    });
  };

  const purchaseNum = Number(form.purchasePrice) || 0;
  const sellingNum = Number(form.sellingPrice) || 0;
  const qtyNum = Number(form.quantity) || 0;
  const unitMargin = sellingNum - purchaseNum;
  const marginPct = sellingNum > 0 ? ((unitMargin / sellingNum) * 100).toFixed(1) : '0.0';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={product ? `Edit Product — ${product.sku}` : 'Add New Product'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="product-form" disabled={submitting}>
            {submitting ? 'Saving...' : product ? 'Save Changes' : 'Add Product'}
          </Button>
        </>
      }
    >
      <form id="product-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <Input
          label="Product ID / SKU *"
          name="sku"
          value={form.sku}
          onChange={handleChange}
          placeholder="e.g. HYD-1042"
          error={errors.sku}
          required
        />
        <div className="form-group">
          <label htmlFor="product-unit" className="form-label">
            Unit *
          </label>
          <input
            id="product-unit"
            name="unit"
            list="unit-options"
            className="form-control"
            value={form.unit}
            onChange={handleChange}
            placeholder="pcs, kg, liters..."
            required
          />
          <datalist id="unit-options">
            {UNIT_SUGGESTIONS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
          {errors.unit && <span className="form-error">{errors.unit}</span>}
        </div>

        <Input
          label="Product Name *"
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="e.g. High-Pressure Relief Valve 3/4&quot;"
          error={errors.name}
          required
          full
        />

        <Select
          label="Category *"
          name="category"
          value={form.category}
          onChange={handleChange}
          error={errors.category}
          required
          options={[
            { value: '', label: 'Select a category' },
            ...categories.map((c) => ({ value: c._id, label: `${c.name} (${c.code})` })),
          ]}
        />
        <Select
          label="Supplier"
          name="supplier"
          value={form.supplier}
          onChange={handleChange}
          options={[
            { value: '', label: 'Unassigned' },
            ...suppliers.map((s) => ({
              value: s._id,
              label: s.companyName ? `${s.companyName} (${s.name})` : s.name,
            })),
          ]}
        />

        <Input
          label="Quantity *"
          name="quantity"
          type="number"
          min="0"
          value={form.quantity}
          onChange={handleChange}
          error={errors.quantity}
          required
        />
        <Input
          label="Minimum Stock Level *"
          name="minStockLevel"
          type="number"
          min="0"
          value={form.minStockLevel}
          onChange={handleChange}
          error={errors.minStockLevel}
          required
        />

        <Input
          label="Purchase Price (USD) *"
          name="purchasePrice"
          type="number"
          step="0.01"
          min="0"
          value={form.purchasePrice}
          onChange={handleChange}
          error={errors.purchasePrice}
          required
        />
        <Input
          label="Selling Price (USD) *"
          name="sellingPrice"
          type="number"
          step="0.01"
          min="0"
          value={form.sellingPrice}
          onChange={handleChange}
          error={errors.sellingPrice}
          required
        />

        <div className="margin-preview">
          <span>
            Unit Margin:{' '}
            <strong className={unitMargin >= 0 ? 'text-success' : 'text-danger'}>
              {formatCurrency(unitMargin)} ({marginPct}%)
            </strong>
          </span>
          <span>
            Stock Value (at cost): <strong>{formatCurrency(qtyNum * purchaseNum)}</strong>
          </span>
        </div>

        <Input label="Zone" name="zone" value={form.zone} onChange={handleChange} placeholder="A" />
        <Input label="Aisle" name="aisle" value={form.aisle} onChange={handleChange} placeholder="01" />
        <Input label="Bin" name="bin" value={form.bin} onChange={handleChange} placeholder="01" />

        <div className="form-group full">
          <label htmlFor="product-desc" className="form-label">
            Description
          </label>
          <textarea
            id="product-desc"
            name="description"
            className="form-control"
            value={form.description}
            onChange={handleChange}
            placeholder="Technical specifications, part dimensions, or handling notes..."
          />
        </div>
      </form>
    </Modal>
  );
};

export default ProductFormModal;
