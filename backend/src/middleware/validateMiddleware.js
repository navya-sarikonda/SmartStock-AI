import ApiError from '../utils/ApiError.js';
import { getDatabaseStatus } from '../config/db.js';

export const requireFields = (fields = []) => {
  return (req, _res, next) => {
    const missing = fields.filter((field) => {
      const value = req.body?.[field];
      return value === undefined || value === null || value === '';
    });

    if (missing.length > 0) {
      return next(
        new ApiError(400, `Missing required field(s): ${missing.join(', ')}`)
      );
    }
    next();
  };
};

export const requireDatabase = (_req, _res, next) => {
  if (!getDatabaseStatus().connected) {
    return next(
      new ApiError(
        503,
        'Database is not connected. Configure MONGODB_URI in backend/.env and restart the server.'
      )
    );
  }
  next();
};

