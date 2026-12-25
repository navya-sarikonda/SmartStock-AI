import { Link } from 'react-router-dom';
import { ArrowLeftRight } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import EmptyState from '../common/EmptyState';
import { formatDateTime, getMovementTypeMeta } from '../../utils/formatters';

const RecentMovementsPanel = ({ movements = [] }) => {
  return (
    <Card
      title="Recent Stock Movements"
      subtitle="Latest inbound, outbound, and count adjustments"
      headerRight={
        <Link to="/movements" className="text-secondary" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
          Full Audit Log →
        </Link>
      }
      noBodyPadding
    >
      {movements.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="No movements recorded yet"
          description="Stock receipts, dispatches, and cycle counts will appear here."
        />
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Type</th>
                <th className="text-right">Qty</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((mov) => {
                const meta = getMovementTypeMeta(mov.type);
                return (
                  <tr key={mov._id}>
                    <td>
                      <div className="fw-semibold">{mov.product?.name || 'Removed SKU'}</div>
                      <div className="mono text-muted">{mov.product?.sku || '—'}</div>
                    </td>
                    <td>
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </td>
                    <td className="text-right mono">
                      {mov.quantity} {mov.product?.unit || ''}
                    </td>
                    <td className="text-muted" style={{ fontSize: '0.8rem' }}>
                      {formatDateTime(mov.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
};

export default RecentMovementsPanel;

