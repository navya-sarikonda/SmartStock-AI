import mongoose from 'mongoose';

const stockTransactionSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product is required'],
    },
    companyName: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    type: {
      type: String,
      enum: ['IN', 'OUT', 'ADJUSTMENT', 'TRANSFER'],
      required: [true, 'Transaction type is required'],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity cannot be negative'],
    },
    previousStock: {
      type: Number,
      required: true,
      min: [0, 'Previous stock cannot be negative'],
    },
    updatedStock: {
      type: Number,
      required: true,
      min: [0, 'Updated stock cannot be negative'],
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      default: null,
    },
    purchasePrice: {
      type: Number,
      default: 0,
      min: [0, 'Purchase price cannot be negative'],
    },
    totalValue: {
      type: Number,
      default: 0,
      min: [0, 'Total value cannot be negative'],
    },
    transactionDate: {
      type: Date,
      default: Date.now,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
      maxlength: [160, 'Reason cannot exceed 160 characters'],
    },
    referenceNumber: {
      type: String,
      trim: true,
      default: '',
      maxlength: [80, 'Reference number cannot exceed 80 characters'],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [600, 'Notes cannot exceed 600 characters'],
    },
    lowStockTriggered: {
      type: Boolean,
      default: false,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compatibility virtuals so legacy movement views continue working seamlessly
stockTransactionSchema.virtual('previousQuantity').get(function () {
  return this.previousStock;
});
stockTransactionSchema.virtual('newQuantity').get(function () {
  return this.updatedStock;
});
stockTransactionSchema.virtual('referenceCode').get(function () {
  return this.referenceNumber;
});

stockTransactionSchema.index({ companyName: 1, type: 1, transactionDate: -1 });
stockTransactionSchema.index({ product: 1, transactionDate: -1 });
stockTransactionSchema.index({ type: 1, createdAt: -1 });

const StockTransaction = mongoose.model('StockTransaction', stockTransactionSchema);

export default StockTransaction;

