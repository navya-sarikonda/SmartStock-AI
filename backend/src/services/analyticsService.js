import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Supplier from '../models/Supplier.js';
import StockTransaction from '../models/StockTransaction.js';
import { buildCompanyFilter, getUserCompanyName } from '../utils/companyScope.js';
import { calculateReorderSuggestion, syncAllAlerts } from './notificationService.js';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const buildLastSixMonthsBuckets = () => {
  const buckets = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    const key = `${year}-${String(month).padStart(2, '0')}`;
    buckets.push({
      key,
      label: `${MONTH_LABELS[month - 1]} ${String(year).slice(-2)}`,
      stockIn: 0,
      stockOut: 0,
      adjustments: 0,
    });
  }
  return buckets;
};

export const getDashboardSummary = async (user = null) => {
  const companyFilter = user ? buildCompanyFilter(user) : {};
  const ownerFilter = user ? { ownerCompany: getUserCompanyName(user) } : {};

  const sixMonthsStart = new Date();
  sixMonthsStart.setUTCMonth(sixMonthsStart.getUTCMonth() - 5);
  sixMonthsStart.setUTCDate(1);
  sixMonthsStart.setUTCHours(0, 0, 0, 0);

  const [
    totalProducts,
    totalCategories,
    totalSuppliers,
    activeSuppliers,
    products,
    recentMovementsRaw,
    recentTransactionsRaw,
    recentlyAddedProducts,
    lowStockProductsRaw,
    categoryBreakdown,
    monthlyMovementsAgg,
  ] = await Promise.all([
    Product.countDocuments(companyFilter),
    Category.countDocuments(companyFilter),
    Supplier.countDocuments(ownerFilter),
    Supplier.countDocuments({ ...ownerFilter, status: 'active' }),
    Product.find(companyFilter).select('quantity purchasePrice unitCost status').lean(),
    StockTransaction.find(companyFilter)
      .populate('product', 'sku name unit purchasePrice unitCost')
      .populate('supplier', 'name')
      .populate('performedBy', 'name role')
      .sort({ transactionDate: -1, createdAt: -1 })
      .limit(8)
      .lean(),
    StockTransaction.find({ ...companyFilter, type: { $in: ['IN', 'OUT', 'ADJUSTMENT'] } })
      .populate({
        path: 'product',
        select: 'sku name unit purchasePrice unitCost supplier',
        populate: { path: 'supplier', select: 'name' },
      })
      .populate('supplier', 'name')
      .populate('performedBy', 'name')
      .sort({ transactionDate: -1, createdAt: -1 })
      .limit(10)
      .lean(),
    Product.find(companyFilter)
      .populate('category', 'name code color')
      .populate('supplier', 'name')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Product.find({ ...companyFilter, status: { $in: ['low_stock', 'out_of_stock'] } })
      .populate('category', 'name code color')
      .populate('supplier', 'name leadTimeDays')
      .sort({ quantity: 1 })
      .limit(10)
      .lean(),
    Product.aggregate([
      { $match: companyFilter },
      {
        $group: {
          _id: '$category',
          itemCount: { $sum: 1 },
          totalUnits: { $sum: '$quantity' },
          totalValue: {
            $sum: {
              $multiply: ['$quantity', { $ifNull: ['$purchasePrice', '$unitCost'] }],
            },
          },
          healthyCount: {
            $sum: { $cond: [{ $eq: ['$status', 'in_stock'] }, 1, 0] },
          },
          lowStockCount: {
            $sum: { $cond: [{ $eq: ['$status', 'low_stock'] }, 1, 0] },
          },
          outOfStockCount: {
            $sum: { $cond: [{ $eq: ['$status', 'out_of_stock'] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          categoryId: '$_id',
          name: { $ifNull: ['$category.name', 'Uncategorized'] },
          code: { $ifNull: ['$category.code', 'GEN'] },
          color: { $ifNull: ['$category.color', '#2563eb'] },
          itemCount: 1,
          totalUnits: 1,
          totalValue: { $round: ['$totalValue', 2] },
          healthyCount: 1,
          lowStockCount: 1,
          outOfStockCount: 1,
        },
      },
      { $sort: { itemCount: -1, totalValue: -1 } },
    ]),
    StockTransaction.aggregate([
      { $match: { ...companyFilter, transactionDate: { $gte: sixMonthsStart } } },
      {
        $group: {
          _id: {
            year: { $year: '$transactionDate' },
            month: { $month: '$transactionDate' },
            type: '$type',
          },
          totalQty: { $sum: '$quantity' },
        },
      },
    ]),
  ]);

  let totalUnits = 0;
  let totalInventoryValue = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  for (const item of products) {
    const cost = item.purchasePrice ?? item.unitCost ?? 0;
    totalUnits += item.quantity;
    totalInventoryValue += item.quantity * cost;
    if (item.status === 'low_stock') lowStockCount += 1;
    if (item.status === 'out_of_stock') outOfStockCount += 1;
  }

  const healthyStockCount = Math.max(0, totalProducts - lowStockCount - outOfStockCount);

  const buckets = buildLastSixMonthsBuckets();
  const bucketMap = new Map(buckets.map((b) => [b.key, b]));

  for (const row of monthlyMovementsAgg) {
    const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
    const bucket = bucketMap.get(key);
    if (!bucket) continue;
    if (row._id.type === 'IN') bucket.stockIn += row.totalQty;
    else if (row._id.type === 'OUT') bucket.stockOut += row.totalQty;
    else if (row._id.type === 'ADJUSTMENT') bucket.adjustments += row.totalQty;
  }

  const monthlyStockFlow = buckets.map((b) => ({
    month: b.label,
    stockIn: b.stockIn,
    stockOut: b.stockOut,
    adjustments: b.adjustments,
  }));

  const inventoryOverview = [
    { name: 'Healthy Stock', count: healthyStockCount, color: '#059669' },
    { name: 'Low Stock', count: lowStockCount, color: '#d97706' },
    { name: 'Out of Stock', count: outOfStockCount, color: '#dc2626' },
  ];

  const recentMovements = recentMovementsRaw.map((tx) => ({
    ...tx,
    previousQuantity: tx.previousStock,
    newQuantity: tx.updatedStock,
    referenceCode: tx.referenceNumber,
    createdAt: tx.transactionDate || tx.createdAt,
  }));

  const recentTransactions = recentTransactionsRaw.map((tx) => {
    const unitCost = Number(
      tx.purchasePrice || tx.product?.purchasePrice || tx.product?.unitCost || 0
    );
    const estimatedValue = Number((tx.totalValue || tx.quantity * unitCost).toFixed(2));
    return {
      _id: tx._id,
      type: tx.type,
      quantity: tx.quantity,
      previousStock: tx.previousStock,
      updatedStock: tx.updatedStock,
      previousQuantity: tx.previousStock,
      newQuantity: tx.updatedStock,
      referenceCode: tx.referenceNumber || '',
      referenceNumber: tx.referenceNumber || '',
      reason: tx.reason || '',
      notes: tx.notes || '',
      estimatedValue,
      lowStockTriggered: Boolean(tx.lowStockTriggered),
      createdAt: tx.transactionDate || tx.createdAt,
      product: tx.product
        ? {
            _id: tx.product._id,
            sku: tx.product.sku,
            name: tx.product.name,
            unit: tx.product.unit,
            supplierName: tx.supplier?.name || tx.product.supplier?.name || 'Unassigned',
          }
        : null,
      performedBy: tx.performedBy?.name || 'System',
    };
  });

  await syncAllAlerts(companyFilter);

  const lowStockProducts = lowStockProductsRaw.map((item) => ({
    ...item,
    suggestedReorderQty: calculateReorderSuggestion(item.quantity, item.minStockLevel),
  }));

  return {
    kpis: {
      totalProducts,
      totalCategories,
      totalSuppliers,
      activeSuppliers,
      totalUnits,
      totalInventoryValue: Number(totalInventoryValue.toFixed(2)),
      lowStockCount,
      outOfStockCount,
      healthyStockCount,
    },
    monthlyStockFlow,
    categoryBreakdown,
    inventoryOverview,
    lowStockProducts,
    recentlyAddedProducts,
    recentMovements,
    recentTransactions,
  };
};
