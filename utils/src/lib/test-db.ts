import { MongoMemoryServer } from 'mongodb-memory-server';

export async function startMemoryMongo() {
  const mongod = await MongoMemoryServer.create();
  return {
    uri: mongod.getUri(),
    stop: () => mongod.stop(),
  };
}
