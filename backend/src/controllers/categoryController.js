import Category from '../models/Category.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildCompanyFilter, getUserCompanyName } from '../utils/companyScope.js';

export const listCategories = asyncHandler(async (req, res) => {
  const companyFilter = buildCompanyFilter(req.user);
  const [categories, counts] = await Promise.all([
    Category.find(companyFilter).sort({ name: 1 }).lean(),
    Product.aggregate([
      { $match: companyFilter },
      { $group: { _id: '$category', productCount: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.productCount]));
  const result = categories.map((category) => ({
    ...category,
    productCount: countMap.get(String(category._id)) || 0,
  }));

  res.status(200).json(new ApiResponse(200, result, 'Categories retrieved'));
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, code, description, color } = req.body;
  const category = await Category.create({
    companyName: getUserCompanyName(req.user),
    name,
    code,
    description,
    color,
  });
  res.status(201).json(new ApiResponse(201, category, 'Category created successfully'));
});

export const updateCategory = asyncHandler(async (req, res) => {
  const companyFilter = buildCompanyFilter(req.user);
  const category = await Category.findOneAndUpdate(
    { _id: req.params.id, ...companyFilter },
    {
      ...(req.body.name !== undefined ? { name: req.body.name } : {}),
      ...(req.body.code !== undefined ? { code: req.body.code } : {}),
      ...(req.body.description !== undefined ? { description: req.body.description } : {}),
      ...(req.body.color !== undefined ? { color: req.body.color } : {}),
    },
    { new: true, runValidators: true }
  );

  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  res.status(200).json(new ApiResponse(200, category, 'Category updated successfully'));
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const companyFilter = buildCompanyFilter(req.user);
  const assignedCount = await Product.countDocuments({
    ...companyFilter,
    category: req.params.id,
  });
  if (assignedCount > 0) {
    throw new ApiError(
      400,
      `Cannot delete category with ${assignedCount} assigned product(s). Reassign them first.`
    );
  }

  const category = await Category.findOneAndDelete({
    _id: req.params.id,
    ...companyFilter,
  });
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  res.status(200).json(new ApiResponse(200, { id: req.params.id }, 'Category deleted'));
});
