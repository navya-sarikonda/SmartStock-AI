import { Router } from 'express';
import {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { requireDatabase, requireFields } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(requireDatabase, protect);

router
  .route('/')
  .get(listProducts)
  .post(
    authorize('admin', 'manager'),
    requireFields(['sku', 'name', 'category']),
    createProduct
  );

router
  .route('/:id')
  .get(getProductById)
  .patch(authorize('admin', 'manager'), updateProduct)
  .delete(authorize('admin', 'manager'), deleteProduct);

export default router;
