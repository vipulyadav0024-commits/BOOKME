import express from 'express';
import auth from '../middleware/auth.js';
import { authLimiter, otpLimiter } from '../middleware/rateLimiters.js';
import {
  disconnectGoogle,
  getGoogleConnectUrl,
  getMe,
  googleCallback,
  login,
  register,
  requestRegistrationOtp,
  updateProfile,
} from '../controllers/authController.js';

const router = express.Router();

router.post('/register/otp', otpLimiter, requestRegistrationOtp);
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.get('/me', auth, getMe);
router.put('/profile', auth, updateProfile);
router.get('/google/url', auth, getGoogleConnectUrl);
router.get('/google/callback', googleCallback);
router.post('/google/disconnect', auth, disconnectGoogle);

export default router;
