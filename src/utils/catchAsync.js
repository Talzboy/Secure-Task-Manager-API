/**
 * Wraps an async route handler so that any rejected promise is automatically
 * forwarded to Express's next(err) — removing the need for try/catch blocks
 * in every controller.
 *
 * @param {Function} fn  Async Express route handler
 * @returns {Function}   Express middleware
 */
const catchAsync = (fn) => (req, res, next) => {
  fn(req, res, next).catch(next);
};

module.exports = catchAsync;
