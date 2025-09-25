// api-e2e/src/test/app.e2e-spec.ts
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';

import { AuthModule } from '@task-mgr/auth';          // ✅ add this
import { UsersModule } from '@task-mgr/users';
import { TasksModule } from '@task-mgr/tasks';
import { AnalyticsModule } from '@task-mgr/analytics';

import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';

jest.setTimeout(60_000);

describe('API e2e', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create({ binary: { version: '6.0.6' } });
    const uri = mongod.getUri();

    // Ensure both JwtStrategy and JwtService share the same secret in tests
    process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'default-test-secret';

    const modRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRoot(uri),
        AuthModule,                 // ✅ register JwtStrategy here
        UsersModule,
        TasksModule,
        AnalyticsModule,
      ],
    }).compile();

    app = modRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
    await mongoose.disconnect();
    await mongod.stop();
  });

  it('registers, logs in, creates and lists a task', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'e2e@a.com', password: 'secret123' })
      .expect(201);

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'e2e@a.com', password: 'secret123' })
      .expect(201);

    const token: string = login.body.access_token;

    await request(app.getHttpServer())
      .post('/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'E2E Task' })
      .expect(201);

    const list = await request(app.getHttpServer())
      .get('/tasks')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(Array.isArray(list.body.items)).toBe(true);
    expect(list.body.items[0].title).toBe('E2E Task');
  });
});
