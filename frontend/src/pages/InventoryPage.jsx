import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Eye, ArrowUpDown, Pencil, Trash2, Package } from 'lucide-react';
import { productService } from '../services/productService';
import { movementService } from '../services/movementService';
import { notifyInventoryUpdated } from '../services/transactionService';
import { useInventory } from '../context/InventoryContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useDebounce from '../hooks/useDebounce';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import SearchBar from '../components/common/SearchBar';
import Select from '../components/common/Select';
import DataTable from '../components/common/DataTable';
import Pagination from '../components/common/Pagination';
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal';
import ProductFormModal from '../components/inventory/ProductFormModal';
import ProductDetailModal from '../components/inventory/ProductDetailModal';
import StockAdjustModal from '../components/inventory/StockAdjustModal';
import { STOCK_STATUS_OPTIONS } from '../utils/constants';
import { formatCurrency, formatDateTime, getStockStatusMeta } from '../utils/formatters';

const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest First' },
  { value: 'createdAt', label: 'Oldest First' },
  { value: 'name', label: 'Name (A–Z)' },
  { value: '-name', label: 'Name (Z–A)' },
  { value: 'sku', label: 'SKU (A–Z)' },
  { value: 'quantity', label: 'Qty (Low → High)' },
  { value: '-quantity', label: 'Qty (High → Low)' },
  { value: 'purchasePrice', label: 'Purchase Price (Low → High)' },
  { value: '-sellingPrice', label: 'Selling Price (High → Low)' },
];

