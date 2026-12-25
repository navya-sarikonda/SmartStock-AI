import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Supplier from '../models/Supplier.js';
import StockTransaction from '../models/StockTransaction.js';
import ApiError from '../utils/ApiError.js';
import logger from '../utils/logger.js';
import { calculateReorderSuggestion, syncProductAlert } from './notificationService.js';

const isTransactionUnsupportedError = (error) => {
  const msg = String(error?.message || '');
  return (
    msg.includes('Transaction numbers are only allowed on a replica set') ||
    msg.includes('does not support retryable writes') ||
    msg.includes('Standalone') ||
    error?.code === 20
  );
};

const computeStatus = (quantity, minStockLevel) => {
  if (quantity <= 0) return 'out_of_stock';
  if (quantity <= minStockLevel) return 'low_stock';
  return 'in_stock';
};

const executeStockMutation = async (params, session = null) => {
  const {
    productId,
    type,
    quantity,
    supplierId = null,
    purchasePrice,
    transactionDate,
    referenceNumber = '',
    reason = '',
    notes = '',
    userId = null,
  } = params;

  const numericQty = Number(quantity);
  if (!['IN', 'OUT', 'ADJUSTMENT', 'TRANSFER'].includes(type)) {
    throw new ApiError(400, `Unsupported transaction type: ${type}`);
  }
  if (!Number.isFinite(numericQty) || (type === 'ADJUSTMENT' ? numericQty < 0 : numericQty <= 0)) {
    throw new ApiError(
      400,
      type === 'ADJUSTMENT'
        ? 'Adjusted quantity cannot be negative.'
        : 'Quantity must be a positive number.'
    );
  }

  const productFilter = { _id: productId };
  if (params.companyName !== undefined) {
    productFilter.companyName = params.companyName;
  }
  const productQuery = Product.findOne(productFilter);
  if (session) productQuery.session(session);
  const product = await productQuery;

  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const previousStock = product.quantity;
  let updatedStock = previousStock;

  if (type === 'IN') {
    updatedStock = previousStock + numericQty;
    product.lastRestockedAt = transactionDate ? new Date(transactionDate) : new Date();
    if (supplierId && mongoose.Types.ObjectId.isValid(supplierId)) {
      const supFilter = { _id: supplierId };
      if (params.companyName !== undefined) {
        supFilter.ownerCompany = params.companyName;
      }
      const supQuery = Supplier.findOne(supFilter).select('_id');
      if (session) supQuery.session(session);
      const validSupplier = await supQuery;
      if (!validSupplier) {
        throw new ApiError(404, 'Supplier not found in your company workspace.');
      }
      product.supplier = validSupplier._id;
    }
    if (purchasePrice !== undefined && purchasePrice !== '' && Number(purchasePrice) >= 0) {
      product.purchasePrice = Number(purchasePrice);
      product.unitCost = Number(purchasePrice);
    }
  } else if (type === 'OUT') {
    if (previousStock < numericQty) {
      throw new ApiError(
        400,
        `Insufficient stock. Available: ${previousStock} ${product.unit}, requested: ${numericQty} ${product.unit}. Stock cannot become negative.`
      );
    }
    updatedStock = previousStock - numericQty;
  } else if (type === 'ADJUSTMENT') {
    if (numericQty < 0) {
      throw new ApiError(400, 'Adjusted stock quantity cannot be negative.');
    }
    updatedStock = numericQty;
  } else if (type === 'TRANSFER') {
    updatedStock = previousStock;
  }

  // When running without a multi-doc transaction, enforce non-negative OUT atomically
  if (!session && type === 'OUT') {
    const newStatus = computeStatus(previousStock - numericQty, product.minStockLevel);
    const updated = await Product.findOneAndUpdate(
      { _id: product._id, quantity: { $gte: numericQty } },
      { $inc: { quantity: -numericQty }, $set: { status: newStatus } },
      { new: true }
    );
    if (!updated) {
      throw new ApiError(
        400,
        `Insufficient stock for ${product.sku}. Stock cannot become negative.`
      );
    }
    updatedStock = updated.quantity;
    product.quantity = updated.quantity;
    product.status = updated.status;
  } else {
    product.quantity = updatedStock;
    product.status = computeStatus(updatedStock, product.minStockLevel);
    await product.save(session ? { session } : undefined);
  }

  const effectivePrice =
    purchasePrice !== undefined && purchasePrice !== '' && Number(purchasePrice) >= 0
      ? Number(purchasePrice)
      : Number(product.purchasePrice ?? product.unitCost ?? 0);

  const totalValue = Number((numericQty * effectivePrice).toFixed(2));
  const lowStockTriggered = updatedStock <= product.minStockLevel;

  const txDocs = await StockTransaction.create(
    [
      {
        companyName: product.companyName || '',
        product: product._id,
        type,
        quantity: numericQty,
        previousStock,
        updatedStock,
        supplier: supplierId && mongoose.Types.ObjectId.isValid(supplierId) ? supplierId : product.supplier || null,
        purchasePrice: effectivePrice,
        totalValue,
        transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
        referenceNumber: String(referenceNumber || '').trim(),
        reason: String(reason || '').trim(),
        notes: String(notes || '').trim(),
        lowStockTriggered,
        performedBy: userId,
      },
    ],
    session ? { session } : undefined
  );

  const transaction = txDocs[0];
  return { productId: product._id, transactionId: transaction._id, lowStockTriggered, updatedStock, previousStock };
};

