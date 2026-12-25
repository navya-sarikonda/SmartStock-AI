import { Router } from 'express';
import {
  register,
  login,
  forgotPassword,
  resetPassword,
  getCurrentUser,
  updateProfile,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimitMiddleware.js';
import { requireDatabase, requireFields } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(requireDatabase);

router.post('/register', authLimiter, requireFields(['name', 'email', 'password']), register);
router.post('/login', authLimiter, requireFields(['email', 'password']), login);
router.post('/forgot-password', authLimiter, requireFields(['email']), forgotPassword);
router.post('/reset-password', authLimiter, requireFields(['token', 'password']), resetPassword);
router.get('/me', protect, getCurrentUser);
router.patch('/profile', protect, updateProfile);

export default router;
