require('dotenv').config({ quiet: true });

const isTest = process.env.NODE_ENV === 'test';

if (!isTest && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set (copy backend/.env.example to backend/.env)');
}

module.exports = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/stub',
  jwtSecret: process.env.JWT_SECRET || 'test-only-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  clientOrigin: process.env.CLIENT_ORIGIN,
  // Lower bcrypt cost in tests keeps the suite fast; production uses 10 rounds.
  bcryptRounds: isTest ? 4 : 10,
};
