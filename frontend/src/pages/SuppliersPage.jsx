import { useCallback, useEffect, useState } from 'react';
import { Plus, Eye, Pencil, Trash2, Truck } from 'lucide-react';
import { supplierService } from '../services/supplierService';
import { notifyInventoryUpdated } from '../services/transactionService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useDebounce from '../hooks/useDebounce';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import SearchBar from '../components/common/SearchBar';
import Select from '../components/common/Select';
import DataTable from '../components/common/DataTable';
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal';
import SupplierFormModal from '../components/suppliers/SupplierFormModal';
import SupplierDetailModal from '../components/suppliers/SupplierDetailModal';
import { formatDateTime } from '../utils/formatters';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const SuppliersPage = () => {
  const { canManage } = useAuth();
  const { showToast } = useToast();
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await supplierService.list({
        search: debouncedSearch,
        status: statusFilter,
      });
      setSuppliers(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, showToast]);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const handleSave = async (payload) => {
    setSubmitting(true);
    try {
      if (editing) {
        await supplierService.update(editing._id, payload);
        showToast('Supplier updated successfully.', 'success');
      } else {
        await supplierService.create(payload);
        showToast('Supplier added successfully.', 'success');
      }
      setFormOpen(false);
      setEditing(null);
      notifyInventoryUpdated();
      loadSuppliers();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await supplierService.remove(deleteTarget._id);
      showToast(`Deleted supplier ${deleteTarget.code}.`, 'success');
      setDeleteTarget(null);
      notifyInventoryUpdated();
      loadSuppliers();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const activeCount = suppliers.filter((s) => s.status === 'active').length;
  const totalLinkedSkus = suppliers.reduce((sum, s) => sum + (s.productCount || 0), 0);
  const totalTxCount = suppliers.reduce((sum, s) => sum + (s.transactionCount || 0), 0);

  const columns = [
    {
      key: 'code',
      label: 'Supplier ID & Name',
      render: (row) => (
        <div>
          <button
            type="button"
            className="fw-semibold"
            onClick={() => setDetailId(row._id)}
            style={{ border: 'none', background: 'none', padding: 0, textAlign: 'left', color: '#0f172a' }}
          >
            {row.companyName || row.name}
          </button>
          <div className="mono text-muted">
            {row.code} · {row.name}
          </div>
        </div>
      ),
    },
    {
      key: 'contact',
      label: 'Email / Phone',
      render: (row) => (
        <div style={{ fontSize: '0.84rem' }}>
          <div>{row.email || '—'}</div>
          <div className="text-muted mono">{row.phone || '—'}</div>
        </div>
      ),
    },
    {
      key: 'productCount',
      label: 'Products',
      align: 'right',
      render: (row) => <span className="mono fw-semibold">{row.productCount || 0}</span>,
    },
    {
      key: 'transactionCount',
      label: 'Transactions',
      align: 'right',
      render: (row) => <span className="mono">{row.transactionCount || 0}</span>,
    },
    {
      key: 'registrationDate',
      label: 'Registered',
      render: (row) => (
        <span className="text-muted" style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
          {formatDateTime(row.registrationDate || row.createdAt)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <Badge variant={row.status === 'active' ? 'success' : 'neutral'} dot>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            title="View supplier details, products & transactions"
            onClick={() => setDetailId(row._id)}
          >
            <Eye size={15} />
          </Button>
          {canManage && (
            <>
              <Button
                variant="ghost"
                size="sm"
                iconOnly
                title="Edit supplier"
                onClick={() => {
                  setEditing(row);
                  setFormOpen(true);
                }}
              >
                <Pencil size={15} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                iconOnly
                title="Delete supplier"
                onClick={() => setDeleteTarget(row)}
              >
                <Trash2 size={15} className="text-danger" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Supplier Management</h2>
          <p>
            Manage approved vendors, contact details, linked products, and inbound transaction
            history.
          </p>
        </div>
        {canManage && (
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} />
            Add Supplier
          </Button>
        )}
      </div>

      <div className="product-summary-strip">
        <div className="product-summary-tile">
          <span>Total Suppliers</span>
          <strong>{suppliers.length}</strong>
        </div>
        <div className="product-summary-tile">
          <span>Active Vendors</span>
          <strong className="text-success">{activeCount}</strong>
        </div>
        <div className="product-summary-tile">
          <span>Linked SKUs</span>
          <strong>{totalLinkedSkus}</strong>
        </div>
        <div className="product-summary-tile">
          <span>Transactions</span>
          <strong>{totalTxCount}</strong>
        </div>
      </div>

      <Card noBodyPadding>
        <div className="toolbar">
          <div className="toolbar-filters">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search ID, name, company, email..."
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={STATUS_FILTER_OPTIONS}
            />
          </div>
          <span className="text-muted" style={{ fontSize: '0.8rem' }}>
            {suppliers.length} supplier(s)
          </span>
        </div>

        <DataTable
          columns={columns}
          data={suppliers}
          loading={loading}
          emptyIcon={Truck}
          emptyTitle="No suppliers found"
          emptyDescription="Add your vendors to link them with products and track transaction history."
        />
      </Card>

      <SupplierFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
        supplier={editing}
        submitting={submitting}
      />

      <SupplierDetailModal
        isOpen={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        supplierId={detailId}
        onEdit={
          canManage
            ? (sup) => {
                setEditing(sup);
                setFormOpen(true);
              }
            : null
        }
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Supplier"
        itemName={
          deleteTarget ? `${deleteTarget.companyName || deleteTarget.name} (${deleteTarget.code})` : ''
        }
        description="Deleting this supplier will unassign them from linked products while preserving product records and transaction history."
        deleting={submitting}
      />
    </div>
  );
};

export default SuppliersPage;
