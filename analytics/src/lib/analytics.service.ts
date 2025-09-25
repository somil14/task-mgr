import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

type TaskDoc = {
  _id: Types.ObjectId;
  title: string;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE';
  ownerId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
};

export interface TasksAnalytics {
  byStatus: Record<string, number>;
  perUser: { userId: string; count: number }[];
  averageCompletionMs: number | null;
}

@Injectable()
export class AnalyticsService {
  constructor(@InjectModel('Task') private readonly taskModel: Model<TaskDoc>) {}

  async tasksAnalytics(): Promise<TasksAnalytics> {
    const [byStatus, perUser, avg] = await Promise.all([
      this.taskModel.aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      this.taskModel.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $group: { _id: '$ownerId', count: { $sum: 1 } } },
      ]),
      this.taskModel.aggregate<{ avgMs: number }>([
        { $match: { status: 'DONE', completedAt: { $ne: null } } },
        {
          $project: {
            diff: { $subtract: ['$completedAt', '$createdAt'] },
          },
        },
        { $group: { _id: null, avgMs: { $avg: '$diff' } } },
      ]),
    ]);

    const byStatusMap: Record<string, number> = {};
    for (const row of byStatus) byStatusMap[row._id] = row.count;

    return {
      byStatus: byStatusMap,
      perUser: perUser.map((r) => ({ userId: r._id.toString(), count: r.count })),
      averageCompletionMs: avg[0]?.avgMs ?? null,
    };
  }
}
