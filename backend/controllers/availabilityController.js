import Availability from '../models/Availability.js';
import { isValidTime } from '../utils/overlap.js';

export const getAvailability = async (req, res) => {
  try {
    const availability = await Availability.find({ userId: req.user.id }).sort({ dayOfWeek: 1 });
    res.json({ availability });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/** Replaces the time windows for a single weekday. An empty list means "closed". */
export const saveAvailability = async (req, res) => {
  try {
    const dayOfWeek = Number(req.body.dayOfWeek);
    const slots = Array.isArray(req.body.slots) ? req.body.slots : [];

    if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
      return res.status(400).json({ message: 'dayOfWeek must be 0 (Sunday) to 6 (Saturday)' });
    }

    const cleaned = [];
    for (const slot of slots) {
      if (!isValidTime(slot.startTime) || !isValidTime(slot.endTime) || slot.startTime >= slot.endTime) {
        return res.status(400).json({ message: 'Each slot needs a valid start time before its end time' });
      }
      cleaned.push({ startTime: slot.startTime, endTime: slot.endTime });
    }

    cleaned.sort((a, b) => a.startTime.localeCompare(b.startTime));
    for (let i = 1; i < cleaned.length; i += 1) {
      if (cleaned[i].startTime < cleaned[i - 1].endTime) {
        return res.status(400).json({ message: 'Time slots cannot overlap' });
      }
    }

    const availability = await Availability.findOneAndUpdate(
      { userId: req.user.id, dayOfWeek },
      { slots: cleaned },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.json({ message: 'Availability saved', availability });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
