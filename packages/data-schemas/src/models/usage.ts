import { type Model } from 'mongoose';
import { usageSchema } from '../schema';
import type { IUsage } from '../types';

export function createUsageModel(mongoose: typeof import('mongoose')): Model<IUsage> {
  return mongoose.model<IUsage>('Usage', usageSchema);
}
