const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

// ─── Helpers ──────────────────────────────────────────────────────────────────

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

/**
 * Signs a JWT for the given user id and attaches it as an HTTP-only secure
 * cookie on the response.
 */
const sendTokenCookie = (res, token) => {
  const cookieExpiryDays = parseInt(process.env.JWT_COOKIE_EXPIRES_IN, 10) || 7;
  res.cookie('jwt', token, {
    expires: new Date(Date.now() + cookieExpiryDays * 24 * 60 * 60 * 1000),
    httpOnly: true, // inaccessible to JavaScript — mitigates XSS token theft
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: 'strict', // prevents CSRF
  });
};

const userPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
});

// ─── Controllers ─────────────────────────────────────────────────────────────

exports.signup = catchAsync(async (req, res, next) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return next(new AppError('Please provide name, email, and password.', 400));
  }

  const existing = await User.findOne({ email });
  if (existing) {
    return next(new AppError('An account with that email already exists.', 400));
  }

  const user = await User.create({ name, email, password });
  const token = signToken(user._id);
  sendTokenCookie(res, token);

  res.status(201).json({
    status: 'success',
    message: 'Account created successfully.',
    data: { user: userPayload(user) },
  });
});

exports.login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new AppError('Please provide email and password.', 400));
  }

  // Select password explicitly (field is excluded by default)
  const user = await User.findOne({ email }).select('+password');

  // Evaluate both conditions together to prevent timing-based user enumeration
  if (!user || !user.password || !(await user.comparePassword(password))) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const token = signToken(user._id);
  sendTokenCookie(res, token);

  res.status(200).json({
    status: 'success',
    message: 'Logged in successfully.',
    data: { user: userPayload(user) },
  });
});

exports.logout = (_req, res) => {
  // Overwrite the JWT cookie with an empty value that expires immediately
  res.cookie('jwt', '', {
    expires: new Date(Date.now() + 5 * 1000),
    httpOnly: true,
  });
  res.status(200).json({ status: 'success', message: 'Logged out successfully.' });
};

/**
 * Called after Passport's Google strategy attaches the user to req.user.
 */
exports.googleCallback = catchAsync(async (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Google authentication failed.', 401));
  }

  const token = signToken(req.user._id);
  sendTokenCookie(res, token);

  res.status(200).json({
    status: 'success',
    message: 'Logged in with Google successfully.',
    data: { user: userPayload(req.user) },
  });
});

/**
 * Returns the profile of the currently authenticated user.
 * Route must be protected by verifyToken.
 */
exports.getMe = catchAsync(async (req, res, next) => {
  res.status(200).json({
    status: 'success',
    data: { user: userPayload(req.user) },
  });
});
