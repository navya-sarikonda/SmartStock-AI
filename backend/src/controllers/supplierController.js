import Supplier from '../models/Supplier.js';
import Product from '../models/Product.js';
import StockTransaction from '../models/StockTransaction.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildCompanyFilter, getUserCompanyName } from '../utils/companyScope.js';

const normalizeSuppliedProducts = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

export const listSuppliers = asyncHandler(async (req, res) => {
  const { search = '', status = '', page = 1, limit = 50 } = req.query;
  const companyFilter = buildCompanyFilter(req.user);
  const ownerFilter = { ownerCompany: getUserCompanyName(req.user) };
  const filter = { ...ownerFilter };
  if (search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { name: regex },
      { companyName: regex },
      { code: regex },
      { contactPerson: regex },
      { email: regex },
      { phone: regex },
    ];
  }
  if (['active', 'inactive'].includes(status)) {
    filter.status = status;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [suppliers, total, productAgg, txAgg] = await Promise.all([
    Supplier.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    Supplier.countDocuments(filter),
    Product.aggregate([
      { $match: companyFilter },
      {
        $group: {
          _id: '$supplier',
          productCount: { $sum: 1 },
          totalUnits: { $sum: '$quantity' },
        },
      },
    ]),
    StockTransaction.aggregate([
      { $match: { ...companyFilter, supplier: { $ne: null } } },
      {
        $group: {
          _id: '$supplier',
          transactionCount: { $sum: 1 },
          totalPurchaseValue: { $sum: '$totalValue' },
        },
      },
    ]),
  ]);

  const productMap = new Map(productAgg.map((c) => [String(c._id), c]));
  const txMap = new Map(txAgg.map((t) => [String(t._id), t]));

  const result = suppliers.map((supplier) => {
    const key = String(supplier._id);
    const prodStats = productMap.get(key);
    const txStats = txMap.get(key);
    return {
      ...supplier,
      productCount: prodStats?.productCount || 0,
      totalUnitsSupplied: prodStats?.totalUnits || 0,
      transactionCount: txStats?.transactionCount || 0,
      totalPurchaseValue: Number((txStats?.totalPurchaseValue || 0).toFixed(2)),
    };
  });

  res.status(200).json(
    new ApiResponse(200, result, 'Suppliers retrieved', {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    })
  );
});

export const getSupplierById = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findOne({
    _id: req.params.id,
    ownerCompany: getUserCompanyName(req.user),
  }).lean();
  if (!supplier) {
    throw new ApiError(404, 'Supplier not found.');
  }

  const companyFilter = buildCompanyFilter(req.user);
  const products = await Product.find({ ...companyFilter, supplier: supplier._id })
    .populate('category', 'name code color')
    .sort({ name: 1 })
    .lean();

  const productIds = products.map((p) => p._id);

  const transactions = await StockTransaction.find({
    ...companyFilter,
    $or: [{ supplier: supplier._id }, { product: { $in: productIds } }],
  })
    .populate('product', 'sku name unit')
    .populate('performedBy', 'name email')
    .sort({ transactionDate: -1, createdAt: -1 })
    .limit(30)
    .lean();

  const totalPurchaseValue = transactions
    .filter((tx) => tx.type === 'IN')
    .reduce((sum, tx) => sum + Number(tx.totalValue || 0), 0);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        supplier,
        products,
        transactions,
        stats: {
          productCount: products.length,
          transactionCount: transactions.length,
          totalPurchaseValue: Number(totalPurchaseValue.toFixed(2)),
        },
      },
      'Supplier details retrieved'
    )
  );
});

export const createSupplier = asyncHandler(async (req, res) => {
  const payload = {
    ownerCompany: getUserCompanyName(req.user),
    code: String(req.body.code || '').trim().toUpperCase(),
    name: String(req.body.name || '').trim(),
    companyName: String(req.body.companyName || '').trim(),
    contactPerson: String(req.body.contactPerson || req.body.name || '').trim(),
    email: String(req.body.email || '').trim().toLowerCase(),
    phone: String(req.body.phone || '').trim(),
    address: String(req.body.address || '').trim(),
    suppliedProducts: normalizeSuppliedProducts(req.body.suppliedProducts),
    leadTimeDays: Number(req.body.leadTimeDays ?? 7),
    status: ['active', 'inactive'].includes(req.body.status) ? req.body.status : 'active',
    registrationDate: req.body.registrationDate ? new Date(req.body.registrationDate) : new Date(),
  };

  if (!payload.code || !payload.name) {
    throw new ApiError(400, 'Supplier ID and Supplier Name are required.');
  }

  const supplier = await Supplier.create(payload);
  res.status(201).json(new ApiResponse(201, supplier, 'Supplier created successfully'));
});

export const updateSupplier = asyncHandler(async (req, res) => {
  const update = {};
  const fields = [
    'code',
    'name',
    'companyName',
    'contactPerson',
    'email',
    'phone',
    'address',
    'leadTimeDays',
    'status',
    'registrationDate',
  ];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      if (field === 'code') update.code = String(req.body.code).trim().toUpperCase();
      else if (field === 'email') update.email = String(req.body.email).trim().toLowerCase();
      else if (field === 'leadTimeDays') update.leadTimeDays = Number(req.body.leadTimeDays);
      else if (field === 'registrationDate') update.registrationDate = new Date(req.body.registrationDate);
      else update[field] = req.body[field];
    }
  }

  if (req.body.suppliedProducts !== undefined) {
    update.suppliedProducts = normalizeSuppliedProducts(req.body.suppliedProducts);
  }

  const supplier = await Supplier.findOneAndUpdate(
    { _id: req.params.id, ownerCompany: getUserCompanyName(req.user) },
    update,
    {
      new: true,
      runValidators: true,
    }
  );

  if (!supplier) {
    throw new ApiError(404, 'Supplier not found.');
  }

  res.status(200).json(new ApiResponse(200, supplier, 'Supplier updated successfully'));
});

export const deleteSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findOneAndDelete({
    _id: req.params.id,
    ownerCompany: getUserCompanyName(req.user),
  });
  if (!supplier) {
    throw new ApiError(404, 'Supplier not found.');
  }

  await Product.updateMany({ supplier: req.params.id }, { $set: { supplier: null } });

  res.status(200).json(new ApiResponse(200, { id: req.params.id }, 'Supplier deleted successfully'));
});
