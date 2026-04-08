/**
 * Operational error class — wraps a human-readable message and an HTTP status
 * code so the centralized error handler can distinguish known errors from
 * unexpected programming errors and respond appropriately.
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);

    this.statusCode = statusCode;
    // 4xx → "fail", 5xx → "error"
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    // Flag so the error handler knows it is safe to send the message to the client
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
