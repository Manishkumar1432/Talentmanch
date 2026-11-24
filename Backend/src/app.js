const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { router: authRoutes } = require('./routes/auth');
const userRoutes = require('./routes/users');

const app = express();
app.disable('x-powered-by');
app.use(helmet());
const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(',').map((value) => value.trim())
  : process.env.NODE_ENV === 'production'
    ? ['https://talentmanch.onrender.com']
    : ['https://talentmanch.onrender.com', 'http://localhost:8081', 'http://127.0.0.1:8081', 'http://localhost:8082', 'http://127.0.0.1:8082'];
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS.'));
  },
}));
app.use(express.json({ limit: '32kb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api', userRoutes);

app.use((error, _req, res, _next) => {
  if (error.name === 'MulterError') return res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ message: 'File is too large.' });
  if (error.code === 11000) return res.status(409).json({ message: 'An account already exists with that email or mobile number.' });
  if (error.name === 'ValidationError') return res.status(400).json({ message: 'One or more profile fields are invalid.' });
  console.error('Request failed:', error.message);
  return res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

module.exports = app;