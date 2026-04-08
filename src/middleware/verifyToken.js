const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

/**
 * Protects private routes by verifying a JWT supplied either as:
 *   1. An Authorization: Bearer <token> header, or
 *   2. An HTTP-only "jwt" cookie.
 *
 * On success, attaches the authenticated user document to req.user.
 */
const verifyToken = catchAsync(async (req, res, next) => {
  let token;

  // 1. Check the Authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }
  // 2. Fall back to the HTTP-only cookie
  else if (req.cookies && req.cookies.jwt) {
    token = req.cookies.jwt;
  }

  if (!token) {
    return next(
      new AppError('You are not logged in. Please log in to access this resource.', 401)
    );
  }

  // Verify signature and expiry — throws JsonWebTokenError / TokenExpiredError
  // which are caught and converted to AppErrors by the centralized error handler.
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  // Confirm the user still exists in the database
  const currentUser = await User.findById(decoded.id);
  if (!currentUser) {
    return next(
      new AppError('The user belonging to this token no longer exists.', 401)
    );
  }

  req.user = currentUser;
  next();
});

module.exports = verifyToken;
