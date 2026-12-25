import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: [true, 'Product ID / SKU is required'],
      uppercase: true,
      trim: true,
      maxlength: [40, 'SKU cannot exceed 40 characters'],
    },
    companyName: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [160, 'Product name cannot exceed 160 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      default: null,
    },
    unit: {
      type: String,
      trim: true,
      default: 'pcs',
      maxlength: [30, 'Unit cannot exceed 30 characters'],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      default: 0,
      min: [0, 'Quantity cannot be negative'],
    },
    minStockLevel: {
      type: Number,
      default: 10,
      min: [0, 'Minimum stock level cannot be negative'],
    },
    purchasePrice: {
      type: Number,
      required: [true, 'Purchase price is required'],
      default: 0,
      min: [0, 'Purchase price cannot be negative'],
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      default: 0,
      min: [0, 'Selling price cannot be negative'],
    },
    // Mirrors purchasePrice so existing inventory valuation analytics stay consistent
    unitCost: {
      type: Number,
      default: 0,
      min: [0, 'Unit cost cannot be negative'],
    },
    location: {
      zone: { type: String, trim: true, default: 'A' },
      aisle: { type: String, trim: true, default: '01' },
      bin: { type: String, trim: true, default: '01' },
    },
    status: {
      type: String,
      enum: ['in_stock', 'low_stock', 'out_of_stock'],
      default: 'in_stock',
    },
    lastRestockedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

productSchema.virtual('totalValue').get(function () {
  const cost = this.purchasePrice ?? this.unitCost ?? 0;
  return Number((this.quantity * cost).toFixed(2));
});

productSchema.virtual('profitMargin').get(function () {
  const cost = Number(this.purchasePrice ?? this.unitCost ?? 0);
  const price = Number(this.sellingPrice ?? 0);
  if (price <= 0) return 0;
  return Number((((price - cost) / price) * 100).toFixed(1));
});

productSchema.pre('validate', function (next) {
  if ((this.purchasePrice === undefined || this.purchasePrice === null || this.purchasePrice === 0) && this.unitCost > 0) {
    this.purchasePrice = this.unitCost;
  }
  this.unitCost = this.purchasePrice ?? 0;
  next();
});

productSchema.pre('save', function (next) {
  this.unitCost = this.purchasePrice ?? this.unitCost ?? 0;
  if (this.quantity <= 0) {
    this.status = 'out_of_stock';
  } else if (this.quantity <= this.minStockLevel) {
    this.status = 'low_stock';
  } else {
    this.status = 'in_stock';
  }
  next();
});

productSchema.index({ companyName: 1, sku: 1 }, { unique: true });
productSchema.index({ companyName: 1, status: 1, quantity: 1 });
productSchema.index({ companyName: 1, category: 1, createdAt: -1 });
productSchema.index({ name: 'text', sku: 'text', description: 'text' });

const Product = mongoose.model('Product', productSchema);

export default Product;
