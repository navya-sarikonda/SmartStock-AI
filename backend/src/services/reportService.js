import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Supplier from '../models/Supplier.js';
import StockTransaction from '../models/StockTransaction.js';
import { calculateReorderSuggestion } from './notificationService.js';
import { buildCompanyFilter, getUserCompanyName } from '../utils/companyScope.js';
import ApiError from '../utils/ApiError.js';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const REPORT_TYPES = [
  'current-stock',
  'low-stock',
  'out-of-stock',
  'stock-in',
  'stock-out',
  'product-wise',
  'supplier-wise',
  'monthly',
];

const parseDateRange = (startDate, endDate) => {
  const match = {};
  if (startDate) {
    const start = new Date(startDate);
    if (!Number.isNaN(start.getTime())) {
      start.setHours(0, 0, 0, 0);
      match.$gte = start;
    }
  }
  if (endDate) {
    const end = new Date(endDate);
    if (!Number.isNaN(end.getTime())) {
      end.setHours(23, 59, 59, 999);
      match.$lte = end;
    }
  }
  return Object.keys(match).length > 0 ? match : null;
};

const matchesSearch = (row, search) => {
  if (!search) return true;
  const needle = search.toLowerCase();
  return Object.values(row).some((val) =>
    val !== null && val !== undefined && String(val).toLowerCase().includes(needle)
  );
};

const sortRows = (rows, sortBy = '', sortOrder = 'desc') => {
  if (!sortBy) return rows;
  const dir = sortOrder === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const av = a[sortBy];
    const bv = b[sortBy];
    if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
    return String(av ?? '').localeCompare(String(bv ?? '')) * dir;
  });
};

const buildProductReport = async ({
  companyFilter,
  mode,
  categoryId,
  productId,
  search,
  sortBy,
  sortOrder,
}) => {
  const filter = { ...companyFilter };
  if (mode === 'low-stock') filter.status = 'low_stock';
  if (mode === 'out-of-stock') filter.status = 'out_of_stock';
  if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) filter.category = categoryId;
  if (productId && mongoose.Types.ObjectId.isValid(productId)) filter._id = productId;

  const products = await Product.find(filter)
    .populate('category', 'name code color')
    .populate('supplier', 'name companyName code leadTimeDays')
    .sort({ quantity: mode === 'current-stock' ? -1 : 1, name: 1 })
    .lean();

  let rows = products.map((p) => {
    const purchasePrice = Number(p.purchasePrice ?? p.unitCost ?? 0);
    const sellingPrice = Number(p.sellingPrice ?? purchasePrice);
    const totalValue = Number((p.quantity * purchasePrice).toFixed(2));
    const suggestedReorderQty =
      p.quantity <= p.minStockLevel ? calculateReorderSuggestion(p.quantity, p.minStockLevel) : 0;
    const estimatedReorderCost = Number((suggestedReorderQty * purchasePrice).toFixed(2));

    return {
      sku: p.sku,
      name: p.name,
      category: p.category?.name || 'Uncategorized',
      supplier: p.supplier?.companyName || p.supplier?.name || 'Unassigned',
      unit: p.unit || 'pcs',
      quantity: p.quantity,
      minStockLevel: p.minStockLevel,
      purchasePrice,
      sellingPrice,
      totalValue,
      suggestedReorderQty,
      estimatedReorderCost,
      status:
        p.status === 'out_of_stock'
          ? 'Out of Stock'
          : p.status === 'low_stock'
          ? 'Low Stock'
          : 'In Stock',
      dateAdded: p.createdAt ? new Date(p.createdAt).toISOString().slice(0, 10) : '',
    };
  });

  rows = rows.filter((r) => matchesSearch(r, search));
  rows = sortRows(rows, sortBy, sortOrder);

  const totalUnits = rows.reduce((s, r) => s + r.quantity, 0);
  const totalValue = Number(rows.reduce((s, r) => s + r.totalValue, 0).toFixed(2));
  const totalReorderCost = Number(rows.reduce((s, r) => s + r.estimatedReorderCost, 0).toFixed(2));

  const categoryTotals = new Map();
  for (const r of rows) {
    const curr = categoryTotals.get(r.category) || { name: r.category, value: 0, count: 0 };
    curr.value = Number((curr.value + r.totalValue).toFixed(2));
    curr.count += 1;
    categoryTotals.set(r.category, curr);
  }

  const baseCols = [
    { key: 'sku', label: 'SKU' },
    { key: 'name', label: 'Product Name' },
    { key: 'category', label: 'Category' },
    { key: 'supplier', label: 'Supplier' },
    { key: 'quantity', label: 'Quantity', align: 'right', type: 'number' },
    { key: 'minStockLevel', label: 'Min Level', align: 'right', type: 'number' },
    { key: 'unit', label: 'Unit' },
    { key: 'purchasePrice', label: 'Purchase Price', align: 'right', type: 'currency' },
  ];

  const columns =
    mode === 'current-stock'
      ? [
          ...baseCols,
          { key: 'sellingPrice', label: 'Selling Price', align: 'right', type: 'currency' },
          { key: 'totalValue', label: 'Total Value', align: 'right', type: 'currency' },
          { key: 'status', label: 'Status' },
        ]
      : [
          ...baseCols,
          { key: 'suggestedReorderQty', label: 'Suggested Reorder', align: 'right', type: 'number' },
          { key: 'estimatedReorderCost', label: 'Est. Reorder Cost', align: 'right', type: 'currency' },
          { key: 'status', label: 'Status' },
        ];

  const titles = {
    'current-stock': 'Current Stock Report',
    'low-stock': 'Low Stock Report',
    'out-of-stock': 'Out of Stock Report',
  };

  return {
    title: titles[mode],
    columns,
    rows,
    summary: [
      { label: 'Total Products', value: rows.length, type: 'number' },
      { label: 'Total Units', value: totalUnits, type: 'number' },
      {
        label: mode === 'current-stock' ? 'Inventory Value' : 'Est. Reorder Cost',
        value: mode === 'current-stock' ? totalValue : totalReorderCost,
        type: 'currency',
      },
      {
        label: 'Alert SKUs',
        value: rows.filter((r) => r.status !== 'In Stock').length,
        type: 'number',
      },
    ],
    chart: {
      type: 'bar',
      title: mode === 'current-stock' ? 'Valuation by Category' : 'Reorder Cost by Category',
      xKey: 'name',
      series: [{ key: 'value', name: 'Value (USD)', color: '#2563eb' }],
      data: Array.from(categoryTotals.values()).map((c) => ({
        name: c.name,
        value:
          mode === 'current-stock'
            ? c.value
            : Number(
                rows
                  .filter((r) => r.category === c.name)
                  .reduce((s, r) => s + r.estimatedReorderCost, 0)
                  .toFixed(2)
              ),
      })),
    },
  };
};

