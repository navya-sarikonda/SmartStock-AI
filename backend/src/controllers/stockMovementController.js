import StockTransaction from '../models/StockTransaction.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildCompanyFilter, getUserCompanyName } from '../utils/companyScope.js';
import { recordStockAdjustment } from '../services/inventoryService.js';

export const listStockMovements = asyncHandler(async (req, res) => {
  const { type = '', productId = '', page = 1, limit = 30 } = req.query;
  const filter = { ...buildCompanyFilter(req.user) };
  if (type) filter.type = type;
  if (productId) filter.product = productId;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 30));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    StockTransaction.find(filter)
      .populate('product', 'sku name unit purchasePrice')
      .populate('supplier', 'name code')
      .populate('performedBy', 'name email role')
      .sort({ transactionDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    StockTransaction.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(200, items, 'Stock movements retrieved', {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    })
  );
});

export const createStockMovement = asyncHandler(async (req, res) => {
  const result = await recordStockAdjustment({
    ...req.body,
    userId: req.user?._id || null,
    companyName: getUserCompanyName(req.user),
  });

  res
    .status(201)
    .json(new ApiResponse(201, result, 'Stock movement recorded successfully'));
});
