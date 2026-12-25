import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getDashboardSummary } from '../services/analyticsService.js';

export const getDashboardOverview = asyncHandler(async (req, res) => {
  const summary = await getDashboardSummary(req.user);
  res.status(200).json(new ApiResponse(200, summary, 'Dashboard summary retrieved'));
});

