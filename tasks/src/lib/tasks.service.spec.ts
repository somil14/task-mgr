// tasks/src/lib/tasks.service.spec.ts
import { Test } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongooseModule, getModelToken } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { JwtModule } from '@nestjs/jwt';

import { TasksService } from './tasks.service';
import { TaskSchema, UserSchema, Task, User } from '@task-mgr/models';

jest.setTimeout(120_000);

describe('TasksService', () => {
  let svc: TasksService;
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
        JwtModule.register({ secret: 'test', signOptions: { expiresIn: '1h' } }),
      ],
      providers: [TasksService],
    }).compile();

    svc = modRef.get(TasksService);
    UserModel = modRef.get<Model<User>>(getModelToken('User'));
    TaskModel = modRef.get<Model<Task>>(getModelToken('Task'));
  });

  afterAll(async () => {
    await mongoose.disconnect().catch(() => undefined);
    if (mongod) await mongod.stop().catch(() => undefined);
  });

  beforeEach(async () => {
    // clean state each test (especially important when falling back to local mongo)
    await UserModel.deleteMany({});
    await TaskModel.deleteMany({});
  });

  it('creates and lists tasks by owner', async () => {
    const user = await UserModel.create({
      email: 't@a.com',
      passwordHash: 'x',
      roles: ['USER'],
    });

    await svc.create(user.id, { title: 'T1' } as any);

    const out = await svc.list(
      { sub: user.id, roles: ['USER'] }, // user shape expected by service
      { page: 1, limit: 10 }
    );

    expect(out.items[0]['title']).toBe('T1');
  });

  it('forbids updating others tasks', async () => {
    const [u1, u2] = await UserModel.create([
      { email: 'a@a.com', passwordHash: 'x', roles: ['USER'] },
      { email: 'b@b.com', passwordHash: 'x', roles: ['USER'] },
    ]);

    const t = await TaskModel.create({
      title: 'Nope',
      ownerId: u1.id,
      status: 'TODO',
    });

    await expect(
      svc.update(
        t.id,
        { sub: u2.id, roles: ['USER'] },
        { status: 'DONE' } as any
      )
    ).rejects.toThrow();
  });

  it('sets completedAt when status becomes DONE', async () => {
    const u = await UserModel.create({
      email: 'c@c.com',
      passwordHash: 'x',
      roles: ['USER'],
    });
    const t = await TaskModel.create({
      title: 'Complete me',
      ownerId: u.id,
      status: 'TODO',
    });

    const updated = await svc.update(
      t.id,
      { sub: u.id, roles: ['USER'] },
      { status: 'DONE' } as any
    );
    expect(updated['completedAt']).toBeTruthy();
  });
});
