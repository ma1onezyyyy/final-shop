import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';
import type { IUser } from './User';

export interface IMessage extends Document {
  from: Types.ObjectId | IUser;
  to: Types.ObjectId | IUser;
  content: string;
  isRead: boolean;
  messageType: 'TEXT' | 'SYSTEM';
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    from: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    to: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    messageType: {
      type: String,
      enum: ['TEXT', 'SYSTEM'],
      default: 'TEXT',
      required: true,
    },
  },
  { timestamps: true },
);

messageSchema.index({ from: 1, to: 1, createdAt: -1 });
messageSchema.index({ to: 1, from: 1, createdAt: -1 });

export const Message: Model<IMessage> =
  mongoose.models.Message || mongoose.model<IMessage>('Message', messageSchema);
