import { Test } from '@nestjs/testing';
import { UsersService } from './users.service';
import { MongooseModule, getModelToken } from '@nestjs/mongoose';
import { User, UserSchema } from '@task-mgr/models';
import { JwtModule } from '@nestjs/jwt';
import mongoose, { Model } from 'mongoose';

jest.setTimeout(60_000);

describe('UsersService', () => {
  let svc: UsersService;
  let UserModel: Model<User>;

  // Build a unique DB name per run against local Docker Mongo (or TEST_MONGO_URI if provided)
  const base =
  (process.env as Record<string, string | undefined>)['TEST_MONGO_URI'] ??
  'mongodb://127.0.0.1:27017';
  const dbName = `taskmgr_users_test_${Date.now()}`;
  const uri = `${base}/${dbName}`;

  beforeAll(async () => {
    const modRef = await Test.createTestingModule({
      imports: [
        // ✅ Use Nest-managed connection so @nestjs/mongoose can provide DatabaseConnection
        MongooseModule.forRoot(uri, { autoIndex: true }),
        MongooseModule.forFeature([{ name: 'User', schema: UserSchema }]),
        JwtModule.register({ secret: 'test', signOptions: { expiresIn: '1h' } }),
      ],
      providers: [UsersService],
    }).compile();

    svc = modRef.get(UsersService);
    UserModel = modRef.get<Model<User>>(getModelToken('User'));

    // Make sure unique indexes (email) exist before tests that rely on them
    await UserModel.syncIndexes();
  });

  afterAll(async () => {
    // Drop this throwaway DB and disconnect cleanly
    try {
      await mongoose.connection.dropDatabase();
    } catch { /* ignore */ }
    await mongoose.disconnect().catch(() => undefined);
  });

  beforeEach(async () => {
    await UserModel.deleteMany({});
  });

  it('registers a new user', async () => {
    const out = await svc.register('a@a.com', 'secret123');
    expect(out.email).toBe('a@a.com');
    expect(out.id).toBeDefined();
  });

  it('rejects duplicate email', async () => {
    await svc.register('dup@a.com', 'secret123');
    await expect(svc.register('dup@a.com', 'secret123')).rejects.toThrow('Email already in use');
  });

  it('logs in and returns a token', async () => {
    await svc.register('login@a.com', 'secret123');
    const tok = await svc.login('login@a.com', 'secret123');
    expect(tok.access_token).toBeDefined();
    expect(typeof tok.access_token).toBe('string');
  });
});
