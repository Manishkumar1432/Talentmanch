const { createHash, randomInt, timingSafeEqual } = require('node:crypto');
const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const { z } = require('zod');
const User = require('../models/User');
const LearningData = require('../models/LearningData');

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: 'draft-8', legacyHeaders: false });
const emailSchema = z.string().trim().email().transform((value) => value.toLowerCase());
const phoneSchema = z.string().trim().regex(/^\+?[0-9\s-]{10,15}$/).transform((value) => value.replace(/[\s-]/g, ''));
const signupSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: phoneSchema,
  email: emailSchema,
  qualification: z.string().trim().min(2).max(160),
  password: z.string().min(8).max(128),
  role: z.enum(['student', 'teacher']),
  resumeUrl: z.string().url().optional().or(z.literal('')),
});

function publicUser(user, learningData = null) {
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    email: user.email,
    qualification: user.qualification,
    address: {
      town: learningData?.address?.town || '',
      district: learningData?.address?.district || '',
      state: learningData?.address?.state || '',
      pincode: learningData?.address?.pincode || '',
      landmark: learningData?.address?.landmark || '',
    },
    role: user.role,
    photoUrl: user.photoUrl || (user.photoData && user.photoMimeType ? `data:${user.photoMimeType};base64,${user.photoData.toString('base64')}` : ''),
    resumeUrl: user.resumeUrl,
    resumeName: user.resumeName,
    subject: learningData?.subject || '',
    topics: learningData?.topics || [],
    availability: learningData?.availability || { days: [], from: '', to: '' },
    minAmount: learningData?.minAmount ?? null,
    maxAmount: learningData?.maxAmount ?? null,
  };
}

function issueToken(user) {
  const token = jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
    algorithm: 'HS256', subject: user.id, expiresIn: '7d', issuer: 'gurusaathi-api', audience: 'gurusaathi-app',
  });
  const { exp } = jwt.decode(token);
  console.info('Issued session JWT, expires at:', new Date(exp * 1000).toISOString());
  return token;
}

router.post('/signup', authLimiter, async (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message });

  const existing = await User.findOne({ $or: [{ email: parsed.data.email }, { phone: parsed.data.phone }] });
  if (existing) return res.status(409).json({ message: 'An account already exists with that email or mobile number.' });

  const { confirmPassword, ...fields } = parsed.data;
  const user = await User.create(fields);
  return res.status(201).json({ token: issueToken(user), user: publicUser(user) });
});

router.post('/login', authLimiter, async (req, res) => {
  const schema = z.object({ identifier: z.string().trim().min(3).max(254), password: z.string().min(1).max(128) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Enter your email or mobile number and password.' });

  const identifier = parsed.data.identifier.toLowerCase();
  const user = await User.findOne({ $or: [{ email: identifier }, { phone: identifier.replace(/[\s-]/g, '') }] }).select('+password');
  if (!user || !(await user.comparePassword(parsed.data.password))) {
    return res.status(401).json({ message: 'Email/mobile or password is incorrect.' });
  }
  const learningData = await LearningData.findOne({ userId: user._id }).lean();
  return res.json({ token: issueToken(user), user: publicUser(user, learningData) });
});

const RESET_CODE_TTL_MINUTES = 10;
const MAX_RESET_ATTEMPTS = 5;
const hashCode = (code) => createHash('sha256').update(code).digest('hex');

async function sendResetCode(email, code) {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    if (process.env.NODE_ENV === 'production') throw new Error('SMTP is not configured.');
    console.warn(`SMTP is not configured. Password reset code for ${email}: ${code}`);
    return;
  }
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject: 'Your GuruSaathi password reset code',
    text: `Your GuruSaathi password reset code is ${code}. It expires in ${RESET_CODE_TTL_MINUTES} minutes. If you did not request this, you can ignore this email.`,
    html: `<p>Your GuruSaathi password reset code is:</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p><p>It expires in ${RESET_CODE_TTL_MINUTES} minutes. If you did not request this, you can ignore this email.</p>`,
  });
}

router.post('/forgot-password', authLimiter, async (req, res) => {
  const parsed = z.object({ email: emailSchema }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Enter a valid email address.' });

  const user = await User.findOne({ email: parsed.data.email });
  if (user) {
    const code = randomInt(0, 1000000).toString().padStart(6, '0');
    user.passwordResetToken = hashCode(code);
    user.passwordResetExpires = new Date(Date.now() + RESET_CODE_TTL_MINUTES * 60 * 1000);
    user.passwordResetAttempts = 0;
    await user.save();
    try {
      await sendResetCode(user.email, code);
    } catch (error) {
      console.error('Password reset email failed:', error.message);
      return res.status(503).json({ message: 'We could not send the reset email right now. Please try again later.' });
    }
  }

  return res.status(202).json({ message: 'If an account exists for that email, a 6-digit code will arrive shortly.' });
});

router.post('/reset-password', authLimiter, async (req, res) => {
  const parsed = z.object({ email: emailSchema, code: z.string().trim().regex(/^\d{6}$/), password: z.string().min(8).max(128) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Enter your email, the 6-digit code and a new password of at least 8 characters.' });

  const invalid = () => res.status(400).json({ message: 'That code is invalid or has expired. Request a new one.' });
  const user = await User.findOne({ email: parsed.data.email }).select('+passwordResetToken +passwordResetExpires +passwordResetAttempts');
  if (!user?.passwordResetToken || !user.passwordResetExpires || user.passwordResetExpires <= new Date()) return invalid();
  if ((user.passwordResetAttempts || 0) >= MAX_RESET_ATTEMPTS) return invalid();

  const matches = timingSafeEqual(Buffer.from(hashCode(parsed.data.code), 'hex'), Buffer.from(user.passwordResetToken, 'hex'));
  if (!matches) {
    user.passwordResetAttempts = (user.passwordResetAttempts || 0) + 1;
    await user.save();
    return invalid();
  }

  user.password = parsed.data.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.passwordResetAttempts = undefined;
  await user.save();
  return res.json({ message: 'Password updated. You can now sign in.' });
});

module.exports = { router, publicUser, issueToken };