import { Router } from 'express';
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { requireDatabase, requireFields } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(requireDatabase, protect);

router
  .route('/')
  .get(listCategories)
  .post(authorize('admin', 'manager'), requireFields(['name', 'code']), createCategory);

router
  .route('/:id')
  .patch(authorize('admin', 'manager'), updateCategory)
  .delete(authorize('admin', 'manager'), deleteCategory);

export default router;

