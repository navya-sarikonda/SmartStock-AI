import { Router } from 'express';
import {
  listStockMovements,
  createStockMovement,
} from '../controllers/stockMovementController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireDatabase, requireFields } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(requireDatabase, protect);

router
  .route('/')
  .get(listStockMovements)
  .post(requireFields(['productId', 'type', 'quantity']), createStockMovement);

export default router;

