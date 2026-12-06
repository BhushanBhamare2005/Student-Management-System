require('dotenv').config();

const path = require('node:path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const { rateLimit } = require('express-rate-limit');
const mongoose = require('mongoose');
mongoose.set('bufferCommands', false);
const connectDatabase = require('./config/db');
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
app.use(mongoSanitize());
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));

app.get('/api/health', (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ success: ready, status: ready ? 'ok' : 'database unavailable', database: mongoose.connection.readyState });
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

const port = Number(process.env.PORT) || 5000;
app.listen(port, () => console.log(`Student Management running at http://localhost:${port}`));
connectDatabase().catch((error) => console.error(`Database connection failed: ${error.message}`));

module.exports = app;