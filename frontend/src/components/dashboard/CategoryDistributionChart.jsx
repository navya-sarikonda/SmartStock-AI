import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import Card from '../common/Card';
import { formatCurrency } from '../../utils/formatters';

const FALLBACK_COLORS = ['#2563eb', '#0ea5e9', '#0f172a', '#059669', '#d97706', '#7c3aed'];

const CategoryDistributionChart = ({ data = [] }) => {
  const chartData = data.map((item, idx) => ({
    name: item.name,
    value: item.itemCount,
    totalUnits: item.totalUnits,
    totalValue: item.totalValue,
    color: item.color || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
  }));

  return (
    <Card
      title="Product Category Distribution"
      subtitle="SKU count across registered categories"
    >
      {chartData.length === 0 ? (
        <div className="chart-empty">Add categories and products to view distribution.</div>
      ) : (
        <>
          <div className="chart-container-sm">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={94}
                  paddingAngle={2}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} stroke="#ffffff" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, _name, props) => [
                    `${value} SKUs (${formatCurrency(props.payload.totalValue)})`,
                    props.payload.name,
                  ]}
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 24px -10px rgba(15, 23, 42, 0.16)',
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-legend-list">
            {chartData.map((entry) => (
              <span key={entry.name} className="chart-legend-item">
                <span className="chart-legend-dot" style={{ backgroundColor: entry.color }} />
                <span>
                  {entry.name} ({entry.value})
                </span>
              </span>
            ))}
          </div>
        </>
      )}
    </Card>
  );
};

export default CategoryDistributionChart;

