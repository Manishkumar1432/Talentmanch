const { Router } = require('express');
const multer = require('multer');
const { z } = require('zod');
const User = require('../models/User');
const LearningData = require('../models/LearningData');
const ConnectionRequest = require('../models/ConnectionRequest');
const Message = require('../models/Message');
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
const addressSchema = z.object({
  town: z.string().trim().max(100),
  district: z.string().trim().max(100),
  state: z.string().trim().max(100),
  pincode: z.string().trim().regex(/^[0-9]{6}$/),
  landmark: z.string().trim().max(160),
});

router.use(authenticate);

router.get('/me', async (req, res) => {
  const user = await User.findById(req.user.id).select('+photoData +photoMimeType');
  const learningData = await LearningData.findOne({ userId: req.user.id }).lean();
  return res.json({ user: publicUser(user, learningData) });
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
    address: addressSchema.optional(),
    photoUrl: z.string().url().or(z.literal('')).optional(),
    resumeUrl: z.string().url().or(z.literal('')).optional(),
  }).strict();
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message });
  if (parsed.data.phone) parsed.data.phone = parsed.data.phone.replace(/[\s-]/g, '');
  const { address, ...profileFields } = parsed.data;
  if (Object.keys(profileFields).length) {
    Object.assign(req.user, profileFields);
    await req.user.save();
  }
  const learningData = address
    ? await LearningData.findOneAndUpdate(
      { userId: req.user.id },
      { $set: { address }, $setOnInsert: { userId: req.user.id } },
      { new: true, runValidators: true, upsert: true, setDefaultsOnInsert: true },
    ).lean()
    : await LearningData.findOne({ userId: req.user.id }).lean();
  return res.json({ user: publicUser(req.user, learningData) });
});

router.patch('/me/requirements', async (req, res) => {
  const schema = z.object({
    subject: z.string().trim().min(2).max(100),
    topics: z.array(z.string().trim().min(1).max(80)).min(1).max(30),
    availability: availabilitySchema,
    minAmount: z.number().min(50).max(5000),
    maxAmount: z.number().min(50).max(5000),
  }).strict();
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message });
  if (parsed.data.maxAmount < parsed.data.minAmount) return res.status(400).json({ message: 'Maximum amount must be greater than or equal to minimum amount.' });
  const learningData = await LearningData.findOneAndUpdate(
    { userId: req.user.id },
    { $set: parsed.data, $setOnInsert: { userId: req.user.id } },
    {
      new: true,
      runValidators: true,
      upsert: true,
      setDefaultsOnInsert: true,
    },
  ).lean();
  const user = await User.findById(req.user.id).select('+photoData +photoMimeType');
  if (!user) return res.status(404).json({ message: 'Your profile is no longer available.' });
  return res.json({ user: publicUser(user, learningData) });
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
    const subjectRegex = { $regex: req.query.subject.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    const matchingProfiles = await LearningData.find({ subject: subjectRegex }).select('userId').lean();
    filter._id = { $in: matchingProfiles.map((profile) => profile.userId) };
  }
  const people = await User.find(filter).select('name qualification role photoUrl photoData photoMimeType resumeUrl').sort({ updatedAt: -1 }).limit(50).lean();
  const personIds = people.map((person) => person._id);
  const learningProfiles = personIds.length ? await LearningData.find({ userId: { $in: personIds } }).lean() : [];
  const learningByUser = new Map(learningProfiles.map((profile) => [String(profile.userId), profile]));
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
  return res.json({ people: people.map(({ _id, photoData, photoMimeType, ...person }) => {
    const learning = learningByUser.get(String(_id));
    return {
      id: _id,
      ...person,
      subject: learning?.subject || '',
      topics: learning?.topics || [],
      availability: learning?.availability || { days: [], from: '', to: '' },
      minAmount: learning?.minAmount ?? null,
      maxAmount: learning?.maxAmount ?? null,
      isConnected: connectedIds.has(String(_id)),
      photoUrl: person.photoUrl || (photoData && photoMimeType ? `data:${photoMimeType};base64,${photoData.toString('base64')}` : ''),
    };
  }) });
});

router.get('/chat/:personId/messages', async (req, res) => {
  const parsed = z.string().regex(/^[a-f\d]{24}$/i).safeParse(req.params.personId);
  if (!parsed.success) return res.status(400).json({ message: 'Choose a valid conversation.' });
  const accepted = await ConnectionRequest.exists({
    status: 'accepted',
    $or: [{ from: req.user.id, to: parsed.data }, { from: parsed.data, to: req.user.id }],
  });
  if (!accepted) return res.status(403).json({ message: 'Chat is available only after the connection is accepted.' });
  const messages = await Message.find({
    $or: [
      { from: req.user.id, to: parsed.data },
      { from: parsed.data, to: req.user.id },
    ],
  }).sort({ createdAt: 1 }).limit(200).lean();
  return res.json({ messages: messages.map((message) => ({
    id: message._id,
    from: message.from,
    to: message.to,
    text: message.text,
    createdAt: message.createdAt,
  })) });
});

router.post('/chat/:personId/messages', async (req, res) => {
  const parsedId = z.string().regex(/^[a-f\d]{24}$/i).safeParse(req.params.personId);
  const parsedBody = z.object({ text: z.string().trim().min(1).max(2000) }).safeParse(req.body);
  if (!parsedId.success || !parsedBody.success) return res.status(400).json({ message: 'Enter a valid message.' });
  const accepted = await ConnectionRequest.exists({
    status: 'accepted',
    $or: [{ from: req.user.id, to: parsedId.data }, { from: parsedId.data, to: req.user.id }],
  });
  if (!accepted) return res.status(403).json({ message: 'Chat is available only after the connection is accepted.' });
  const message = await Message.create({ from: req.user.id, to: parsedId.data, text: parsedBody.data.text });
  return res.status(201).json({ message: {
    id: message.id,
    from: String(message.from),
    to: String(message.to),
    text: message.text,
    createdAt: message.createdAt,
  } });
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
  const learningData = await LearningData.findOne({ userId: person._id }).lean();
  const profile = publicUser(person, learningData);
  delete profile.phone;
  delete profile.email;
  return res.json({ user: profile });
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
    .populate('from', 'name role photoUrl')
    .populate('to', 'name role photoUrl')
    .sort({ createdAt: -1 }).limit(100).lean();
  const personIds = requests.flatMap(({ from, to }) => [from?._id, to?._id]).filter(Boolean);
  const learningProfiles = personIds.length ? await LearningData.find({ userId: { $in: personIds } }).select('userId subject').lean() : [];
  const subjectByUser = new Map(learningProfiles.map((profile) => [String(profile.userId), profile.subject]));
  return res.json({ requests: requests.map(({ _id, ...request }) => ({
    id: _id,
    ...request,
    from: request.from ? { ...request.from, subject: subjectByUser.get(String(request.from._id)) || '' } : request.from,
    to: request.to ? { ...request.to, subject: subjectByUser.get(String(request.to._id)) || '' } : request.to,
  })) });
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