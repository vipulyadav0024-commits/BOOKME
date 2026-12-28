import express from 'express';
import adminAuth from '../middleware/adminAuth.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import { adminLogin, getAdminDashboard, updateWithdrawalStatus } from '../controllers/adminController.js';

const router = express.Router();

router.post('/login', authLimiter, adminLogin);
router.get('/dashboard', adminAuth, getAdminDashboard);
router.patch('/withdrawals/:id', adminAuth, updateWithdrawalStatus);

export default router;
