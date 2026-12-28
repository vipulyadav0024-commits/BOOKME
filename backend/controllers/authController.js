import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Service from '../models/Service.js';
import Availability from '../models/Availability.js';
import slugify from '../utils/slugify.js';
import { issueEmailOtp, verifyEmailOtp } from '../utils/otp.js';
import { exchangeGoogleCode, getGoogleConnectUrl as buildGoogleUrl, isGoogleConfigured } from '../utils/googleCalendar.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const toUserResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  slug: user.slug,
  businessName: user.businessName,
  businessDescription: user.businessDescription,
  brandTheme: user.brandTheme,
  brandAccent: user.brandAccent,
  timezone: user.timezone,
  googleCalendarConnected: user.googleCalendarConnected,
  googleCalendarId: user.googleCalendarId,
  googleConfigured: isGoogleConfigured(),
  payoutDetails: user.payoutDetails,
  stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
});

const uniqueSlug = async (base, excludeId) => {
  const root = slugify(base) || 'business';
  let slug = root;
  let counter = 1;
  while (await User.findOne({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    slug = `${root}-${counter}`;
    counter += 1;
  }
  return slug;
};

/** Step 1 of sign up: email a verification code. */
export const requestRegistrationOtp = async (req, res) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    if (!EMAIL_RE.test(email)) return res.status(400).json({ message: 'Enter a valid email address' });

    if (await User.exists({ email })) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const result = await issueEmailOtp({ email, purpose: 'registration' });
    res.json({ message: 'Verification code sent', ...(result.devCode ? { devCode: result.devCode } : {}) });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message });
  }
};

/** Step 2: create the account, then seed a starter service + Mon-Fri hours so the page works instantly. */
export const register = async (req, res) => {
  try {
    const { name, businessName, password, emailOtp } = req.body;
    const email = String(req.body.email || '').toLowerCase().trim();

    if (!name?.trim() || !EMAIL_RE.test(email) || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }
    if (await User.exists({ email })) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const otp = await verifyEmailOtp({ email, purpose: 'registration', code: emailOtp, consume: true });
    if (!otp.verified) return res.status(400).json({ message: otp.reason || 'Email verification failed' });

    const user = await User.create({
      name: name.trim(),
      email,
      password: await bcrypt.hash(password, 12),
      businessName: businessName?.trim() || `${name.trim()}'s Studio`,
      slug: await uniqueSlug(businessName || name),
    });

    await Promise.all([
      Service.create({
        userId: user._id,
        name: 'Intro Consultation',
        duration: 30,
        price: 0,
        description: 'A quick call to get started. Edit or replace this from the Services page.',
        icon: 'C1.png',
      }),
      Availability.insertMany(
        [1, 2, 3, 4, 5].map((dayOfWeek) => ({
          userId: user._id,
          dayOfWeek,
          slots: [{ startTime: '09:00', endTime: '17:00' }],
        }))
      ),
    ]);

    res.status(201).json({ token: signToken(user), user: toUserResponse(user) });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    const user = await User.findOne({ email });

    if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({ token: signToken(user), user: toUserResponse(user) });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user: toUserResponse(user) });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { businessName, businessDescription, timezone, brandTheme, brandAccent } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (timezone !== undefined) {
      try {
        new Intl.DateTimeFormat('en', { timeZone: timezone });
      } catch {
        return res.status(400).json({ message: 'Invalid timezone' });
      }
      user.timezone = timezone;
    }
    if (brandAccent !== undefined && !/^#[0-9a-fA-F]{6}$/.test(brandAccent)) {
      return res.status(400).json({ message: 'Accent colour must be a hex value like #6C47FF' });
    }

    if (businessName !== undefined) user.businessName = businessName;
    if (businessDescription !== undefined) user.businessDescription = businessDescription;
    if (brandTheme !== undefined) user.brandTheme = brandTheme;
    if (brandAccent !== undefined) user.brandAccent = brandAccent;

    user.slug = await uniqueSlug(user.businessName || user.name, user._id);

    await user.save();

    res.json({
      message: 'Profile updated successfully',
      user: toUserResponse(user),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

/** Returns Google's consent URL. `state` is a short-lived signed token identifying the user. */
export const getGoogleConnectUrl = async (req, res) => {
  if (!isGoogleConfigured()) {
    return res.status(503).json({ message: 'Google Calendar is not configured on this server yet' });
  }
  const state = jwt.sign({ id: req.user.id, purpose: 'google' }, process.env.JWT_SECRET, { expiresIn: '10m' });
  res.json({ url: buildGoogleUrl(state) });
};

export const googleCallback = async (req, res) => {
  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();
  try {
    const { code, state } = req.query;
    const payload = jwt.verify(String(state), process.env.JWT_SECRET);
    if (payload.purpose !== 'google') throw new Error('Bad state');

    const tokens = await exchangeGoogleCode(String(code));
    const user = await User.findById(payload.id);
    if (!user) throw new Error('User not found');

    if (tokens.refresh_token) user.googleRefreshToken = tokens.refresh_token;
    user.googleCalendarConnected = Boolean(user.googleRefreshToken);
    await user.save();

    res.redirect(`${clientUrl}/app/profile?calendar=connected`);
  } catch (error) {
    console.error('Google callback failed:', error.message);
    res.redirect(`${clientUrl}/app/profile?calendar=error`);
  }
};

export const disconnectGoogle = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { googleCalendarConnected: false, googleRefreshToken: '' });
    const user = await User.findById(req.user.id);
    res.json({ message: 'Google Calendar disconnected', user: toUserResponse(user) });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