const InventoryPage = () => {
  const { categories, suppliers, refreshMetadata } = useInventory();
  const { canManage } = useAuth();
  const { showToast } = useToast();

  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sort, setSort] = useState('-createdAt');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [detailProductId, setDetailProductId] = useState(null);
  const [adjustProduct, setAdjustProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    const queryParam = searchParams.get('search');
    if (queryParam !== null) {
      setSearch(queryParam);
      setPage(1);
    }
  }, [searchParams]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await productService.list({
        search: debouncedSearch,
        category: categoryFilter,
        status: statusFilter,
        sort,
        page,
        limit,
      });
      setProducts(res.data || []);
      setMeta(res.meta || { page: 1, limit, total: (res.data || []).length, totalPages: 1 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, categoryFilter, statusFilter, sort, page, limit, showToast]);

  useEffect(() => {
    refreshMetadata();
  }, [refreshMetadata]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleSaveProduct = async (payload) => {
    setSubmitting(true);
    try {
      if (editingProduct) {
        await productService.update(editingProduct._id, payload);
        showToast('Product updated successfully.', 'success');
      } else {
        await productService.create(payload);
        showToast('Product added to MongoDB Atlas.', 'success');
        setPage(1);
      }
      setFormOpen(false);
      setEditingProduct(null);
      notifyInventoryUpdated();
      loadProducts();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdjustStock = async (payload) => {
    setSubmitting(true);
    try {
      const res = await movementService.create(payload);
      if (res.data?.lowStockAlert) {
        showToast(res.data.lowStockAlert.message, 'warning', 6000);
      } else {
        showToast('Stock movement recorded.', 'success');
      }
      setAdjustProduct(null);
      notifyInventoryUpdated();
      loadProducts();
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
      await productService.remove(deleteTarget._id);
      showToast(`Deleted ${deleteTarget.sku}.`, 'success');
      setDeleteTarget(null);
      notifyInventoryUpdated();
      if (products.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        loadProducts();
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const inStockPageCount = products.filter((p) => p.status === 'in_stock').length;
  const lowStockPageCount = products.filter((p) => p.status === 'low_stock').length;
  const outStockPageCount = products.filter((p) => p.status === 'out_of_stock').length;

  const columns = [
    {
      key: 'sku',
      label: 'Product / SKU',
      render: (row) => (
        <div>
          <button
            type="button"
            className="fw-semibold"
            onClick={() => setDetailProductId(row._id)}
            style={{ border: 'none', background: 'none', padding: 0, textAlign: 'left', color: '#0f172a' }}
          >
            {row.name}
          </button>
          <div className="mono text-muted">{row.sku}</div>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (row) => (
        <span className="badge badge-neutral">{row.category?.name || 'Uncategorized'}</span>
      ),
    },
    {
      key: 'supplier',
      label: 'Supplier',
      render: (row) => <span className="text-secondary">{row.supplier?.name || 'Unassigned'}</span>,
    },
    {
      key: 'quantity',
      label: 'Qty / Min',
      align: 'right',
      render: (row) => (
        <div className="mono">
          <strong>{row.quantity}</strong> / {row.minStockLevel}{' '}
          <span className="text-muted">{row.unit}</span>
        </div>
      ),
    },
    {
      key: 'purchasePrice',
      label: 'Purchase',
      align: 'right',
      render: (row) => (
        <span className="mono text-secondary">
          {formatCurrency(row.purchasePrice ?? row.unitCost ?? 0)}
        </span>
      ),
    },
    {
      key: 'sellingPrice',
      label: 'Selling',
      align: 'right',
      render: (row) => (
        <span className="mono fw-semibold">
          {formatCurrency(row.sellingPrice ?? row.purchasePrice ?? row.unitCost ?? 0)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Stock Status',
      render: (row) => {
        const statusMeta = getStockStatusMeta(row.status);
        return (
          <Badge variant={statusMeta.variant} dot>
            {statusMeta.label}
          </Badge>
        );
      },
    },
    {
      key: 'createdAt',
      label: 'Date Added',
      render: (row) => (
        <span className="text-muted" style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
          {formatDateTime(row.createdAt)}
        </span>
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
            title="View product details"
            onClick={() => setDetailProductId(row._id)}
          >
            <Eye size={15} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            title="Adjust stock"
            onClick={() => setAdjustProduct(row)}
          >
            <ArrowUpDown size={15} />
          </Button>
          {canManage && (
            <>
              <Button
                variant="ghost"
                size="sm"
                iconOnly
                title="Edit product"
                onClick={() => {
                  setEditingProduct(row);
                  setFormOpen(true);
                }}
              >
                <Pencil size={15} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                iconOnly
                title="Delete product"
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
          <h2>Products Management</h2>
          <p>
            Manage industrial SKUs, pricing, supplier links, stock thresholds, and permanent
            MongoDB Atlas records.
          </p>
        </div>
        {canManage && (
          <Button
            onClick={() => {
              setEditingProduct(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} />
            Add Product
          </Button>
        )}
      </div>

      <div className="product-summary-strip">
        <div className="product-summary-tile">
          <span>Matching SKUs</span>
          <strong>{meta.total}</strong>
        </div>
        <div className="product-summary-tile">
          <span>In Stock (Page)</span>
          <strong className="text-success">{inStockPageCount}</strong>
        </div>
        <div className="product-summary-tile">
          <span>Low Stock (Page)</span>
          <strong style={{ color: '#d97706' }}>{lowStockPageCount}</strong>
        </div>
        <div className="product-summary-tile">
          <span>Out of Stock (Page)</span>
          <strong className="text-danger">{outStockPageCount}</strong>
        </div>
      </div>

      <Card noBodyPadding>
        <div className="toolbar">
          <div className="toolbar-filters">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search by name or SKU..."
            />
            <Select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: '', label: 'All Categories' },
                ...categories.map((c) => ({ value: c._id, label: c.name })),
              ]}
            />
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              options={STOCK_STATUS_OPTIONS}
            />
            <Select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              options={SORT_OPTIONS}
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={products}
          loading={loading}
          emptyIcon={Package}
          emptyTitle="No products found"
          emptyDescription="Add a new product or adjust your search, category, and stock status filters."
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

      <ProductFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingProduct(null);
        }}
        onSubmit={handleSaveProduct}
        product={editingProduct}
        categories={categories}
        suppliers={suppliers}
        submitting={submitting}
      />

      <ProductDetailModal
        isOpen={Boolean(detailProductId)}
        onClose={() => setDetailProductId(null)}
        productId={detailProductId}
        onEdit={
          canManage
            ? (prod) => {
                setEditingProduct(prod);
                setFormOpen(true);
              }
            : null
        }
      />

      <StockAdjustModal
        isOpen={Boolean(adjustProduct)}
        onClose={() => setAdjustProduct(null)}
        onSubmit={handleAdjustStock}
        product={adjustProduct}
        submitting={submitting}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Product"
        itemName={deleteTarget ? `${deleteTarget.name} (${deleteTarget.sku})` : ''}
        deleting={submitting}
      />
    </div>
  );
};

export default InventoryPage;
