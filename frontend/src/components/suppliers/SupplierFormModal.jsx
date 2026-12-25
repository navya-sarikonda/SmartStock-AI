import { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Input from '../common/Input';
import Select from '../common/Select';

const todayInputValue = () => new Date().toISOString().slice(0, 10);

const INITIAL_STATE = {
  code: '',
  name: '',
  companyName: '',
  email: '',
  phone: '',
  address: '',
  suppliedProducts: '',
  leadTimeDays: 7,
  status: 'active',
  registrationDate: todayInputValue(),
};

const SupplierFormModal = ({ isOpen, onClose, onSubmit, supplier = null, submitting = false }) => {
  const [form, setForm] = useState(INITIAL_STATE);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    if (supplier) {
      setForm({
        code: supplier.code || '',
        name: supplier.name || '',
        companyName: supplier.companyName || '',
        email: supplier.email || '',
        phone: supplier.phone || '',
        address: supplier.address || '',
        suppliedProducts: Array.isArray(supplier.suppliedProducts)
          ? supplier.suppliedProducts.join(', ')
          : '',
        leadTimeDays: supplier.leadTimeDays ?? 7,
        status: supplier.status || 'active',
        registrationDate: supplier.registrationDate
          ? new Date(supplier.registrationDate).toISOString().slice(0, 10)
          : todayInputValue(),
      });
    } else {
      setForm({ ...INITIAL_STATE, registrationDate: todayInputValue() });
    }
  }, [supplier, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.code.trim()) next.code = 'Supplier ID is required.';
    if (form.name.trim().length < 2) next.name = 'Supplier name is required.';
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (Number(form.leadTimeDays) < 0) next.leadTimeDays = 'Lead time cannot be negative.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      companyName: form.companyName.trim(),
      contactPerson: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      suppliedProducts: form.suppliedProducts
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      leadTimeDays: Number(form.leadTimeDays),
      status: form.status,
      registrationDate: form.registrationDate,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={supplier ? `Edit Supplier — ${supplier.code}` : 'Add New Supplier'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="supplier-form" disabled={submitting}>
            {submitting ? 'Saving...' : supplier ? 'Save Changes' : 'Add Supplier'}
          </Button>
        </>
      }
    >
      <form id="supplier-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <Input
          label="Supplier ID *"
          name="code"
          value={form.code}
          onChange={handleChange}
          placeholder="e.g. SUP-APX"
          error={errors.code}
          required
        />
        <Input
          label="Registration Date"
          name="registrationDate"
          type="date"
          value={form.registrationDate}
          onChange={handleChange}
        />
        <Input
          label="Supplier Name *"
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="e.g. Priya Nair"
          error={errors.name}
          required
        />
        <Input
          label="Company Name"
          name="companyName"
          value={form.companyName}
          onChange={handleChange}
          placeholder="e.g. Apex Industrial Supply"
        />
        <Input
          label="Email"
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          placeholder="orders@supplier.com"
          error={errors.email}
        />
        <Input
          label="Phone Number"
          name="phone"
          type="tel"
          value={form.phone}
          onChange={handleChange}
          placeholder="+1-555-0142"
        />
        <Input
          label="Lead Time (Days)"
          name="leadTimeDays"
          type="number"
          min="0"
          value={form.leadTimeDays}
          onChange={handleChange}
          error={errors.leadTimeDays}
        />
        <Select
          label="Status"
          name="status"
          value={form.status}
          onChange={handleChange}
          options={[
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Inactive' },
          ]}
        />
        <Input
          label="Address"
          name="address"
          value={form.address}
          onChange={handleChange}
          placeholder="Street, city, state, country"
          full
        />
        <Input
          label="Supplied Products (comma-separated)"
          name="suppliedProducts"
          value={form.suppliedProducts}
          onChange={handleChange}
          placeholder="e.g. Hydraulic Valves, Hose Assemblies, PPE Gloves"
          full
        />
      </form>
    </Modal>
  );
};

export default SupplierFormModal;
