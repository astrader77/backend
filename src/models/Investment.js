import mongoose from 'mongoose';

const investmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: [
        'Market Receivables', // Udhaar / Customer Khata
        'Warehouse / Godown',
        'Vehicles & Transport',
        'Supplier Advance Deposit',
        'Property & Plots',
        'Shop Equipment & Assets',
        'Other Business Capital',
      ],
      default: 'Other Business Capital',
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Investment', investmentSchema);
