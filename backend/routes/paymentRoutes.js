import express from 'express';
import auth from '../middleware/auth.js';
import { getPaymentOverview, requestWithdrawal, updatePayoutDetails } from '../controllers/paymentController.js';

const router = express.Router();

router.get('/overview', auth, getPaymentOverview);
router.put('/payout-details', auth, updatePayoutDetails);
router.post('/withdrawals', auth, requestWithdrawal);

export default router;
