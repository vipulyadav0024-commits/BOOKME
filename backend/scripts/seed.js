/**
 * Creates a demo provider with services, weekly hours, bookings and wallet history.
 *   npm run seed
 * Login afterwards:  demo@bookme.test / Demo@12345   (booking page: /book/lumen-wellness)
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Availability from '../models/Availability.js';
import Booking from '../models/Booking.js';
import Service from '../models/Service.js';
import User from '../models/User.js';
import WalletTransaction from '../models/WalletTransaction.js';
import Withdrawal from '../models/Withdrawal.js';

const EMAIL = 'demo@bookme.test';
const key = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

await mongoose.connect(process.env.MONGO_URI);

const old = await User.findOne({ email: EMAIL });
if (old) {
  await Promise.all([
    Service.deleteMany({ userId: old._id }),
    Availability.deleteMany({ userId: old._id }),
    Booking.deleteMany({ userId: old._id }),
    WalletTransaction.deleteMany({ userId: old._id }),
    Withdrawal.deleteMany({ userId: old._id }),
    old.deleteOne(),
  ]);
}

const user = await User.create({
  name: 'Maya Kapoor',
  email: EMAIL,
  password: await bcrypt.hash('Demo@12345', 12),
  slug: 'lumen-wellness',
  businessName: 'Lumen Wellness',
  businessDescription: 'Yoga, breathwork and 1:1 coaching to help you reset. Online and in-studio sessions.',
  brandTheme: 'emerald',
  brandAccent: '#059669',
  payoutDetails: { accountHolderName: 'Maya Kapoor', upiId: 'maya@upi', isComplete: true, updatedAt: new Date() },
});

const [intro, yoga, coaching] = await Service.create([
  { userId: user._id, name: 'Discovery Call', duration: 30, price: 0, description: 'Free 30-minute chat to find the right program.', icon: 'C1.png' },
  { userId: user._id, name: 'Private Yoga Session', duration: 60, price: 1200, description: 'One-on-one session tailored to your goals.', icon: 'C4.png' },
  { userId: user._id, name: 'Life Coaching', duration: 90, price: 2500, description: 'Deep-dive coaching with an action plan.', icon: 'C6.png' },
]);

await Availability.insertMany(
  [1, 2, 3, 4, 5].map((dayOfWeek) => ({ userId: user._id, dayOfWeek, slots: [{ startTime: '09:00', endTime: '13:00' }, { startTime: '15:00', endTime: '19:00' }] }))
);

const people = [['Priya Nair', 'A2.png'], ['Rohan Mehta', 'A5.png'], ['Sara Khan', 'A8.png'], ['Vikram Rao', 'A3.png'], ['Ananya Iyer', 'A9.png'], ['Dev Patel', 'A6.png']];
const rows = [
  [-20, '10:00', yoga, 'confirmed', 'paid'], [-14, '16:00', coaching, 'confirmed', 'paid'], [-9, '09:30', yoga, 'confirmed', 'paid'],
  [-6, '11:00', intro, 'confirmed', 'not_required'], [-3, '17:00', yoga, 'cancelled', 'paid'], [1, '10:00', yoga, 'confirmed', 'paid'],
  [2, '15:30', intro, 'pending', 'not_required'], [4, '09:00', coaching, 'confirmed', 'paid'], [6, '16:00', intro, 'confirmed', 'not_required'],
];

for (const [i, [offset, startTime, service, status, paymentStatus]] of rows.entries()) {
  const [name, avatar] = people[i % people.length];
  const [h, m] = startTime.split(':').map(Number);
  const end = h * 60 + m + service.duration;
  const amount = service.price * 100;
  const fee = Math.round(amount * 0.1);
  const paid = paymentStatus === 'paid';
  const booking = await Booking.create({
    userId: user._id, serviceId: service._id, customerName: name, customerEmail: `${name.split(' ')[0].toLowerCase()}@example.com`, customerAvatar: avatar,
    date: key(offset), startTime, endTime: `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`,
    status, paymentStatus, amount: paid ? amount : 0, platformFeeAmount: paid ? fee : 0, providerPayoutAmount: paid ? amount - fee : 0,
    payoutStatus: paid ? 'available' : 'not_required',
  });
  booking.createdAt = new Date(Date.now() - (Math.abs(offset) + 2) * 86400000);
  await Booking.collection.updateOne({ _id: booking._id }, { $set: { createdAt: booking.createdAt } });
  if (paid && status === 'confirmed') {
    await WalletTransaction.create({ userId: user._id, bookingId: booking._id, type: 'booking_payout', amount: amount - fee, description: `${service.name} - ${name}` });
  }
}

const withdrawal = await Withdrawal.create({ userId: user._id, amount: 200000, status: 'paid', payoutSnapshot: { accountHolderName: 'Maya Kapoor', upiId: 'maya@upi' } });
await WalletTransaction.create({ userId: user._id, withdrawalId: withdrawal._id, type: 'withdrawal_hold', amount: 200000, description: 'Withdrawal to UPI' });

console.log('Seeded demo data.\n  Login:   demo@bookme.test / Demo@12345\n  Page:    /book/lumen-wellness');
await mongoose.disconnect();
