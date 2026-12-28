import mongoose from 'mongoose';

const walletTransactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
    withdrawalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Withdrawal' },
    type: {
      type: String,
      enum: ['booking_payout', 'withdrawal_hold', 'withdrawal_reversal'],
      required: true,
    },
    amount: { type: Number, required: true }, // paise
    status: { type: String, enum: ['completed', 'pending', 'reversed'], default: 'completed' },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('WalletTransaction', walletTransactionSchema);
