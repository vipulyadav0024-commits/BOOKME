import mongoose from 'mongoose';

const withdrawalSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true }, // paise
    status: {
      type: String,
      enum: ['pending', 'processing', 'paid', 'rejected'],
      default: 'pending',
    },
    payoutSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    adminNote: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Withdrawal', withdrawalSchema);
