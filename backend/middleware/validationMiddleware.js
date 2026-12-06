const mongoose = require('mongoose');

function validateObjectId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'A valid MongoDB record ID is required.' });
  }
  return next();
}

module.exports = { validateObjectId };