export const recordStockAdjustment = async (payload) => {
  const normalizedPayload = {
    productId: payload.productId,
    type: payload.type,
    quantity: payload.quantity,
    supplierId: payload.supplier || payload.supplierId || null,
    purchasePrice: payload.purchasePrice,
    transactionDate: payload.transactionDate || payload.date || null,
    referenceNumber: payload.referenceNumber ?? payload.referenceCode ?? '',
    reason: payload.reason || '',
    notes: payload.notes || '',
    userId: payload.userId || null,
    companyName: payload.companyName,
  };

  let result;
  let usedTransaction = false;

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      result = await executeStockMutation(normalizedPayload, session);
    });
    usedTransaction = true;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (isTransactionUnsupportedError(error)) {
      logger.warn(
        'MongoDB topology does not support multi-document transactions; using atomic conditional update fallback.'
      );
      result = await executeStockMutation(normalizedPayload, null);
    } else {
      throw error;
    }
  } finally {
    await session.endSession();
  }

  const [product, transaction] = await Promise.all([
    Product.findById(result.productId)
      .populate('category', 'name code color')
      .populate('supplier', 'name code leadTimeDays'),
    StockTransaction.findById(result.transactionId)
      .populate('product', 'sku name unit status quantity minStockLevel purchasePrice')
      .populate('supplier', 'name code')
      .populate('performedBy', 'name email role'),
  ]);

  // Persist / resolve real Notification record in MongoDB whenever stock changes
  const notification = await syncProductAlert(product);

  const lowStockAlert = result.lowStockTriggered
    ? {
        notificationId: notification?._id || null,
        severity: product.quantity <= 0 ? 'critical' : 'warning',
        sku: product.sku,
        name: product.name,
        quantity: product.quantity,
        minStockLevel: product.minStockLevel,
        suggestedReorderQty: calculateReorderSuggestion(product.quantity, product.minStockLevel),
        unit: product.unit,
        message:
          product.quantity <= 0
            ? `${product.sku} (${product.name}) is now OUT OF STOCK. Suggested reorder: ${calculateReorderSuggestion(product.quantity, product.minStockLevel)} ${product.unit}.`
            : `Low stock alert: ${product.sku} (${product.name}) is at ${product.quantity} ${product.unit} (minimum: ${product.minStockLevel}). Suggested reorder: ${calculateReorderSuggestion(product.quantity, product.minStockLevel)} ${product.unit}.`,
      }
    : null;

  return {
    product,
    transaction,
    movement: transaction, // Backward compatibility alias
    lowStockAlert,
    usedTransaction,
  };
};

export const buildInventorySnapshot = async () => {
  const [products, recentTransactions] = await Promise.all([
    Product.find()
      .populate('category', 'name code')
      .populate('supplier', 'name leadTimeDays')
      .sort({ quantity: 1 })
      .lean(),
    StockTransaction.find()
      .populate('product', 'sku name unit')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const totalSkus = products.length;
  const totalUnits = products.reduce((sum, p) => sum + p.quantity, 0);
  const totalValue = products.reduce(
    (sum, p) => sum + p.quantity * (p.purchasePrice ?? p.unitCost ?? 0),
    0
  );
  const lowStockItems = products.filter((p) => p.status === 'low_stock');
  const outOfStockItems = products.filter((p) => p.status === 'out_of_stock');

  const categoryMap = new Map();
  for (const p of products) {
    const catName = p.category?.name || 'Uncategorized';
    const curr = categoryMap.get(catName) || { name: catName, skuCount: 0, totalUnits: 0, totalValue: 0 };
    curr.skuCount += 1;
    curr.totalUnits += p.quantity;
    curr.totalValue = Number((curr.totalValue + p.quantity * (p.purchasePrice ?? p.unitCost ?? 0)).toFixed(2));
    categoryMap.set(catName, curr);
  }
  const categoryBreakdown = Array.from(categoryMap.values()).sort(
    (a, b) => b.totalUnits - a.totalUnits
  );

  return {
    totalSkus,
    totalUnits,
    totalValue: Number(totalValue.toFixed(2)),
    lowStockCount: lowStockItems.length,
    outOfStockCount: outOfStockItems.length,
    healthyStockCount: Math.max(0, totalSkus - lowStockItems.length - outOfStockItems.length),
    categoryBreakdown,
    lowStockItems: lowStockItems.slice(0, 15).map((p) => ({
      sku: p.sku,
      name: p.name,
      category: p.category?.name || 'Uncategorized',
      supplier: p.supplier?.name || 'Unassigned',
      quantity: p.quantity,
      minStockLevel: p.minStockLevel,
      unit: p.unit,
      unitCost: p.purchasePrice ?? p.unitCost ?? 0,
      status: p.status,
    })),
    outOfStockItems: outOfStockItems.slice(0, 15).map((p) => ({
      sku: p.sku,
      name: p.name,
      category: p.category?.name || 'Uncategorized',
      supplier: p.supplier?.name || 'Unassigned',
      quantity: p.quantity,
      minStockLevel: p.minStockLevel,
      unit: p.unit,
      unitCost: p.purchasePrice ?? p.unitCost ?? 0,
      status: p.status,
    })),
    criticalItems: [...outOfStockItems, ...lowStockItems].slice(0, 15).map((p) => ({
      sku: p.sku,
      name: p.name,
      category: p.category?.name || 'Uncategorized',
      supplier: p.supplier?.name || 'Unassigned',
      leadTimeDays: p.supplier?.leadTimeDays ?? null,
      quantity: p.quantity,
      minStockLevel: p.minStockLevel,
      unit: p.unit,
      unitCost: p.purchasePrice ?? p.unitCost ?? 0,
      status: p.status,
    })),
    recentMovements: recentTransactions.map((m) => ({
      sku: m.product?.sku || 'N/A',
      name: m.product?.name || 'Removed Item',
      type: m.type,
      quantity: m.quantity,
      previousStock: m.previousStock,
      updatedStock: m.updatedStock,
      reason: m.reason,
      createdAt: m.transactionDate || m.createdAt,
    })),
  };
};
