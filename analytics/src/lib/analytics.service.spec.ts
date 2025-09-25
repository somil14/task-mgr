// analytics/src/lib/analytics.service.spec.ts
import { Test } from '@nestjs/testing';
import { AnalyticsService } from './analytics.service';
import { MongooseModule, getModelToken } from '@nestjs/mongoose';
import { TaskSchema, UserSchema, Task, User } from '@task-mgr/models';
import { Model } from 'mongoose';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

jest.setTimeout(120_000);

describe('AnalyticsService', () => {
  let svc: AnalyticsService;
  let mongod: MongoMemoryServer | undefined;
  let UserModel: Model<User>;
  let TaskModel: Model<Task>;

  beforeAll(async () => {
    let uri: string;

    try {
      mongod = await MongoMemoryServer.create({
        binary: { version: '6.0.6' },
        instance: { storageEngine: 'wiredTiger' },
        spawn: { timeout: 60_000 },
      });
      uri = mongod.getUri();
    } catch (err) {
      console.warn(
        'mongodb-memory-server failed to start, falling back to local Mongo:',
        (err as Error)?.message ?? err
      );
      const envUri = (process.env as Record<string, string | undefined>)['TEST_MONGO_URI'];
      const dbName = `taskmgr_test_${Date.now()}`;
      uri = (envUri || 'mongodb://127.0.0.1:27017') + `/${dbName}`;
    }

    const modRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(uri),
        MongooseModule.forFeature([
          { name: 'User', schema: UserSchema },
          { name: 'Task', schema: TaskSchema },
        ]),
      ],
      providers: [AnalyticsService],
    }).compile();

    svc = modRef.get(AnalyticsService);
    UserModel = modRef.get<Model<User>>(getModelToken('User'));
    TaskModel = modRef.get<Model<Task>>(getModelToken('Task'));
  });

  afterAll(async () => {
    await mongoose.disconnect().catch(() => undefined);
    if (mongod) await mongod.stop().catch(() => undefined);
  });

  // ✅ put this OUTSIDE the `it()` (cleans collections across runs)
  beforeEach(async () => {
    await UserModel.deleteMany({});
    await TaskModel.deleteMany({});
  });

  it('computes status counts, per-user counts, and avg completion', async () => {
    const [u1, u2] = await UserModel.create([
      { email: 'a@a.com', passwordHash: 'x', roles: ['USER'] },
      { email: 'b@b.com', passwordHash: 'x', roles: ['USER'] },
    ]);

    await TaskModel.create([
      { title: 'T1', ownerId: u1.id, status: 'TODO' },
      { title: 'T2', ownerId: u1.id, status: 'DONE', completedAt: new Date(Date.now() + 1000) },
      { title: 'T3', ownerId: u2.id, status: 'DONE', completedAt: new Date(Date.now() + 2000) },
    ]);

    const out = await svc.tasksAnalytics();

    expect(out.byStatus['TODO']).toBe(1);
    expect(out.byStatus['DONE']).toBe(2);

    type PerUser = { userId: string; count: number };
    expect(out.perUser.find((x: PerUser) => x.userId === u1.id)?.count).toBe(2);
    expect(out.perUser.find((x: PerUser) => x.userId === u2.id)?.count).toBe(1);
    expect(out.averageCompletionMs).toBeGreaterThan(0);
  });
});
