import { Link } from 'react-router-dom';
import { PackagePlus } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import EmptyState from '../common/EmptyState';
import { formatCurrency, formatDateTime, getStockStatusMeta } from '../../utils/formatters';

const RecentlyAddedPanel = ({ products = [] }) => {
  return (
    <Card
      title="Recently Added Products"
      subtitle="Newest SKUs added to the catalog"
      headerRight={
        <Link to="/inventory" className="text-secondary" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
          All Products →
        </Link>
      }
      noBodyPadding
    >
      {products.length === 0 ? (
        <EmptyState
          icon={PackagePlus}
          title="No products added yet"
          description="Create your first product from the Products page."
        />
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th className="text-right">Unit Cost</th>
                <th>Status</th>
                <th>Added</th>
              </tr>
            </thead>
            <tbody>
              {products.map((item) => {
                const statusMeta = getStockStatusMeta(item.status);
                return (
                  <tr key={item._id}>
                    <td>
                      <div className="fw-semibold">{item.name}</div>
                      <div className="mono text-muted">{item.sku}</div>
                    </td>
                    <td>
                      <span className="badge badge-neutral">
                        {item.category?.name || 'Uncategorized'}
                      </span>
                    </td>
                    <td className="text-right mono">{formatCurrency(item.unitCost)}</td>
                    <td>
                      <Badge variant={statusMeta.variant} dot>
                        {statusMeta.label}
                      </Badge>
                    </td>
                    <td className="text-muted" style={{ fontSize: '0.78rem' }}>
                      {formatDateTime(item.createdAt)}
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

export default RecentlyAddedPanel;

