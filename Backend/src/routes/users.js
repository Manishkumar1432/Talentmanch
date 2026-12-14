const { Router } = require('express');
const multer = require('multer');
const { z } = require('zod');
const User = require('../models/User');
const ConnectionRequest = require('../models/ConnectionRequest');
const { authenticate, allowRoles } = require('../middleware/auth');
const { publicUser } = require('./auth');

const router = Router();
const photoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => callback(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)),
});
const availabilitySchema = z.object({
  days: z.array(z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])).max(7),
  from: z.string().max(30),
  to: z.string().max(30),
});

router.use(authenticate);

router.get('/me', async (req, res) => {
  const user = await User.findById(req.user.id).select('+photoData +photoMimeType');
  return res.json({ user: publicUser(user) });
});

router.put('/me/photo', photoUpload.single('photo'), async (req, res) => {
  const signature = req.file?.buffer.subarray(0, 12);
  const validImage = signature && (
    (req.file.mimetype === 'image/jpeg' && signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff)
    || (req.file.mimetype === 'image/png' && signature.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
    || (req.file.mimetype === 'image/webp' && signature.subarray(0, 4).toString() === 'RIFF' && signature.subarray(8, 12).toString() === 'WEBP')
  );
  if (!validImage) return res.status(400).json({ message: 'Choose a valid JPG, PNG or WebP photo under 2 MB.' });
  req.user.photoData = req.file.buffer;
  req.user.photoMimeType = req.file.mimetype;
  req.user.photoUrl = '';
  await req.user.save();
  return res.json({ photoUrl: `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}` });
});

router.patch('/me', async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().regex(/^\+?[0-9\s-]{10,15}$/).optional(),
    email: z.string().trim().email().transform((value) => value.toLowerCase()).optional(),
    qualification: z.string().trim().min(2).max(160).optional(),
    photoUrl: z.string().url().or(z.literal('')).optional(),
    resumeUrl: z.string().url().or(z.literal('')).optional(),
  }).strict();
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message });
  if (parsed.data.phone) parsed.data.phone = parsed.data.phone.replace(/[\s-]/g, '');
  Object.assign(req.user, parsed.data);
  await req.user.save();
  return res.json({ user: publicUser(req.user) });
});

router.patch('/me/requirements', async (req, res) => {
  const schema = z.object({
    subject: z.string().trim().min(2).max(100),
    topics: z.array(z.string().trim().min(1).max(80)).min(1).max(30),
    availability: availabilitySchema,
    minAmount: z.number().min(0).max(1000000),
    maxAmount: z.number().min(0).max(1000000),
  }).strict();
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message });
  if (parsed.data.maxAmount < parsed.data.minAmount) return res.status(400).json({ message: 'Maximum amount must be greater than or equal to minimum amount.' });
  const user = await User.findByIdAndUpdate(req.user.id, { $set: parsed.data }, {
    new: true,
    runValidators: true,
  }).select('+photoData +photoMimeType');
  if (!user) return res.status(404).json({ message: 'Your profile is no longer available.' });
  return res.json({ user: publicUser(user) });
});

router.patch('/me/password', async (req, res) => {
  const parsed = z.object({ currentPassword: z.string().min(1).max(128), password: z.string().min(8).max(128) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Enter your current password and a new password of at least 8 characters.' });
  const user = await User.findById(req.user.id).select('+password');
  if (!(await user.comparePassword(parsed.data.currentPassword))) return res.status(400).json({ message: 'Current password is incorrect.' });
  user.password = parsed.data.password;
  await user.save();
  return res.json({ message: 'Password changed successfully.' });
});

router.get('/people', async (req, res) => {
  const role = req.query.role === 'student' || req.query.role === 'teacher'
    ? req.query.role
    : req.user.role === 'student' ? 'teacher' : 'student';
  const filter = { role };
  if (typeof req.query.subject === 'string' && req.query.subject.trim()) {
    filter.subject = { $regex: req.query.subject.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  }
  const people = await User.find(filter).select('name qualification role photoUrl photoData photoMimeType resumeUrl subject topics availability minAmount maxAmount').sort({ updatedAt: -1 }).limit(50).lean();
  const personIds = people.map((person) => person._id);
  const acceptedConnections = personIds.length ? await ConnectionRequest.find({
    status: 'accepted',
    $or: [
      { from: req.user.id, to: { $in: personIds } },
      { to: req.user.id, from: { $in: personIds } },
    ],
  }).select('from to').lean() : [];
  const connectedIds = new Set(acceptedConnections.map((connection) => (
    String(connection.from) === String(req.user.id) ? String(connection.to) : String(connection.from)
  )));
  return res.json({ people: people.map(({ _id, photoData, photoMimeType, ...person }) => ({
    id: _id,
    ...person,
    isConnected: connectedIds.has(String(_id)),
    photoUrl: person.photoUrl || (photoData && photoMimeType ? `data:${photoMimeType};base64,${photoData.toString('base64')}` : ''),
  })) });
});

router.get('/people/:id', async (req, res) => {
  const parsed = z.string().regex(/^[a-f\d]{24}$/i).safeParse(req.params.id);
  if (!parsed.success) return res.status(400).json({ message: 'Choose a valid profile.' });

  const connected = await ConnectionRequest.exists({
    status: 'accepted',
    $or: [
      { from: req.user.id, to: parsed.data },
      { from: parsed.data, to: req.user.id },
    ],
  });
  if (!connected) return res.status(403).json({ message: 'You can view this profile after the connection is accepted.' });

  const person = await User.findById(parsed.data).select('+photoData +photoMimeType');
  if (!person) return res.status(404).json({ message: 'That profile is not available.' });
  return res.json({ user: publicUser(person) });
});

router.post('/requests', async (req, res) => {
  const parsed = z.object({ to: z.string().regex(/^[a-f\d]{24}$/i), message: z.string().trim().max(500).optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Choose a valid profile to contact.' });
  const recipient = await User.findById(parsed.data.to);
  const expectedRole = req.user.role === 'student' ? 'teacher' : 'student';
  if (!recipient || recipient.role !== expectedRole) return res.status(404).json({ message: 'That profile is not available.' });
  const existing = await ConnectionRequest.findOne({ from: req.user.id, to: recipient.id });
  if (existing) return res.status(409).json({ message: 'You have already sent a request to this person.' });
  const request = await ConnectionRequest.create({ from: req.user.id, to: recipient.id, message: parsed.data.message || '' });
  return res.status(201).json({ request: { id: request.id, status: request.status } });
});

router.get('/requests', async (req, res) => {
  const requests = await ConnectionRequest.find({ $or: [{ from: req.user.id }, { to: req.user.id }] })
    .populate('from', 'name role photoUrl subject')
    .populate('to', 'name role photoUrl subject')
    .sort({ createdAt: -1 }).limit(100).lean();
  return res.json({ requests: requests.map(({ _id, ...request }) => ({ id: _id, ...request })) });
});

router.patch('/requests/:id', allowRoles('teacher', 'student'), async (req, res) => {
  const parsed = z.object({ status: z.enum(['accepted', 'declined']) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Choose accept or decline.' });
  const request = await ConnectionRequest.findOneAndUpdate(
    { _id: req.params.id, to: req.user.id, status: 'pending' },
    { status: parsed.data.status },
    { new: true, runValidators: true },
  );
  if (!request) return res.status(404).json({ message: 'That pending request was not found.' });
  return res.json({ request: { id: request.id, status: request.status } });
});

module.exports = router;