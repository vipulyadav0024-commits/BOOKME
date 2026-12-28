import Booking from '../models/Booking.js';
import Availability from '../models/Availability.js';
import User from '../models/User.js';
import { timesOverlap, toMinutes, toTimeString } from './overlap.js';

const PENDING_PAYMENT_HOLD_MS = 30 * 60 * 1000;

export const getBusinessBySlug = (slug) => User.findOne({ slug: String(slug || '').toLowerCase() });

/**
 * Bookings that currently block a time slot. Unpaid checkouts only hold a slot
 * for 30 minutes so abandoned payments don't lock the calendar forever.
 */
export const findActiveSlotBookings = ({ userId, date }) =>
  Booking.find({
    userId,
    date,
    $or: [
      { status: { $in: ['confirmed', 'pending'] } },
      { status: 'pending_payment', createdAt: { $gt: new Date(Date.now() - PENDING_PAYMENT_HOLD_MS) } },
    ],
  });

/** Current date + time in a given IANA timezone. */
export const nowInTimezone = (timeZone = 'Asia/Kolkata') => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value])
  );

  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
};

/**
 * Builds bookable slots for one day: walks each availability window in
 * steps of the service duration, then drops past and already-booked times.
 */
export const getOpenSlots = async ({ business, service, date }) => {
  const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay();
  const [availability, bookings] = await Promise.all([
    Availability.findOne({ userId: business._id, dayOfWeek }).lean(),
    findActiveSlotBookings({ userId: business._id, date }),
  ]);

  if (!availability?.slots?.length) return [];

  const now = nowInTimezone(business.timezone);
  if (date < now.date) return [];

  const duration = Number(service.duration);
  const slots = [];

  for (const window of availability.slots) {
    const windowEnd = toMinutes(window.endTime);
    for (let start = toMinutes(window.startTime); start + duration <= windowEnd; start += duration) {
      const startTime = toTimeString(start);
      const endTime = toTimeString(start + duration);

      if (date === now.date && startTime <= now.time) continue;

      const taken = bookings.some((b) => timesOverlap(startTime, endTime, b.startTime, b.endTime));
      if (!taken) slots.push({ startTime, endTime });
    }
  }

  return slots.sort((a, b) => a.startTime.localeCompare(b.startTime));
};
