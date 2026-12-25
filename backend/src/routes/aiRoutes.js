import { Router } from 'express';
import {
  getChatHistory,
  sendChatMessage,
  clearChatHistory,
} from '../controllers/aiController.js';
import { protect } from '../middleware/authMiddleware.js';
import { aiLimiter } from '../middleware/rateLimitMiddleware.js';
import { requireDatabase, requireFields } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(requireDatabase, protect);

router.get('/history', getChatHistory);
router.post('/chat', aiLimiter, requireFields(['message']), sendChatMessage);
router.delete('/history', clearChatHistory);

export default router;