const buildTransactionReport = async ({
  companyFilter,
  txType,
  startDate,
  endDate,
  categoryId,
  productId,
  search,
  sortBy,
  sortOrder,
}) => {
  const filter = { ...companyFilter, type: txType };
  const dateFilter = parseDateRange(startDate, endDate);
  if (dateFilter) filter.transactionDate = dateFilter;

  if (productId && mongoose.Types.ObjectId.isValid(productId)) {
    filter.product = productId;
  } else if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
    const catProducts = await Product.find({ category: categoryId }).select('_id').lean();
    filter.product = { $in: catProducts.map((p) => p._id) };
  }

  const transactions = await StockTransaction.find(filter)
    .populate({
      path: 'product',
      select: 'sku name unit purchasePrice unitCost category',
      populate: { path: 'category', select: 'name' },
    })
    .populate('supplier', 'name companyName code')
    .populate('performedBy', 'name')
    .sort({ transactionDate: -1, createdAt: -1 })
    .lean();

  let rows = transactions.map((tx) => {
    const unitPrice = Number(
      tx.purchasePrice || tx.product?.purchasePrice || tx.product?.unitCost || 0
    );
    const totalValue = Number((tx.totalValue || tx.quantity * unitPrice).toFixed(2));
    return {
      date: tx.transactionDate
        ? new Date(tx.transactionDate).toISOString().slice(0, 16).replace('T', ' ')
        : '',
      sku: tx.product?.sku || 'N/A',
      name: tx.product?.name || 'Removed SKU',
      category: tx.product?.category?.name || 'Uncategorized',
      supplier: tx.supplier?.companyName || tx.supplier?.name || '—',
      quantity: tx.quantity,
      unit: tx.product?.unit || '',
      previousStock: tx.previousStock,
      updatedStock: tx.updatedStock,
      unitPrice,
      totalValue,
      reason: tx.reason || '—',
      referenceNumber: tx.referenceNumber || '—',
      operator: tx.performedBy?.name || 'System',
      alert: tx.lowStockTriggered ? 'Triggered' : 'Normal',
    };
  });

  rows = rows.filter((r) => matchesSearch(r, search));
  rows = sortRows(rows, sortBy, sortOrder);

  const totalUnits = rows.reduce((s, r) => s + r.quantity, 0);
  const totalValue = Number(rows.reduce((s, r) => s + r.totalValue, 0).toFixed(2));
  const alertsTriggered = rows.filter((r) => r.alert === 'Triggered').length;

  const dailyMap = new Map();
  for (const r of rows) {
    const day = r.date.slice(0, 10) || 'Unknown';
    const curr = dailyMap.get(day) || { date: day, quantity: 0, value: 0 };
    curr.quantity += r.quantity;
    curr.value = Number((curr.value + r.totalValue).toFixed(2));
    dailyMap.set(day, curr);
  }

  const columns =
    txType === 'IN'
      ? [
          { key: 'date', label: 'Date' },
          { key: 'sku', label: 'SKU' },
          { key: 'name', label: 'Product Name' },
          { key: 'supplier', label: 'Supplier' },
          { key: 'quantity', label: 'Qty Received', align: 'right', type: 'number' },
          { key: 'previousStock', label: 'Prev Stock', align: 'right', type: 'number' },
          { key: 'updatedStock', label: 'Updated Stock', align: 'right', type: 'number' },
          { key: 'unitPrice', label: 'Purchase Price', align: 'right', type: 'currency' },
          { key: 'totalValue', label: 'Total Cost', align: 'right', type: 'currency' },
          { key: 'referenceNumber', label: 'Reference' },
        ]
      : [
          { key: 'date', label: 'Date' },
          { key: 'sku', label: 'SKU' },
          { key: 'name', label: 'Product Name' },
          { key: 'quantity', label: 'Qty Dispatched', align: 'right', type: 'number' },
          { key: 'previousStock', label: 'Prev Stock', align: 'right', type: 'number' },
          { key: 'updatedStock', label: 'Updated Stock', align: 'right', type: 'number' },
          { key: 'reason', label: 'Reason' },
          { key: 'referenceNumber', label: 'Reference' },
          { key: 'alert', label: 'Low Stock Alert' },
          { key: 'operator', label: 'Operator' },
        ];

  return {
    title: txType === 'IN' ? 'Stock In Report' : 'Stock Out Report',
    columns,
    rows,
    summary: [
      { label: 'Transactions', value: rows.length, type: 'number' },
      { label: txType === 'IN' ? 'Units Received' : 'Units Dispatched', value: totalUnits, type: 'number' },
      { label: txType === 'IN' ? 'Total Purchase Value' : 'Est. Dispatch Value', value: totalValue, type: 'currency' },
      { label: 'Alerts Triggered', value: alertsTriggered, type: 'number' },
    ],
    chart: {
      type: 'bar',
      title: txType === 'IN' ? 'Daily Stock In Units' : 'Daily Stock Out Units',
      xKey: 'date',
      series: [
        {
          key: 'quantity',
          name: txType === 'IN' ? 'Units Received' : 'Units Dispatched',
          color: txType === 'IN' ? '#059669' : '#dc2626',
        },
      ],
      data: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
    },
  };
};

