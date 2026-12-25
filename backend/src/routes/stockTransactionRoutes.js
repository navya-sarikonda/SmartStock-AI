import { Router } from 'express';
import {
  listStockTransactions,
  createStockTransaction,
  createStockIn,
  createStockOut,
} from '../controllers/stockTransactionController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireDatabase, requireFields } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(requireDatabase, protect);

router
  .route('/')
  .get(listStockTransactions)
  .post(requireFields(['productId', 'type', 'quantity']), createStockTransaction);

router.post('/stock-in', requireFields(['productId', 'quantity']), createStockIn);
router.post('/stock-out', requireFields(['productId', 'quantity', 'reason']), createStockOut);

export default router;

