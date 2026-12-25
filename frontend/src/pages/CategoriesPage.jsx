import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Tags } from 'lucide-react';
import { categoryService } from '../services/categoryService';
import { notifyInventoryUpdated } from '../services/transactionService';
import { useInventory } from '../context/InventoryContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import Input from '../components/common/Input';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal';

const INITIAL_FORM = { name: '', code: '', description: '', color: '#2563eb' };

const CategoriesPage = () => {
  const { canManage } = useAuth();
  const { refreshMetadata } = useInventory();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await categoryService.list();
      setCategories(res.data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setForm({
      name: cat.name || '',
      code: cat.code || '',
      description: cat.description || '',
      color: cat.color || '#2563eb',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { ...form, code: form.code.trim().toUpperCase(), name: form.name.trim() };
      if (editing) {
        await categoryService.update(editing._id, payload);
        showToast('Category updated successfully.', 'success');
      } else {
        await categoryService.create(payload);
        showToast('Category created successfully.', 'success');
      }
      setModalOpen(false);
      setEditing(null);
      setForm(INITIAL_FORM);
      refreshMetadata();
      notifyInventoryUpdated();
      loadCategories();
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
      await categoryService.remove(deleteTarget._id);
      showToast(`Deleted category "${deleteTarget.name}".`, 'success');
      setDeleteTarget(null);
      refreshMetadata();
      notifyInventoryUpdated();
      loadCategories();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Categories</h2>
          <p>Organize industrial stock by equipment type, material class, or warehouse zone.</p>
        </div>
        {canManage && (
          <Button onClick={openCreate}>
            <Plus size={16} />
            New Category
          </Button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading categories..." />
      ) : categories.length === 0 ? (
        <Card>
          <EmptyState
            icon={Tags}
            title="No categories yet"
            description="Create categories such as Hydraulics, Electrical, Bearings, or Safety PPE."
          />
        </Card>
      ) : (
        <div className="grid-3">
          {categories.map((cat) => (
            <article key={cat._id} className="card category-card">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="category-swatch"
                    style={{ backgroundColor: cat.color || '#2563eb' }}
                  />
                  <h3 className="card-title">{cat.name}</h3>
                </div>
                <span className="badge badge-neutral mono">{cat.code}</span>
              </div>
              <p className="text-secondary" style={{ fontSize: '0.875rem', flex: 1 }}>
                {cat.description || 'No description provided.'}
              </p>
              <div className="flex items-center justify-between">
                <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                  {cat.productCount || 0} linked SKU(s)
                </span>
                {canManage && (
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      iconOnly
                      title="Edit category"
                      onClick={() => openEdit(cat)}
                    >
                      <Pencil size={15} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      iconOnly
                      title="Delete category"
                      onClick={() => setDeleteTarget(cat)}
                    >
                      <Trash2 size={15} className="text-danger" />
                    </Button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? `Edit Category — ${editing.code}` : 'Create Category'}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="category-form" disabled={submitting}>
              {submitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Category'}
            </Button>
          </>
        }
      >
        <form id="category-form" className="form-grid" onSubmit={handleSave}>
          <Input
            label="Category Name *"
            name="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Hydraulic Components"
            required
            full
          />
          <Input
            label="Code *"
            name="code"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            placeholder="HYD"
            required
          />
          <Input
            label="Badge Color"
            name="color"
            type="color"
            value={form.color}
            onChange={(e) => setForm({ ...form, color: e.target.value })}
          />
          <Input
            label="Description"
            name="description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Valves, pumps, and cylinders"
            full
          />
        </form>
      </Modal>

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Category"
        itemName={deleteTarget ? `${deleteTarget.name} (${deleteTarget.code})` : ''}
        description="Categories with linked products cannot be deleted until those products are reassigned."
        deleting={submitting}
      />
    </div>
  );
};

export default CategoriesPage;
