import { Schema } from 'mongoose';

export const UsageSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      required: true,
      index: true,
    },
    endpoint: {
      type: String,
      required: true,
      index: true,
    },
    model: {
      type: String,
      required: true,
      index: true,
    },
    agentId: {
      type: String,
      index: true,
    },
    tokensIn: {
      type: Number,
      required: true,
      default: 0,
    },
    tokensOut: {
      type: Number,
      required: true,
      default: 0,
    },
    month: {
      type: String,
      required: true,
      index: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

UsageSchema.index({ userId: 1, month: 1 });
UsageSchema.index({ role: 1, month: 1 });
UsageSchema.index({ endpoint: 1, month: 1 });
UsageSchema.index({ agentId: 1, month: 1 });

export default UsageSchema;
