const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

// A suíte roda sem rede: força o modo mock determinístico do gateway.
process.env.PAYMENTS_MODE = 'mock';
delete process.env.JUNTOS_SEFAZ_TOKEN;

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  const { collections } = mongoose.connection;

  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({})),
  );
});
