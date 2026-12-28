import Service from '../models/Service.js';

const ALLOWED_FIELDS = ['name', 'duration', 'price', 'description', 'isActive', 'icon'];

const pick = (body) =>
  Object.fromEntries(ALLOWED_FIELDS.filter((field) => body[field] !== undefined).map((field) => [field, body[field]]));

const validate = (data, { partial = false } = {}) => {
  if (!partial || data.name !== undefined) {
    if (!String(data.name || '').trim()) return 'Service name is required';
  }
  if (!partial || data.duration !== undefined) {
    const duration = Number(data.duration);
    if (!Number.isFinite(duration) || duration < 5 || duration > 600) return 'Duration must be between 5 and 600 minutes';
  }
  if (data.price !== undefined && (!Number.isFinite(Number(data.price)) || Number(data.price) < 0)) {
    return 'Price cannot be negative';
  }
  return null;
};

export const listServices = async (req, res) => {
  try {
    const services = await Service.find({ userId: req.user.id, isDeleted: { $ne: true } }).sort({ createdAt: -1 });
    res.json({ services });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const createService = async (req, res) => {
  try {
    const data = pick(req.body);
    const problem = validate(data);
    if (problem) return res.status(400).json({ message: problem });

    const service = await Service.create({ ...data, userId: req.user.id });
    res.status(201).json({ message: 'Service created', service });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const updateService = async (req, res) => {
  try {
    const updates = pick(req.body);
    const problem = validate(updates, { partial: true });
    if (problem) return res.status(400).json({ message: problem });

    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id, isDeleted: { $ne: true } },
      updates,
      { new: true, runValidators: true }
    );

    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    res.json({ message: 'Service updated', service });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/** Soft delete so old bookings can still show the service name. */
export const deleteService = async (req, res) => {
  try {
    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id, isDeleted: { $ne: true } },
      { isDeleted: true, isActive: false },
      { new: true }
    );
    if (!service) return res.status(404).json({ message: 'Service not found' });
    res.json({ message: 'Service deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
