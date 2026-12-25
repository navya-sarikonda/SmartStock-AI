import mongoose from 'mongoose';
import Product from '../models/Product.js';
import StockTransaction from '../models/StockTransaction.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { removeProductAlerts, syncProductAlert } from '../services/notificationService.js';
import { buildCompanyFilter, getUserCompanyName } from '../utils/companyScope.js';

const SORT_ALLOWLIST = {
  '-createdAt': { createdAt: -1 },
  createdAt: { createdAt: 1 },
  '-updatedAt': { updatedAt: -1 },
  name: { name: 1 },
  '-name': { name: -1 },
  sku: { sku: 1 },
  '-sku': { sku: -1 },
  quantity: { quantity: 1 },
  '-quantity': { quantity: -1 },
  purchasePrice: { purchasePrice: 1 },
  '-purchasePrice': { purchasePrice: -1 },
  sellingPrice: { sellingPrice: 1 },
  '-sellingPrice': { sellingPrice: -1 },
};

const validatePriceAndStockNumbers = ({ quantity, minStockLevel, purchasePrice, sellingPrice }) => {
  const checks = [
    ['Quantity', quantity],
    ['Minimum stock level', minStockLevel],
    ['Purchase price', purchasePrice],
    ['Selling price', sellingPrice],
  ];
  for (const [label, value] of checks) {
    if (value !== undefined) {
      const num = Number(value);
      if (!Number.isFinite(num) || num < 0) {
        throw new ApiError(400, `${label} must be a non-negative number.`);
      }
    }
  }
};

export const listProducts = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    supplier = '',
    status = '',
    page = 1,
    limit = 10,
    sort = '-createdAt',
  } = req.query;

  const filter = { ...buildCompanyFilter(req.user) };
  if (search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { sku: regex }, { description: regex }];
  }
  if (category && mongoose.Types.ObjectId.isValid(category)) {
    filter.category = category;
  }
  if (supplier && mongoose.Types.ObjectId.isValid(supplier)) {
    filter.supplier = supplier;
  }
  if (['in_stock', 'low_stock', 'out_of_stock'].includes(status)) {
    filter.status = status;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 10));
  const skip = (pageNum - 1) * limitNum;
  const sortOption = SORT_ALLOWLIST[sort] || { createdAt: -1 };

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name code color')
      .populate('supplier', 'name code leadTimeDays')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum),
    Product.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(200, items, 'Products retrieved', {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    })
  );
});

export const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    _id: req.params.id,
    ...buildCompanyFilter(req.user),
  })
    .populate('category', 'name code color description')
    .populate('supplier', 'name code contactPerson email phone address leadTimeDays');

  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const movements = await StockTransaction.find({ product: product._id })
    .populate('performedBy', 'name email role')
    .sort({ transactionDate: -1, createdAt: -1 })
    .limit(20);

  res.status(200).json(new ApiResponse(200, { product, movements }, 'Product retrieved'));
});

