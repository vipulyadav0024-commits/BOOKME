import mongoose from 'mongoose';
import WalletTransaction from '../models/WalletTransaction.js';
import Withdrawal from '../models/Withdrawal.js';
import { getPlatformFeePercent } from './stripe.js';

const sumByType = (rows) => Object.fromEntries(rows.map((row) => [row._id, row.total]));

/**
 * All amounts are in paise.
 *   available = earned - holds + reversals
 * A withdrawal places a hold; rejecting it adds a reversal that returns the funds.
 */
export const getWalletSummary = async (userId) => {
  const id = new mongoose.Types.ObjectId(String(userId));
  const [txRows, withdrawalRows] = await Promise.all([
    WalletTransaction.aggregate([
      { $match: { userId: id } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]),
    Withdrawal.aggregate([
      { $match: { userId: id } },
      { $group: { _id: '$status', total: { $sum: '$amount' } } },
    ]),
  ]);

  const tx = sumByType(txRows);
  const wd = sumByType(withdrawalRows);
  const earned = tx.booking_payout || 0;
  const holds = tx.withdrawal_hold || 0;
  const reversals = tx.withdrawal_reversal || 0;

  return {
    earned,
    available: Math.max(0, earned - holds + reversals),
    pending: (wd.pending || 0) + (wd.processing || 0),
    withdrawn: wd.paid || 0,
    platformFeePercent: getPlatformFeePercent(),
  };
};

/** Credits the provider's wallet once per booking (safe to call repeatedly). */
export const createBookingPayoutTransaction = async ({ booking, description }) => {
  if (!booking.providerPayoutAmount || booking.providerPayoutAmount <= 0) return null;

  const existing = await WalletTransaction.findOne({ bookingId: booking._id, type: 'booking_payout' });
  if (existing) return existing;

  return WalletTransaction.create({
    userId: booking.userId,
    bookingId: booking._id,
    type: 'booking_payout',
    amount: booking.providerPayoutAmount,
    status: 'completed',
    description: description || 'Booking payment',
  });
};
