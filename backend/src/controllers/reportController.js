import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { generateInventoryReport, REPORT_TYPES } from '../services/reportService.js';

export const getReportTypes = asyncHandler(async (_req, res) => {
  res.status(200).json(new ApiResponse(200, REPORT_TYPES, 'Supported report types retrieved'));
});

export const getReport = asyncHandler(async (req, res) => {
  const report = await generateInventoryReport({
    user: req.user,
    type: req.query.type || 'current-stock',
    startDate: req.query.startDate || '',
    endDate: req.query.endDate || '',
    categoryId: req.query.categoryId || '',
    productId: req.query.productId || '',
    search: req.query.search || '',
    sortBy: req.query.sortBy || '',
    sortOrder: req.query.sortOrder || 'desc',
  });

  res.status(200).json(new ApiResponse(200, report, `${report.title} generated`));
});

