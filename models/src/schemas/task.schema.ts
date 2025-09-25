import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { TaskStatus } from '../enums/task-status.enum';

@Schema({ timestamps: true })
export class Task extends Document {
  @Prop({ required: true, trim: true }) title!: string;
  @Prop({ trim: true }) description?: string;

  @Prop({ type: String, enum: Object.values(TaskStatus), default: TaskStatus.TODO })
  status!: TaskStatus;

  @Prop({ type: Types.ObjectId, ref: 'User', index: true, required: true })
  ownerId!: Types.ObjectId;

  @Prop({ type: Date }) completedAt?: Date;
}
export const TaskSchema = SchemaFactory.createForClass(Task);
TaskSchema.index({ ownerId: 1, status: 1, createdAt: -1 });
TaskSchema.index({ title: 'text', description: 'text' });