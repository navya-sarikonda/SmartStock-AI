import Product from '../models/Product.js';
import StockTransaction from '../models/StockTransaction.js';
import { buildCompanyFilter } from '../utils/companyScope.js';
import { calculateReorderSuggestion } from './notificationService.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const mapProductSummary = (p) => ({
  sku: p.sku,
  name: p.name,
  category: p.category?.name || 'Uncategorized',
  supplier: p.supplier?.companyName || p.supplier?.name || 'Unassigned',
  leadTimeDays: p.supplier?.leadTimeDays ?? null,
  quantity: p.quantity,
  minStockLevel: p.minStockLevel,
  unit: p.unit || 'pcs',
  purchasePrice: Number(p.purchasePrice ?? p.unitCost ?? 0),
  sellingPrice: Number(p.sellingPrice ?? p.purchasePrice ?? p.unitCost ?? 0),
  status: p.status,
});

export const getLowStockProducts = async (user) => {
  const companyFilter = buildCompanyFilter(user);
  const products = await Product.find({
    ...companyFilter,
    status: 'low_stock',
  })
    .populate('category', 'name')
    .populate('supplier', 'name companyName leadTimeDays')
    .sort({ quantity: 1 })
    .limit(20)
    .lean();

  return {
    count: products.length,
    products: products.map((p) => ({
      ...mapProductSummary(p),
      suggestedReorderQty: calculateReorderSuggestion(p.quantity, p.minStockLevel),
    })),
  };
};

export const getOutOfStockProducts = async (user) => {
  const companyFilter = buildCompanyFilter(user);
  const products = await Product.find({
    ...companyFilter,
    status: 'out_of_stock',
  })
    .populate('category', 'name')
    .populate('supplier', 'name companyName leadTimeDays')
    .sort({ name: 1 })
    .limit(20)
    .lean();

  return {
    count: products.length,
    products: products.map((p) => ({
      ...mapProductSummary(p),
      suggestedReorderQty: calculateReorderSuggestion(p.quantity, p.minStockLevel),
    })),
  };
};

export const getReorderRecommendations = async (user) => {
  const companyFilter = buildCompanyFilter(user);
  const products = await Product.find({
    ...companyFilter,
    status: { $in: ['out_of_stock', 'low_stock'] },
  })
    .populate('category', 'name')
    .populate('supplier', 'name companyName leadTimeDays')
    .sort({ quantity: 1 })
    .limit(20)
    .lean();

  const recommendations = products.map((p) => {
    const qty = calculateReorderSuggestion(p.quantity, p.minStockLevel);
    const unitCost = Number(p.purchasePrice ?? p.unitCost ?? 0);
    return {
      ...mapProductSummary(p),
      suggestedReorderQty: qty,
      estimatedReorderCost: Number((qty * unitCost).toFixed(2)),
    };
  });

  return {
    count: recommendations.length,
    totalEstimatedCost: Number(
      recommendations.reduce((sum, r) => sum + r.estimatedReorderCost, 0).toFixed(2)
    ),
    note: 'Suggested reorder targets 2x minimum stock level to restore a safe buffer.',
    recommendations,
  };
};

export const getTotalInventory = async (user) => {
  const companyFilter = buildCompanyFilter(user);
  const products = await Product.find(companyFilter).select('quantity status').lean();

  let totalUnits = 0;
  let healthyCount = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  for (const p of products) {
    totalUnits += p.quantity;
    if (p.status === 'in_stock') healthyCount += 1;
    else if (p.status === 'low_stock') lowStockCount += 1;
    else if (p.status === 'out_of_stock') outOfStockCount += 1;
  }

  return {
    totalProducts: products.length,
    totalUnitsAvailable: totalUnits,
    healthyStockProducts: healthyCount,
    lowStockProducts: lowStockCount,
    outOfStockProducts: outOfStockCount,
  };
};

export const getInventoryValue = async (user) => {
  const companyFilter = buildCompanyFilter(user);
  const products = await Product.find(companyFilter)
    .select('quantity purchasePrice sellingPrice unitCost')
    .lean();

  let totalCostValue = 0;
  let totalPotentialRevenue = 0;

  for (const p of products) {
    const cost = Number(p.purchasePrice ?? p.unitCost ?? 0);
    const selling = Number(p.sellingPrice ?? cost);
    totalCostValue += p.quantity * cost;
    totalPotentialRevenue += p.quantity * selling;
  }

  return {
    totalProducts: products.length,
    totalInventoryValueAtCost: Number(totalCostValue.toFixed(2)),
    potentialSalesValue: Number(totalPotentialRevenue.toFixed(2)),
    currency: 'USD',
  };
};

