import { Router } from 'express';
import { getReport, getReportTypes } from '../controllers/reportController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireDatabase } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(requireDatabase, protect);

router.get('/types', getReportTypes);
router.get('/', getReport);

export default router;

