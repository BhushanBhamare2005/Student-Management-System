const mongoose = require('mongoose');

function notFound(req, res, next) {
  res.status(404);
  next(new Error(`Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(error, req, res, next) {
  let status = res.statusCode >= 400 ? res.statusCode : 500;
  let message = error.message || 'An unexpected server error occurred.';
  let details;

  if (mongoose.connection.readyState !== 1 && error.name === 'MongooseError') {
    status = 503;
    message = 'Database is unavailable. Please try again when the connection is restored.';
  } else if (error.name === 'ValidationError') {
    status = 400;
    details = Object.values(error.errors).map((item) => ({ field: item.path, message: item.message }));
    message = 'Please correct the highlighted fields.';
  } else if (error.code === 11000) {
    status = 409;
    const field = Object.keys(error.keyPattern || {})[0] || 'field';
    message = `${field} is already in use.`;
  } else if (error.name === 'CastError') {
    status = 400;
    message = 'The supplied identifier or value is invalid.';
  } else if (error.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body must contain valid JSON.';
  }

  if (status === 500 && process.env.NODE_ENV === 'production') {
    message = 'An unexpected server error occurred.';
  }

  res.status(status).json({ success: false, message, ...(details ? { errors: details } : {}) });
}

module.exports = { notFound, errorHandler };