import { Router } from 'express';
import {
  listSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from '../controllers/supplierController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { requireDatabase, requireFields } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(requireDatabase, protect);

router
  .route('/')
  .get(listSuppliers)
  .post(authorize('admin', 'manager'), requireFields(['name', 'code']), createSupplier);

router
  .route('/:id')
  .get(getSupplierById)
  .patch(authorize('admin', 'manager'), updateSupplier)
  .delete(authorize('admin', 'manager'), deleteSupplier);

export default router;
