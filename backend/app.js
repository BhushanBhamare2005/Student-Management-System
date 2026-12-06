const path = require('node:path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const { query } = require('./config/db');
const studentRoutes = require('./routes/studentRoutes');
const departmentRoutes = require('./routes/departmentRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
const allowedOrigins = [...(process.env.CLIENT_ORIGIN || '').split(','), process.env.RENDER_EXTERNAL_URL || ''].map((origin) => origin.trim()).filter(Boolean);

app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: (origin, callback) => {
  if (!origin || !allowedOrigins.length || allowedOrigins.includes(origin)) return callback(null, true);
  return callback(new Error('Origin is not allowed by CORS.'));
} }));
app.use(express.json({ limit: '1mb' }));
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));

app.get('/api/health', async (req, res) => {
  try {
    await query('SELECT 1');
    return res.json({ success: true, status: 'ok', database: 'postgres' });
  } catch {
    return res.status(503).json({ success: false, status: 'database unavailable', database: 'postgres' });
  }
});
app.get('/docs', (req, res) => res.sendFile(path.join(__dirname, '..', 'README.md')));
app.use('/api/students', studentRoutes);
app.use('/api/departments', departmentRoutes);

const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  return res.sendFile(path.join(frontendPath, 'index.html'));
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;