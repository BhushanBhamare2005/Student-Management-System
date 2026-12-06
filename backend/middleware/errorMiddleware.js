function notFound(req, res, next) {
  res.status(404);
  next(new Error(`Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(error, req, res, next) {
  let status = res.statusCode >= 400 ? res.statusCode : 500;
  let message = error.message || 'An unexpected server error occurred.';
  let details;

  if (error.name === 'ZodError') {
    status = 400;
    details = error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
    message = 'Please correct the highlighted fields.';
  } else if (error.code === '23505') {
    status = 409;
    const field = String(error.constraint || '').replace(/^(students|departments)_/, '').replace(/_key$/, '').replaceAll('_', ' ') || 'field';
    message = `${field} is already in use.`;
  } else if (['23502', '23503', '23514', '22P02'].includes(error.code)) {
    status = 400;
    message = error.code === '23503' ? 'Choose a department that exists.' : 'The submitted data is invalid.';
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