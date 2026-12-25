import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import Card from '../common/Card';

const MonthlyStockChart = ({ data = [] }) => {
  const hasActivity = data.some((d) => d.stockIn > 0 || d.stockOut > 0);

  return (
    <Card
      title="Monthly Stock In & Stock Out"
      subtitle="Inbound vs. outbound unit movement over the past 6 months"
    >
      {!hasActivity ? (
        <div className="chart-empty">
          No stock movement activity recorded in the last 6 months yet.
        </div>
      ) : (
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(37, 99, 235, 0.05)' }}
                contentStyle={{
                  borderRadius: 10,
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 10px 24px -10px rgba(15, 23, 42, 0.16)',
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
              <Bar dataKey="stockIn" name="Stock In" fill="#2563eb" radius={[5, 5, 0, 0]} maxBarSize={32} />
              <Bar dataKey="stockOut" name="Stock Out" fill="#0ea5e9" radius={[5, 5, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
};

export default MonthlyStockChart;

