import mongoose from 'mongoose';
import StockTransaction from '../models/StockTransaction.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildCompanyFilter, getUserCompanyName } from '../utils/companyScope.js';
import { recordStockAdjustment } from '../services/inventoryService.js';

export const listStockTransactions = asyncHandler(async (req, res) => {
  const { type = '', productId = '', page = 1, limit = 30 } = req.query;
  const filter = { ...buildCompanyFilter(req.user) };
  if (['IN', 'OUT', 'ADJUSTMENT', 'TRANSFER'].includes(type)) {
    filter.type = type;
  }
  if (productId && mongoose.Types.ObjectId.isValid(productId)) {
    filter.product = productId;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 30));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    StockTransaction.find(filter)
      .populate('product', 'sku name unit status quantity minStockLevel purchasePrice')
      .populate('supplier', 'name code')
      .populate('performedBy', 'name email role')
      .sort({ transactionDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    StockTransaction.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(200, items, 'Stock transactions retrieved', {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    })
  );
});

const handleCreate = async (req, res, forcedType = null) => {
  const type = forcedType || req.body.type;
  if (!['IN', 'OUT', 'ADJUSTMENT', 'TRANSFER'].includes(type)) {
    throw new ApiError(400, 'Valid transaction type is required (IN, OUT, ADJUSTMENT, TRANSFER).');
  }

  if (type === 'OUT' && !String(req.body.reason || '').trim()) {
    throw new ApiError(400, 'Please provide a reason for Stock Out.');
  }

  const result = await recordStockAdjustment({
    ...req.body,
    type,
    userId: req.user?._id || null,
    companyName: getUserCompanyName(req.user),
  });

  const message = result.lowStockAlert
    ? `Transaction recorded. ${result.lowStockAlert.message}`
    : type === 'IN'
    ? 'Stock In recorded successfully.'
    : type === 'OUT'
    ? 'Stock Out recorded successfully.'
    : 'Stock adjustment recorded successfully.';

  res.status(201).json(new ApiResponse(201, result, message));
};

export const createStockTransaction = asyncHandler(async (req, res) => {
  await handleCreate(req, res, null);
});

export const createStockIn = asyncHandler(async (req, res) => {
  await handleCreate(req, res, 'IN');
});

export const createStockOut = asyncHandler(async (req, res) => {
  await handleCreate(req, res, 'OUT');
});

