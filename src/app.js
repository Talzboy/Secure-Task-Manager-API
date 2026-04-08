const express = require('express');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const cookieParser = require('cookie-parser');
const passport = require('passport');

const AppError = require('./utils/AppError');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');

// Register Passport strategies (must happen before routes)
require('./config/passport');

const app = express();

// ─── Security headers ─────────────────────────────────────────────────────────
app.use(helmet());

// ─── Body parsing ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// ─── Input sanitization ───────────────────────────────────────────────────────
// Strips MongoDB operators ($, .) from req.body, req.query, req.params
app.use(mongoSanitize());
// Encodes HTML entities in user-supplied data to neutralise XSS payloads
app.use(xss());

// ─── Passport (stateless — no sessions) ──────────────────────────────────────
app.use(passport.initialize());

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/auth', authRoutes);
app.use('/tasks', taskRoutes);

// ─── 404 catch-all ────────────────────────────────────────────────────────────
app.all('*', (req, res, next) => {
  next(new AppError(`Route ${req.originalUrl} not found`, 404));
});

// ─── Centralized error handler ────────────────────────────────────────────────
app.use(errorHandler);

module.exports = app;
