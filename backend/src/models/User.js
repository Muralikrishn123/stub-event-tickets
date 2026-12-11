const mongoose = require('mongoose');
const { cleanJSON } = require('./toJSON');

const ROLES = ['user', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLES, default: 'user' },
  },
  { timestamps: true, toJSON: cleanJSON(['passwordHash', 'createdAt', 'updatedAt']) },
);

const User = mongoose.models.User || mongoose.model('User', userSchema);

module.exports = { User, ROLES };
