import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto, TaskQueryDto, UpdateTaskDto } from '@task-mgr/models';
import { JwtAuthGuard } from '@task-mgr/auth';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('tasks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Post() create(@Req() req: any, @Body() dto: CreateTaskDto) {
    return this.tasks.create(req.user.sub, dto);
  }

  @Get()
  @ApiQuery({ name: 'status', required: false, enum: ['TODO','IN_PROGRESS','DONE'] })
  @ApiQuery({ name: 'q', required: false, description: 'search in title/description' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  list(@Req() req: any, @Query() query: TaskQueryDto) {
    return this.tasks.list(req.user, query);
  }

  @Put(':id') update(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateTaskDto) {
    return this.tasks.update(id, req.user, dto);
  }
  @Delete(':id') remove(@Req() req: any, @Param('id') id: string) {
    return this.tasks.remove(id, req.user);
  }
}
