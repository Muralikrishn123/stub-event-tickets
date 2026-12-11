/**
 * Starts a real, throwaway MongoDB server (mongodb-memory-server downloads and
 * runs the actual mongod binary) so integration tests hit a real database.
 * Set MONGODB_TEST_URI to use an existing server instead.
 */
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let server;

async function connect() {
  let uri = process.env.MONGODB_TEST_URI;
  if (!uri) {
    server = await MongoMemoryServer.create();
    uri = server.getUri();
  }
  await mongoose.connect(uri, { dbName: `stub-test-${process.pid}-${Date.now()}` });
  // Unique indexes (event code, user email) must exist before tests rely on them.
  await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
}

async function clear() {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}

async function disconnect() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (server) await server.stop();
}

module.exports = { connect, clear, disconnect };
