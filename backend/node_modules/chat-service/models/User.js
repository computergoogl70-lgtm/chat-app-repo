const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: String,
  email: String,
  avatarUrl: String
}, { collection: 'users' }); // Point to the same 'users' collection used by Auth service

module.exports = mongoose.model('User', userSchema);