export const createProduct = asyncHandler(async (req, res) => {
  const {
    sku,
    name,
    description = '',
    category,
    supplier,
    quantity = 0,
    minStockLevel = 10,
    unit = 'pcs',
    purchasePrice,
    unitCost,
    sellingPrice,
    location,
  } = req.body;

  const resolvedPurchasePrice =
    purchasePrice !== undefined ? Number(purchasePrice) : Number(unitCost ?? 0);
  const resolvedSellingPrice =
    sellingPrice !== undefined ? Number(sellingPrice) : resolvedPurchasePrice;

  validatePriceAndStockNumbers({
    quantity,
    minStockLevel,
    purchasePrice: resolvedPurchasePrice,
    sellingPrice: resolvedSellingPrice,
  });

  if (!String(sku || '').trim()) {
    throw new ApiError(400, 'Product ID / SKU is required.');
  }
  if (!String(name || '').trim()) {
    throw new ApiError(400, 'Product name is required.');
  }

  const product = await Product.create({
    companyName: getUserCompanyName(req.user),
    sku: String(sku).trim().toUpperCase(),
    name: String(name).trim(),
    description: String(description || '').trim(),
    category,
    supplier: supplier || null,
    quantity: Number(quantity),
    minStockLevel: Number(minStockLevel),
    unit: String(unit || 'pcs').trim(),
    purchasePrice: resolvedPurchasePrice,
    sellingPrice: resolvedSellingPrice,
    unitCost: resolvedPurchasePrice,
    location,
    lastRestockedAt: Number(quantity) > 0 ? new Date() : null,
  });

  if (Number(quantity) > 0) {
    await StockTransaction.create({
      companyName: getUserCompanyName(req.user),
      product: product._id,
      type: 'IN',
      quantity: Number(quantity),
      previousStock: 0,
      updatedStock: Number(quantity),
      supplier: product.supplier || null,
      purchasePrice: resolvedPurchasePrice,
      totalValue: Number((Number(quantity) * resolvedPurchasePrice).toFixed(2)),
      transactionDate: new Date(),
      referenceNumber: 'INITIAL-STOCK',
      reason: 'Initial inventory entry',
      lowStockTriggered: Number(quantity) <= Number(minStockLevel),
      performedBy: req.user?._id || null,
    });
  }

  await product.populate([
    { path: 'category', select: 'name code color' },
    { path: 'supplier', select: 'name code leadTimeDays' },
  ]);

  await syncProductAlert(product);

  res.status(201).json(new ApiResponse(201, product, 'Product created successfully'));
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    _id: req.params.id,
    ...buildCompanyFilter(req.user),
  });
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const previousQuantity = product.quantity;
  const resolvedPurchasePrice =
    req.body.purchasePrice !== undefined
      ? Number(req.body.purchasePrice)
      : req.body.unitCost !== undefined
      ? Number(req.body.unitCost)
      : undefined;

  validatePriceAndStockNumbers({
    quantity: req.body.quantity,
    minStockLevel: req.body.minStockLevel,
    purchasePrice: resolvedPurchasePrice,
    sellingPrice: req.body.sellingPrice,
  });

  const allowedFields = [
    'sku',
    'name',
    'description',
    'category',
    'supplier',
    'quantity',
    'minStockLevel',
    'unit',
    'sellingPrice',
    'location',
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      if (field === 'supplier' && req.body[field] === '') {
        product.supplier = null;
      } else if (field === 'sku') {
        product.sku = String(req.body.sku).trim().toUpperCase();
      } else if (['quantity', 'minStockLevel', 'sellingPrice'].includes(field)) {
        product[field] = Number(req.body[field]);
      } else {
        product[field] = req.body[field];
      }
    }
  }

  if (resolvedPurchasePrice !== undefined) {
    product.purchasePrice = resolvedPurchasePrice;
    product.unitCost = resolvedPurchasePrice;
  }

  await product.save();

  if (req.body.quantity !== undefined && Number(req.body.quantity) !== previousQuantity) {
    await StockTransaction.create({
      companyName: getUserCompanyName(req.user),
      product: product._id,
      type: 'ADJUSTMENT',
      quantity: Math.abs(product.quantity - previousQuantity) || 1,
      previousStock: previousQuantity,
      updatedStock: product.quantity,
      supplier: product.supplier || null,
      purchasePrice: product.purchasePrice ?? product.unitCost ?? 0,
      totalValue: Number(
        (
          Math.abs(product.quantity - previousQuantity) *
          (product.purchasePrice ?? product.unitCost ?? 0)
        ).toFixed(2)
      ),
      transactionDate: new Date(),
      referenceNumber: 'MANUAL-EDIT',
      reason: 'Quantity updated via product edit form',
      lowStockTriggered: product.quantity <= product.minStockLevel,
      performedBy: req.user?._id || null,
    });
  }

  await product.populate([
    { path: 'category', select: 'name code color' },
    { path: 'supplier', select: 'name code leadTimeDays' },
  ]);

  await syncProductAlert(product);

  res.status(200).json(new ApiResponse(200, product, 'Product updated successfully'));
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOneAndDelete({
    _id: req.params.id,
    ...buildCompanyFilter(req.user),
  });
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  await StockTransaction.deleteMany({ product: product._id });
  await removeProductAlerts(product._id);

  res.status(200).json(new ApiResponse(200, { id: req.params.id }, 'Product deleted successfully'));
});
