import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../app.module';
import { MongooseModule } from '@nestjs/mongoose';
import { startMemoryMongo } from '@task-mgr/utils';
import mongoose from 'mongoose';


describe('API e2e', () => {
  let app: INestApplication;
  let stopMongo: () => Promise<void>;

  beforeAll(async () => {
    const { uri, stop } = await startMemoryMongo();
    stopMongo = stop as any;

    const modRef = await Test.createTestingModule({
      imports: [
        // override the real connection with memory mongo
        MongooseModule.forRoot(uri),
        AppModule,
      ],
    }).compile();

    app = modRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
    await mongoose.disconnect();
    await stopMongo?.();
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

    const token = login.body.access_token as string;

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
