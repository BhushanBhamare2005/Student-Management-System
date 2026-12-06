function validateUuid(req, res, next) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(req.params.id)) {
    return res.status(400).json({ success: false, message: 'A valid record ID is required.' });
  }
  return next();
}

module.exports = { validateUuid };