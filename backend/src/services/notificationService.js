import Product from '../models/Product.js';
import Notification from '../models/Notification.js';

export const calculateReorderSuggestion = (quantity, minStockLevel) => {
  const qty = Math.max(0, Number(quantity) || 0);
  const min = Math.max(0, Number(minStockLevel) || 0);
  if (qty > min) return 0;
  // Target 2x minimum stock level so replenishment restores a healthy safety buffer
  const target = Math.max(min * 2, min + 1, 1);
  return Math.max(1, Math.ceil(target - qty));
};

export const syncProductAlert = async (product) => {
  if (!product?._id) return null;

  const qty = Number(product.quantity) || 0;
  const min = Number(product.minStockLevel) || 0;
  const unit = product.unit || 'pcs';

  if (qty > min) {
    await Notification.updateMany(
      { product: product._id, resolved: false },
      {
        $set: {
          resolved: true,
          resolvedAt: new Date(),
          isRead: true,
          currentQuantity: qty,
          minStockLevel: min,
          suggestedReorderQty: 0,
        },
      }
    );
    return null;
  }

  const isOut = qty <= 0;
  const type = isOut ? 'OUT_OF_STOCK' : 'LOW_STOCK';
  const severity = isOut ? 'critical' : 'warning';
  const suggestedReorderQty = calculateReorderSuggestion(qty, min);
  const title = isOut
    ? `Out of Stock: ${product.name}`
    : `Low Stock Alert: ${product.name}`;
  const message = isOut
    ? `${product.sku} is completely out of stock (0 ${unit} available, min level: ${min} ${unit}). Recommended reorder: ${suggestedReorderQty} ${unit}.`
    : `${product.sku} dropped to ${qty} ${unit} (min level: ${min} ${unit}). Recommended reorder: ${suggestedReorderQty} ${unit}.`;

  const existing = await Notification.findOne({
    product: product._id,
    resolved: false,
  });

  if (existing) {
    const worsened =
      existing.type !== type || qty < existing.currentQuantity;
    existing.type = type;
    existing.severity = severity;
    existing.title = title;
    existing.message = message;
    existing.currentQuantity = qty;
    existing.minStockLevel = min;
    existing.suggestedReorderQty = suggestedReorderQty;
    if (worsened) {
      existing.isRead = false;
      existing.readAt = null;
      existing.readBy = null;
    }
    await existing.save();
    return existing;
  }

  return Notification.create({
    companyName: product.companyName || '',
    product: product._id,
    type,
    severity,
    title,
    message,
    currentQuantity: qty,
    minStockLevel: min,
    suggestedReorderQty,
    isRead: false,
    resolved: false,
  });
};

export const syncAllAlerts = async (companyFilter = {}) => {
  const products = await Product.find(companyFilter)
    .select('_id companyName sku name quantity minStockLevel unit')
    .lean();

  await Promise.all(products.map((product) => syncProductAlert(product)));
};

export const removeProductAlerts = async (productId) => {
  await Notification.deleteMany({ product: productId });
};

