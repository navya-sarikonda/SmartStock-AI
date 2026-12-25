import { Link } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  SlidersHorizontal,
  ArrowLeftRight,
} from 'lucide-react';
import Card from '../common/Card';
import EmptyState from '../common/EmptyState';
import { formatDateTime } from '../../utils/formatters';

const ICON_MAP = {
  IN: { Icon: ArrowDownToLine, cls: 'in', verb: 'Received' },
  OUT: { Icon: ArrowUpFromLine, cls: 'out', verb: 'Dispatched' },
  ADJUSTMENT: { Icon: SlidersHorizontal, cls: 'adj', verb: 'Adjusted' },
  TRANSFER: { Icon: ArrowLeftRight, cls: 'transfer', verb: 'Transferred' },
};

const RecentActivitiesPanel = ({ movements = [] }) => {
  return (
    <Card
      title="Recent Stock Activities"
      subtitle="Latest warehouse operations logged by your team"
      headerRight={
        <Link to="/movements" className="text-secondary" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
          View All →
        </Link>
      }
      noBodyPadding
    >
      {movements.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="No recent activities"
          description="Stock In, Stock Out, and cycle count entries will appear here."
        />
      ) : (
        <div className="activity-list">
          {movements.map((mov) => {
            const meta = ICON_MAP[mov.type] || ICON_MAP.TRANSFER;
            const Icon = meta.Icon;
            return (
              <div key={mov._id} className="activity-item">
                <div className="activity-left">
                  <div className={`activity-dot ${meta.cls}`}>
                    <Icon size={15} />
                  </div>
                  <div className="activity-meta">
                    <strong>
                      {meta.verb} {mov.product?.name || 'Removed SKU'}
                    </strong>
                    <span>
                      <span className="mono">{mov.product?.sku || '—'}</span> · by{' '}
                      {mov.performedBy?.name || 'System'}
                      {mov.reason ? ` · ${mov.reason}` : ''}
                    </span>
                  </div>
                </div>
                <div className="activity-right">
                  <strong>
                    {mov.type === 'OUT' ? '-' : mov.type === 'IN' ? '+' : ''}
                    {mov.quantity} {mov.product?.unit || ''}
                  </strong>
                  <span>{formatDateTime(mov.createdAt)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
};

export default RecentActivitiesPanel;

