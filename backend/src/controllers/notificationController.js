import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildCompanyFilter } from '../utils/companyScope.js';
import { syncAllAlerts } from '../services/notificationService.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const companyFilter = buildCompanyFilter(req.user);
  await syncAllAlerts(companyFilter);

  const { filter = 'active', page = 1, limit = 50 } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));
  const skip = (pageNum - 1) * limitNum;

  const query = { ...companyFilter };

  if (filter === 'active') query.resolved = false;
  else if (filter === 'unread') {
    query.resolved = false;
    query.isRead = false;
  } else if (filter === 'out_of_stock') {
    query.resolved = false;
    query.type = 'OUT_OF_STOCK';
  } else if (filter === 'low_stock') {
    query.resolved = false;
    query.type = 'LOW_STOCK';
  } else if (filter === 'resolved') {
    query.resolved = true;
  }

  const [notifications, totalMatching, totalActive, unreadCount, outOfStockCount, lowStockCount, resolvedCount] =
    await Promise.all([
      Notification.find(query)
        .populate({
          path: 'product',
          select: 'sku name unit quantity minStockLevel purchasePrice unitCost status category supplier',
          populate: [
            { path: 'category', select: 'name code color' },
            { path: 'supplier', select: 'name companyName code leadTimeDays' },
          ],
        })
        .populate('readBy', 'name email')
        .sort({ resolved: 1, severity: 1, isRead: 1, updatedAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Notification.countDocuments(query),
      Notification.countDocuments({ ...companyFilter, resolved: false }),
      Notification.countDocuments({ ...companyFilter, resolved: false, isRead: false }),
      Notification.countDocuments({ ...companyFilter, resolved: false, type: 'OUT_OF_STOCK' }),
      Notification.countDocuments({ ...companyFilter, resolved: false, type: 'LOW_STOCK' }),
      Notification.countDocuments({ ...companyFilter, resolved: true }),
    ]);

  const ordered = [...notifications].sort((a, b) => {
    if (a.resolved !== b.resolved) return a.resolved ? 1 : -1;
    if (a.severity !== b.severity) return a.severity === 'critical' ? -1 : 1;
    if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
    return new Date(b.updatedAt) - new Date(a.updatedAt);
  });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        notifications: ordered,
        stats: {
          totalActive,
          unreadCount,
          outOfStockCount,
          lowStockCount,
          resolvedCount,
        },
      },
      'Notifications retrieved',
      {
        page: pageNum,
        limit: limitNum,
        total: totalMatching,
        totalPages: Math.ceil(totalMatching / limitNum) || 1,
      }
    )
  );
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, ...buildCompanyFilter(req.user) },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
        readBy: req.user?._id || null,
      },
    },
    { new: true }
  );

  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }

  res
    .status(200)
    .json(new ApiResponse(200, notification, 'Notification marked as read'));
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { ...buildCompanyFilter(req.user), resolved: false, isRead: false },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
        readBy: req.user?._id || null,
      },
    }
  );

  res.status(200).json(
    new ApiResponse(
      200,
      { modifiedCount: result.modifiedCount || 0 },
      'All notifications marked as read'
    )
  );
});
