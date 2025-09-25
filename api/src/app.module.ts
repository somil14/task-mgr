import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { DataAccessModule } from '@task-mgr/data-access';
import { AuthModule } from '@task-mgr/auth';
import { UsersModule } from '@task-mgr/users';
import { TasksModule } from '@task-mgr/tasks';
import { AnalyticsModule } from '@task-mgr/analytics';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: 'api/.env' }),
    ThrottlerModule.forRoot([ { ttl: 60_000, limit: 120 } ]), // 120 req/min per IP
    DataAccessModule,
    AuthModule, UsersModule, TasksModule, AnalyticsModule,
  ],
})
export class AppModule {}
