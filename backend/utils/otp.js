import crypto from 'crypto';
import EmailOtp from '../models/EmailOtp.js';
import { getEmailConfigStatus, sendOtpNotification } from './bookingNotifications.js';

const OTP_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_ATTEMPTS = 5;

const hash = (email, purpose, code) =>
  crypto.createHmac('sha256', process.env.JWT_SECRET || 'dev').update(`${email}:${purpose}:${code}`).digest('hex');

const normalize = (email) => String(email || '').toLowerCase().trim();

/**
 * Creates + emails a 6 digit code. When email delivery is not configured,
 * the code is printed to the server log (and returned only if allowed) so the
 * project stays runnable locally and in demo deployments.
 */
export const issueEmailOtp = async ({ email, purpose }) => {
  const address = normalize(email);
  const existing = await EmailOtp.findOne({ email: address, purpose });

  if (existing && Date.now() - existing.lastSentAt.getTime() < RESEND_COOLDOWN_MS) {
    const wait = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - existing.lastSentAt.getTime())) / 1000);
    const error = new Error(`Please wait ${wait}s before requesting another code`);
    error.statusCode = 429;
    throw error;
  }

  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  await EmailOtp.findOneAndUpdate(
    { email: address, purpose },
    {
      codeHash: hash(address, purpose, code),
      attempts: 0,
      lastSentAt: new Date(),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const emailReady = getEmailConfigStatus().configured;

  if (emailReady) {
    await sendOtpNotification({ email: address, code, purpose });
    return { sent: true };
  }

  const canExpose = process.env.NODE_ENV !== 'production' || process.env.EXPOSE_DEV_OTP === 'true';
  if (!canExpose) {
    const error = new Error('Email delivery is not configured on this server');
    error.statusCode = 503;
    throw error;
  }

  console.log(`[OTP:${purpose}] ${address} -> ${code} (email not configured)`);
  return { sent: true, devCode: code, devMode: true };
};

/**
 * Checks a code. With consume=true a correct code is deleted (single use).
 */
export const verifyEmailOtp = async ({ email, purpose, code, consume = false }) => {
  const address = normalize(email);
  if (!code) return { verified: false, reason: 'Verification code is required' };

  const record = await EmailOtp.findOne({ email: address, purpose });
  if (!record || record.expiresAt < new Date()) {
    return { verified: false, reason: 'Code expired. Request a new one.' };
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    return { verified: false, reason: 'Too many wrong attempts. Request a new code.' };
  }

  if (record.codeHash !== hash(address, purpose, String(code).trim())) {
    record.attempts += 1;
    await record.save();
    return { verified: false, reason: 'Incorrect verification code' };
  }

  if (consume) await record.deleteOne();
  return { verified: true };
};
