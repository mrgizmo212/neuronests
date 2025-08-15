import { type Model } from 'mongoose';
import { auditSchema } from '../schema';
import type { IAudit } from '../types';

export function createAuditModel(mongoose: typeof import('mongoose')): Model<IAudit> {
  return mongoose.model<IAudit>('Audit', auditSchema);
}
