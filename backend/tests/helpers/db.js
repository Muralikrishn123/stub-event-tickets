/**
 * Starts a real, throwaway MongoDB server (mongodb-memory-server downloads and
 * runs the actual mongod binary) so integration tests hit a real database.
 * Set MONGODB_TEST_URI to use an existing server instead.
 */
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let server;

// Starting mongod can take a while on a cold CI runner (it downloads the binary first).
const CONNECT_TIMEOUT_MS = 120000;

async function connect() {
  let uri = process.env.MONGODB_TEST_URI;
  if (!uri) {
    server = await MongoMemoryServer.create({ instance: { ip: '127.0.0.1' } });
    uri = server.getUri();
  }
  await mongoose.connect(uri, {
    dbName: `stub-test-${process.pid}-${Date.now()}`,
    family: 4, // the test server listens on IPv4 only
    serverSelectionTimeoutMS: 20000, // fail with a clear error instead of hanging
  });
  // Unique indexes (event code, user email) must exist before tests rely on them.
  await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
}

async function clear() {
  if (mongoose.connection.readyState !== 1) return;
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}

async function disconnect() {
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (server) await server.stop();
}

module.exports = { connect, clear, disconnect, CONNECT_TIMEOUT_MS };
