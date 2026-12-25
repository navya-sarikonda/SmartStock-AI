import { Link } from 'react-router-dom';
import { ReceiptText } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import EmptyState from '../common/EmptyState';
import { formatCurrency, formatDateTime, getMovementTypeMeta } from '../../utils/formatters';

const RecentTransactionsPanel = ({ transactions = [] }) => {
  return (
    <Card
      title="Recent Transactions"
      subtitle="Inventory movements with estimated stock value impact"
      headerRight={
        <Link to="/reports" className="text-secondary" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
          Full Report →
        </Link>
      }
      noBodyPadding
    >
      {transactions.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No transactions recorded"
          description="Inbound and outbound stock entries will appear here with value totals."
        />
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Product</th>
                <th>Type</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Est. Value</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => {
                const meta = getMovementTypeMeta(tx.type);
                return (
                  <tr key={tx._id}>
                    <td className="mono text-secondary">{tx.referenceCode || '—'}</td>
                    <td>
                      <div className="fw-semibold">{tx.product?.name || 'Removed SKU'}</div>
                      <div className="mono text-muted">{tx.product?.sku || '—'}</div>
                    </td>
                    <td>
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </td>
                    <td className="text-right mono">
                      {tx.quantity} {tx.product?.unit || ''}
                    </td>
                    <td className="text-right mono fw-semibold">
                      {formatCurrency(tx.estimatedValue)}
                    </td>
                    <td className="text-muted" style={{ fontSize: '0.78rem' }}>
                      {formatDateTime(tx.createdAt)}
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

export default RecentTransactionsPanel;

