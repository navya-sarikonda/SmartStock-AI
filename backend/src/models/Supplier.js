import mongoose from 'mongoose';

const supplierSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Supplier ID is required'],
      uppercase: true,
      trim: true,
      maxlength: [30, 'Supplier ID cannot exceed 30 characters'],
    },
    companyName: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Supplier name is required'],
      trim: true,
      maxlength: [120, 'Supplier name cannot exceed 120 characters'],
    },
    companyName: {
      type: String,
      trim: true,
      default: '',
      maxlength: [160, 'Company name cannot exceed 160 characters'],
    },
    ownerCompany: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    contactPerson: {
      type: String,
      trim: true,
      default: '',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      validate: {
        validator: (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        message: 'Please provide a valid email address',
      },
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: [30, 'Phone number cannot exceed 30 characters'],
    },
    address: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Address cannot exceed 300 characters'],
    },
    suppliedProducts: {
      type: [String],
      default: [],
    },
    leadTimeDays: {
      type: Number,
      default: 7,
      min: [0, 'Lead time cannot be negative'],
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
    registrationDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

supplierSchema.index({ ownerCompany: 1, code: 1 }, { unique: true });
supplierSchema.index({ ownerCompany: 1, status: 1, name: 1 });

const Supplier = mongoose.model('Supplier', supplierSchema);

export default Supplier;
