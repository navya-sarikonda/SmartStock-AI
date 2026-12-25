import { useCallback, useEffect, useState } from 'react';
import { ArrowLeftRight, RefreshCw } from 'lucide-react';
import { transactionService } from '../services/transactionService';
import { useToast } from '../context/ToastContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import Select from '../components/common/Select';
import DataTable from '../components/common/DataTable';
import Pagination from '../components/common/Pagination';
import { MOVEMENT_TYPES } from '../utils/constants';
import { formatCurrency, formatDateTime, getMovementTypeMeta } from '../utils/formatters';

const MovementsPage = () => {
  const { showToast } = useToast();
  const [movements, setMovements] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [loading, setLoading] = useState(true);

  const loadMovements = useCallback(async () => {
    setLoading(true);
    try {
      const res = await transactionService.list({ type: typeFilter, page, limit });
      setMovements(res.data || []);
      setMeta(res.meta || { page: 1, limit, total: (res.data || []).length, totalPages: 1 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, page, limit, showToast]);

  useEffect(() => {
    loadMovements();
  }, [loadMovements]);

  const columns = [
    {
      key: 'transactionDate',
      label: 'Date & Time',
      render: (row) => (
        <span className="text-muted" style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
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
      key: 'type',
      label: 'Type',
      render: (row) => {
        const typeMeta = getMovementTypeMeta(row.type);
        return <Badge variant={typeMeta.variant}>{typeMeta.label}</Badge>;
      },
    },
    {
      key: 'quantity',
      label: 'Prev → Updated (Qty)',
      align: 'right',
      render: (row) => (
        <span className="mono fw-semibold">
          {row.previousStock ?? row.previousQuantity} → {row.updatedStock ?? row.newQuantity} (
          {row.quantity})
        </span>
      ),
    },
    {
      key: 'totalValue',
      label: 'Value',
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
      key: 'reason',
      label: 'Reason',
      render: (row) => row.reason || '—',
    },
    {
      key: 'performedBy',
      label: 'Operator',
      render: (row) => row.performedBy?.name || 'System',
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Stock Movements</h2>
          <p>Complete MongoDB audit trail of every stock receipt, dispatch, and adjustment.</p>
        </div>
        <Button variant="secondary" size="sm" onClick={loadMovements}>
          <RefreshCw size={14} />
          Refresh
        </Button>
      </div>

      <Card noBodyPadding>
        <div className="toolbar">
          <div className="toolbar-filters">
            <Select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              options={[{ value: '', label: 'All Movement Types' }, ...MOVEMENT_TYPES]}
            />
          </div>
          <span className="text-muted" style={{ fontSize: '0.8rem' }}>
            {meta.total} event(s)
          </span>
        </div>

        <DataTable
          columns={columns}
          data={movements}
          loading={loading}
          emptyIcon={ArrowLeftRight}
          emptyTitle="No movement logs yet"
          emptyDescription="Use Stock In, Stock Out, or Adjust on any SKU to record stock activity."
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
  );
};

export default MovementsPage;