export const getStockTransactions = async (user, limit = 10) => {
  const safeLimit = Math.min(20, Math.max(1, Number(limit) || 10));
  const companyFilter = buildCompanyFilter(user);
  const transactions = await StockTransaction.find(companyFilter)
    .populate('product', 'sku name unit')
    .populate('supplier', 'name companyName')
    .sort({ transactionDate: -1, createdAt: -1 })
    .limit(safeLimit)
    .lean();

  return {
    count: transactions.length,
    transactions: transactions.map((tx) => ({
      type: tx.type,
      sku: tx.product?.sku || 'N/A',
      productName: tx.product?.name || 'Removed SKU',
      quantity: tx.quantity,
      unit: tx.product?.unit || '',
      previousStock: tx.previousStock,
      updatedStock: tx.updatedStock,
      totalValue: Number(tx.totalValue || 0),
      reason: tx.reason || '',
      referenceNumber: tx.referenceNumber || '',
      supplier: tx.supplier?.companyName || tx.supplier?.name || null,
      date: tx.transactionDate || tx.createdAt,
    })),
  };
};

export const getStockInOutSummary = async (user) => {
  const companyFilter = buildCompanyFilter(user);
  const agg = await StockTransaction.aggregate([
    { $match: companyFilter },
    {
      $group: {
        _id: '$type',
        count: { $sum: 1 },
        totalQuantity: { $sum: '$quantity' },
        totalValue: { $sum: '$totalValue' },
      },
    },
  ]);

  const byType = {
    IN: { transactions: 0, totalUnits: 0, totalValue: 0 },
    OUT: { transactions: 0, totalUnits: 0, totalValue: 0 },
    ADJUSTMENT: { transactions: 0, totalUnits: 0, totalValue: 0 },
  };

  for (const row of agg) {
    if (byType[row._id]) {
      byType[row._id] = {
        transactions: row.count,
        totalUnits: row.totalQuantity,
        totalValue: Number((row.totalValue || 0).toFixed(2)),
      };
    }
  }

  return {
    stockIn: byType.IN,
    stockOut: byType.OUT,
    adjustments: byType.ADJUSTMENT,
    netUnitFlow: byType.IN.totalUnits - byType.OUT.totalUnits,
  };
};

export const getHighestQuantityProducts = async (user, limit = 5) => {
  const safeLimit = Math.min(15, Math.max(1, Number(limit) || 5));
  const companyFilter = buildCompanyFilter(user);
  const products = await Product.find(companyFilter)
    .populate('category', 'name')
    .populate('supplier', 'name companyName')
    .sort({ quantity: -1 })
    .limit(safeLimit)
    .lean();

  return {
    count: products.length,
    products: products.map(mapProductSummary),
  };
};

export const getCategoryInventorySummary = async (user) => {
  const companyFilter = buildCompanyFilter(user);
  const products = await Product.find(companyFilter)
    .populate('category', 'name code')
    .lean();

  const map = new Map();
  for (const p of products) {
    const name = p.category?.name || 'Uncategorized';
    const curr = map.get(name) || { name, skuCount: 0, totalUnits: 0, totalValue: 0 };
    curr.skuCount += 1;
    curr.totalUnits += p.quantity;
    curr.totalValue = Number(
      (curr.totalValue + p.quantity * Number(p.purchasePrice ?? p.unitCost ?? 0)).toFixed(2)
    );
    map.set(name, curr);
  }

  const categories = Array.from(map.values()).sort((a, b) => b.totalUnits - a.totalUnits);
  return {
    highestCategory: categories[0] || null,
    categories,
  };
};

export const getProductDetails = async (user, searchTerm = '') => {
  const cleaned = String(searchTerm || '').trim();
  if (!cleaned) {
    return { found: false, message: 'No product name or SKU specified.', products: [] };
  }

  const companyFilter = buildCompanyFilter(user);
  const regex = new RegExp(escapeRegex(cleaned), 'i');
  const products = await Product.find({
    ...companyFilter,
    $or: [{ sku: regex }, { name: regex }, { description: regex }],
  })
    .populate('category', 'name')
    .populate('supplier', 'name companyName leadTimeDays email phone')
    .limit(5)
    .lean();

  return {
    found: products.length > 0,
    query: cleaned,
    products: products.map(mapProductSummary),
  };
};

export const AI_TOOL_REGISTRY = {
  getLowStockProducts,
  getOutOfStockProducts,
  getReorderRecommendations,
  getTotalInventory,
  getInventoryValue,
  getStockTransactions,
  getStockInOutSummary,
  getHighestQuantityProducts,
  getCategoryInventorySummary,
  getProductDetails,
};

