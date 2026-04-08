const express = require('express');
const passport = require('passport');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const verifyToken = require('../middleware/verifyToken');

const router = express.Router();

// Rate-limit login attempts: max 5 per IP per 15 minutes
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'fail',
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
});

// ─── JWT auth ─────────────────────────────────────────────────────────────────
router.post('/signup', authController.signup);
router.post('/login', loginLimiter, authController.login);
router.post('/logout', authController.logout);

// Protected route — returns the current user's profile
router.get('/me', verifyToken, authController.getMe);

// ─── Google OAuth ─────────────────────────────────────────────────────────────
// Step 1: redirect user to Google's consent screen
router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

// Step 2: Google redirects back here with a code
router.get(
  '/google/callback',
  passport.authenticate('google', {
    session: false,
    failureRedirect: '/auth/login/failed',
  }),
  authController.googleCallback
);

router.get('/login/failed', (_req, res) => {
  res.status(401).json({ status: 'fail', message: 'Google authentication failed.' });
});

module.exports = router;
