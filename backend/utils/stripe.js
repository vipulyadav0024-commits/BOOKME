import Stripe from 'stripe';

let client = null;

/** Returns a Stripe client, or null when STRIPE_SECRET_KEY is not configured. */
export const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  if (!client) client = new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
};

/** Rupees -> paise (Stripe's smallest INR unit). */
export const toStripeAmount = (price) => Math.round(Number(price || 0) * 100);

export const getPlatformFeePercent = () => {
  const value = Number(process.env.PLATFORM_FEE_PERCENT ?? 10);
  return Number.isFinite(value) && value >= 0 && value < 100 ? value : 10;
};

/** Splits a payment (paise) into the platform fee and the provider's payout. */
export const calculatePlatformSplit = (amount) => {
  const platformFeeAmount = Math.round((amount * getPlatformFeePercent()) / 100);
  return { platformFeeAmount, providerPayoutAmount: amount - platformFeeAmount };
};
