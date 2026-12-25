import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      maxlength: [80, 'Category name cannot exceed 80 characters'],
    },
    companyName: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    code: {
      type: String,
      required: [true, 'Category code is required'],
      uppercase: true,
      trim: true,
      maxlength: [16, 'Category code cannot exceed 16 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    color: {
      type: String,
      trim: true,
      default: '#2563eb',
    },
  },
  {
    timestamps: true,
  }
);

categorySchema.index({ companyName: 1, code: 1 }, { unique: true });
categorySchema.index({ companyName: 1, name: 1 }, { unique: true });

const Category = mongoose.model('Category', categorySchema);

export default Category;