const buildProductWiseReport = async ({
  companyFilter,
  startDate,
  endDate,
  categoryId,
  productId,
  search,
  sortBy,
  sortOrder,
}) => {
  const prodFilter = { ...companyFilter };
  if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) prodFilter.category = categoryId;
  if (productId && mongoose.Types.ObjectId.isValid(productId)) prodFilter._id = productId;

  const txMatch = { ...companyFilter };
  const dateFilter = parseDateRange(startDate, endDate);
  if (dateFilter) txMatch.transactionDate = dateFilter;

  const [products, txStats] = await Promise.all([
    Product.find(prodFilter)
      .populate('category', 'name')
      .populate('supplier', 'name companyName')
      .lean(),
    StockTransaction.aggregate([
      { $match: txMatch },
      {
        $group: {
          _id: '$product',
          stockIn: { $sum: { $cond: [{ $eq: ['$type', 'IN'] }, '$quantity', 0] } },
          stockOut: { $sum: { $cond: [{ $eq: ['$type', 'OUT'] }, '$quantity', 0] } },
          inValue: { $sum: { $cond: [{ $eq: ['$type', 'IN'] }, '$totalValue', 0] } },
          txCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const txMap = new Map(txStats.map((t) => [String(t._id), t]));

  let rows = products.map((p) => {
    const stat = txMap.get(String(p._id)) || { stockIn: 0, stockOut: 0, inValue: 0, txCount: 0 };
    const cost = Number(p.purchasePrice ?? p.unitCost ?? 0);
    const selling = Number(p.sellingPrice ?? cost);
    const marginPct = selling > 0 ? Number((((selling - cost) / selling) * 100).toFixed(1)) : 0;

    return {
      sku: p.sku,
      name: p.name,
      category: p.category?.name || 'Uncategorized',
      supplier: p.supplier?.companyName || p.supplier?.name || 'Unassigned',
      currentQty: p.quantity,
      totalIn: stat.stockIn,
      totalOut: stat.stockOut,
      netFlow: stat.stockIn - stat.stockOut,
      inventoryValue: Number((p.quantity * cost).toFixed(2)),
      potentialRevenue: Number((p.quantity * selling).toFixed(2)),
      marginPct,
      transactions: stat.txCount,
    };
  });

  rows = rows.filter((r) => matchesSearch(r, search));
  rows = sortRows(rows, sortBy, sortOrder);

  return {
    title: 'Product-wise Report',
    columns: [
      { key: 'sku', label: 'SKU' },
      { key: 'name', label: 'Product Name' },
      { key: 'category', label: 'Category' },
      { key: 'currentQty', label: 'On Hand', align: 'right', type: 'number' },
      { key: 'totalIn', label: 'Total In', align: 'right', type: 'number' },
      { key: 'totalOut', label: 'Total Out', align: 'right', type: 'number' },
      { key: 'netFlow', label: 'Net Flow', align: 'right', type: 'number' },
      { key: 'inventoryValue', label: 'Cost Value', align: 'right', type: 'currency' },
      { key: 'potentialRevenue', label: 'Sales Value', align: 'right', type: 'currency' },
      { key: 'marginPct', label: 'Margin %', align: 'right', type: 'percent' },
    ],
    rows,
    summary: [
      { label: 'Products Analyzed', value: rows.length, type: 'number' },
      { label: 'Total Stock In', value: rows.reduce((s, r) => s + r.totalIn, 0), type: 'number' },
      { label: 'Total Stock Out', value: rows.reduce((s, r) => s + r.totalOut, 0), type: 'number' },
      {
        label: 'Total Cost Value',
        value: Number(rows.reduce((s, r) => s + r.inventoryValue, 0).toFixed(2)),
        type: 'currency',
      },
    ],
    chart: {
      type: 'bar',
      title: 'Top Products: Stock In vs Stock Out',
      xKey: 'sku',
      series: [
        { key: 'totalIn', name: 'Stock In', color: '#2563eb' },
        { key: 'totalOut', name: 'Stock Out', color: '#0ea5e9' },
      ],
      data: rows.slice(0, 12),
    },
  };
};

const buildSupplierWiseReport = async ({
  companyFilter,
  ownerFilter,
  startDate,
  endDate,
  search,
  sortBy,
  sortOrder,
}) => {
  const txMatch = { ...companyFilter, type: 'IN', supplier: { $ne: null } };
  const dateFilter = parseDateRange(startDate, endDate);
  if (dateFilter) txMatch.transactionDate = dateFilter;

  const [suppliers, productAgg, txAgg] = await Promise.all([
    Supplier.find(ownerFilter).sort({ name: 1 }).lean(),
    Product.aggregate([
      { $match: { ...companyFilter, supplier: { $ne: null } } },
      {
        $group: {
          _id: '$supplier',
          skuCount: { $sum: 1 },
          totalUnits: { $sum: '$quantity' },
          stockValue: {
            $sum: { $multiply: ['$quantity', { $ifNull: ['$purchasePrice', '$unitCost'] }] },
          },
        },
      },
    ]),
    StockTransaction.aggregate([
      { $match: txMatch },
      {
        $group: {
          _id: '$supplier',
          receiptCount: { $sum: 1 },
          unitsReceived: { $sum: '$quantity' },
          totalSpend: { $sum: '$totalValue' },
        },
      },
    ]),
  ]);

  const prodMap = new Map(productAgg.map((p) => [String(p._id), p]));
  const txMap = new Map(txAgg.map((t) => [String(t._id), t]));

  let rows = suppliers.map((s) => {
    const prod = prodMap.get(String(s._id)) || { skuCount: 0, totalUnits: 0, stockValue: 0 };
    const tx = txMap.get(String(s._id)) || { receiptCount: 0, unitsReceived: 0, totalSpend: 0 };
    return {
      code: s.code,
      company: s.companyName || s.name,
      contact: s.name,
      email: s.email || '—',
      skuCount: prod.skuCount,
      totalUnits: prod.totalUnits,
      stockValue: Number((prod.stockValue || 0).toFixed(2)),
      receiptCount: tx.receiptCount,
      unitsReceived: tx.unitsReceived,
      totalSpend: Number((tx.totalSpend || 0).toFixed(2)),
      leadTimeDays: s.leadTimeDays ?? 0,
      status: s.status === 'active' ? 'Active' : 'Inactive',
    };
  });

  rows = rows.filter((r) => matchesSearch(r, search));
  rows = sortRows(rows, sortBy, sortOrder);

  return {
    title: 'Supplier-wise Report',
    columns: [
      { key: 'code', label: 'Supplier ID' },
      { key: 'company', label: 'Company / Vendor' },
      { key: 'contact', label: 'Contact' },
      { key: 'skuCount', label: 'SKUs', align: 'right', type: 'number' },
      { key: 'totalUnits', label: 'On-Hand Units', align: 'right', type: 'number' },
      { key: 'stockValue', label: 'Stock Value', align: 'right', type: 'currency' },
      { key: 'receiptCount', label: 'Receipts', align: 'right', type: 'number' },
      { key: 'totalSpend', label: 'Total Spend', align: 'right', type: 'currency' },
      { key: 'leadTimeDays', label: 'Lead (d)', align: 'right', type: 'number' },
      { key: 'status', label: 'Status' },
    ],
    rows,
    summary: [
      { label: 'Suppliers', value: rows.length, type: 'number' },
      { label: 'Linked SKUs', value: rows.reduce((s, r) => s + r.skuCount, 0), type: 'number' },
      {
        label: 'Total Stock Value',
        value: Number(rows.reduce((s, r) => s + r.stockValue, 0).toFixed(2)),
        type: 'currency',
      },
      {
        label: 'Total Purchase Spend',
        value: Number(rows.reduce((s, r) => s + r.totalSpend, 0).toFixed(2)),
        type: 'currency',
      },
    ],
    chart: {
      type: 'bar',
      title: 'Purchase Spend & Stock Value by Supplier',
      xKey: 'code',
      series: [
        { key: 'stockValue', name: 'On-Hand Value', color: '#2563eb' },
        { key: 'totalSpend', name: 'Inbound Spend', color: '#059669' },
      ],
      data: rows,
    },
  };
};

const buildMonthlyReport = async ({
  companyFilter,
  startDate,
  endDate,
  categoryId,
  productId,
  sortBy,
  sortOrder,
}) => {
  const match = { ...companyFilter };
  const dateFilter = parseDateRange(startDate, endDate);
  if (dateFilter) match.transactionDate = dateFilter;
  if (productId && mongoose.Types.ObjectId.isValid(productId)) {
    match.product = new mongoose.Types.ObjectId(productId);
  } else if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
    const catProducts = await Product.find({ category: categoryId }).select('_id').lean();
    match.product = { $in: catProducts.map((p) => p._id) };
  }

  const agg = await StockTransaction.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          year: { $year: '$transactionDate' },
          month: { $month: '$transactionDate' },
        },
        stockInQty: { $sum: { $cond: [{ $eq: ['$type', 'IN'] }, '$quantity', 0] } },
        stockInValue: { $sum: { $cond: [{ $eq: ['$type', 'IN'] }, '$totalValue', 0] } },
        stockOutQty: { $sum: { $cond: [{ $eq: ['$type', 'OUT'] }, '$quantity', 0] } },
        stockOutValue: { $sum: { $cond: [{ $eq: ['$type', 'OUT'] }, '$totalValue', 0] } },
        adjustments: { $sum: { $cond: [{ $eq: ['$type', 'ADJUSTMENT'] }, '$quantity', 0] } },
        txCount: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  let rows = agg.map((entry) => ({
    period: `${entry._id.year}-${String(entry._id.month).padStart(2, '0')}`,
    monthLabel: `${MONTH_LABELS[entry._id.month - 1]} ${entry._id.year}`,
    stockInQty: entry.stockInQty,
    stockInValue: Number((entry.stockInValue || 0).toFixed(2)),
    stockOutQty: entry.stockOutQty,
    stockOutValue: Number((entry.stockOutValue || 0).toFixed(2)),
    adjustments: entry.adjustments,
    netUnits: entry.stockInQty - entry.stockOutQty,
    txCount: entry.txCount,
  }));

  rows = sortRows(rows, sortBy, sortOrder);

  return {
    title: 'Monthly Inventory Report',
    columns: [
      { key: 'monthLabel', label: 'Month' },
      { key: 'txCount', label: 'Transactions', align: 'right', type: 'number' },
      { key: 'stockInQty', label: 'Stock In Qty', align: 'right', type: 'number' },
      { key: 'stockInValue', label: 'Stock In Value', align: 'right', type: 'currency' },
      { key: 'stockOutQty', label: 'Stock Out Qty', align: 'right', type: 'number' },
      { key: 'stockOutValue', label: 'Stock Out Value', align: 'right', type: 'currency' },
      { key: 'adjustments', label: 'Adjustments', align: 'right', type: 'number' },
      { key: 'netUnits', label: 'Net Units', align: 'right', type: 'number' },
    ],
    rows,
    summary: [
      { label: 'Months Covered', value: rows.length, type: 'number' },
      { label: 'Total Stock In', value: rows.reduce((s, r) => s + r.stockInQty, 0), type: 'number' },
      { label: 'Total Stock Out', value: rows.reduce((s, r) => s + r.stockOutQty, 0), type: 'number' },
      {
        label: 'Total Inbound Value',
        value: Number(rows.reduce((s, r) => s + r.stockInValue, 0).toFixed(2)),
        type: 'currency',
      },
    ],
    chart: {
      type: 'bar',
      title: 'Monthly Stock In vs Stock Out',
      xKey: 'monthLabel',
      series: [
        { key: 'stockInQty', name: 'Stock In', color: '#2563eb' },
        { key: 'stockOutQty', name: 'Stock Out', color: '#0ea5e9' },
      ],
      data: [...rows].sort((a, b) => a.period.localeCompare(b.period)),
    },
  };
};

export const generateInventoryReport = async (params) => {
  const {
    user = null,
    type = 'current-stock',
    startDate = '',
    endDate = '',
    categoryId = '',
    productId = '',
    search = '',
    sortBy = '',
    sortOrder = 'desc',
  } = params;

  const companyFilter = user ? buildCompanyFilter(user) : {};
  const ownerFilter = user ? { ownerCompany: getUserCompanyName(user) } : {};

  if (!REPORT_TYPES.includes(type)) {
    throw new ApiError(400, `Invalid report type "${type}".`);
  }

  let report;
  if (type === 'current-stock' || type === 'low-stock' || type === 'out-of-stock') {
    report = await buildProductReport({
      companyFilter,
      mode: type,
      categoryId,
      productId,
      search,
      sortBy,
      sortOrder,
    });
  } else if (type === 'stock-in' || type === 'stock-out') {
    report = await buildTransactionReport({
      companyFilter,
      txType: type === 'stock-in' ? 'IN' : 'OUT',
      startDate,
      endDate,
      categoryId,
      productId,
      search,
      sortBy,
      sortOrder,
    });
  } else if (type === 'product-wise') {
    report = await buildProductWiseReport({
      companyFilter,
      startDate,
      endDate,
      categoryId,
      productId,
      search,
      sortBy,
      sortOrder,
    });
  } else if (type === 'supplier-wise') {
    report = await buildSupplierWiseReport({
      companyFilter,
      ownerFilter,
      startDate,
      endDate,
      search,
      sortBy,
      sortOrder,
    });
  } else {
    report = await buildMonthlyReport({
      companyFilter,
      startDate,
      endDate,
      categoryId,
      productId,
      sortBy,
      sortOrder,
    });
  }

  return {
    reportType: type,
    generatedAt: new Date().toISOString(),
    filters: { startDate, endDate, categoryId, productId, search, sortBy, sortOrder },
    ...report,
  };
};

