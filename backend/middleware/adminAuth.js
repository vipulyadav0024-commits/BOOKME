import jwt from 'jsonwebtoken';

/**
 * Only accepts tokens issued by POST /api/admin/login (role: "admin").
 */
const adminAuth = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Admin authentication required' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access only' });
    }
    req.admin = { email: payload.email };
    next();
  } catch {
    res.status(401).json({ message: 'Admin session expired' });
  }
};

export default adminAuth;
