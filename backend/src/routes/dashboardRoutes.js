import { Router } from 'express';
import { getDashboardOverview } from '../controllers/dashboardController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireDatabase } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(requireDatabase, protect);
router.get('/overview', getDashboardOverview);

export default router;

