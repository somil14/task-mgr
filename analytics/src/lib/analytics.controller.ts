import { Controller, Get, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard, Roles, RolesGuard } from '@task-mgr/auth';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly svc: AnalyticsService) {}
  @Roles('ADMIN')
  @Get('tasks')
  tasks()
  {
    return this.svc.tasksAnalytics();
  }
}
