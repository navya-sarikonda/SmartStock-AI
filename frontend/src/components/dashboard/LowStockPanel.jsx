import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import EmptyState from '../common/EmptyState';
import { getStockStatusMeta } from '../../utils/formatters';

const LowStockPanel = ({ items = [] }) => {
  return (
    <Card
      title="Low & Out-of-Stock Alerts"
      subtitle="Items at or below minimum stock level with reorder suggestions"
      headerRight={
        <Link to="/notifications" className="text-secondary" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
          View All Alerts →
        </Link>
      }
      noBodyPadding
    >
      {items.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="All stock levels healthy"
          description="No SKUs are currently at or below their minimum stock threshold."
        />
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product / SKU</th>
                <th className="text-right">Qty / Min</th>
                <th className="text-right">Suggested Reorder</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const meta = getStockStatusMeta(item.status);
                const reorderQty =
                  item.suggestedReorderQty ??
                  Math.max(item.minStockLevel * 2 - item.quantity, Math.max(item.minStockLevel, 1));
                return (
                  <tr key={item._id}>
                    <td>
                      <div className="fw-semibold">{item.name}</div>
                      <div className="mono text-muted">{item.sku}</div>
                    </td>
                    <td className="text-right mono">
                      {item.quantity} / {item.minStockLevel} {item.unit}
                    </td>
                    <td className="text-right mono fw-semibold" style={{ color: '#2563eb' }}>
                      +{reorderQty} {item.unit}
                    </td>
                    <td>
                      <Badge variant={meta.variant} dot>
                        {meta.label}
                      </Badge>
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

export default LowStockPanel;
