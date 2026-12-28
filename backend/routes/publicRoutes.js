import express from 'express';
import { otpLimiter } from '../middleware/rateLimiters.js';
import {
  cancelPublicBookingPayment,
  createPublicBooking,
  getBookingStatus,
  getPublicBusiness,
  getPublicSlots,
  requestPublicBookingOtp,
  verifyPublicBookingOtp,
} from '../controllers/publicController.js';

const router = express.Router();

// Static paths first so they are never mistaken for a business slug.
router.get('/bookings/status', getBookingStatus);
router.post('/bookings/cancel-payment', cancelPublicBookingPayment);

router.get('/:slug', getPublicBusiness);
router.get('/:slug/slots', getPublicSlots);
router.post('/:slug/otp', otpLimiter, requestPublicBookingOtp);
router.post('/:slug/otp/verify', otpLimiter, verifyPublicBookingOtp);
router.post('/:slug/bookings', createPublicBooking);

export default router;
