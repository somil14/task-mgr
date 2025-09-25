import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TaskStatus } from '@task-mgr/models';
import { TaskQueryDto } from '@task-mgr/models';

@Injectable()
export class TasksService {
  constructor(@InjectModel('Task') private readonly taskModel: Model<any>) {}

  create(ownerId: string, dto: any) {
    return this.taskModel.create({ ...dto, ownerId: new Types.ObjectId(ownerId) });
  }

  async list(user: any, query: TaskQueryDto) {
    const isAdmin = user.roles?.includes('ADMIN');
    const base: any = isAdmin ? {} : { ownerId: new Types.ObjectId(user.sub) };
    if (query.status) base.status = query.status;

    // search
    if (query.q?.trim()) {
      base.$text = { $search: query.q.trim() };
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const cursor = this.taskModel.find(base).sort({ createdAt: -1 }).skip(skip).limit(limit).lean();
    const [items, total] = await Promise.all([
      cursor,
      this.taskModel.countDocuments(base),
    ]);

    return {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
      items,
    };
  }

  async update(id: string, user: any, dto: any) {
    const task = await this.taskModel.findById(id);
    if (!task) throw new NotFoundException();
    const isOwner = task.ownerId.toString() === user.sub;
    const isAdmin = user.roles?.includes('ADMIN');
    if (!isOwner && !isAdmin) throw new ForbiddenException();

    if (dto.status === TaskStatus.DONE && !task.completedAt) dto.completedAt = new Date();
    return this.taskModel.findByIdAndUpdate(id, dto, { new: true });
  }

  async remove(id: string, user: any) {
    const task = await this.taskModel.findById(id);
    if (!task) throw new NotFoundException();
    const isOwner = task.ownerId.toString() === user.sub;
    const isAdmin = user.roles?.includes('ADMIN');
    if (!isOwner && !isAdmin) throw new ForbiddenException();
    await task.deleteOne();
    return { deleted: true };
  }
}
