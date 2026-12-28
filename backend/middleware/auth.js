import jwt from 'jsonwebtoken';

/**
 * Verifies the Bearer token and exposes `req.user.id` for downstream controllers.
 */
const auth = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role === 'admin' || !payload.id) {
      return res.status(401).json({ message: 'Invalid token' });
    }
    req.user = { id: payload.id };
    next();
  } catch {
    res.status(401).json({ message: 'Session expired. Please log in again.' });
  }
};

export default auth;
