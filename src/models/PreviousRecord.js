import mongoose from 'mongoose';

const previousRecordSchema = new mongoose.Schema(
  {
    recordType: {
      type: String,
      enum: ['SALE', 'PURCHASE', 'EXPENSE', 'OTHER'],
      required: true,
      default: 'SALE',
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    // Financial numbers
    quantity: {
      type: Number,
      default: 0,
    },
    unit: {
      type: String,
      default: 'Bag',
      trim: true,
    },
    costPrice: {
      type: Number,
      default: 0,
    },
    salePrice: {
      type: Number,
      default: 0,
    },
    rate: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      default: 0,
    },
    profit: {
      type: Number,
      default: 0,
    },
    // Entity / Customer / Supplier / Party info
    partyName: {
      type: String,
      trim: true,
      default: '',
    },
    partyContact: {
      type: String,
      trim: true,
      default: '',
    },
    paymentStatus: {
      type: String,
      enum: ['PAID', 'UNPAID', 'PARTIAL'],
      default: 'PAID',
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'Bank', 'Credit', 'Other'],
      default: 'Cash',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

export default mongoose.model('PreviousRecord', previousRecordSchema);
