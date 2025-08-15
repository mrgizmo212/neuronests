import type { Document } from 'mongoose';

export interface TAudit {
  userId: string;
  actorId: string;
  role: string;
  action: string;
  resource: string;
  resourceId?: string;
  reason?: string;
  details?: any;
  timestamp: Date;
}

export interface AuditDocument extends TAudit, Document {}

export interface AuditQuery {
  from?: string;
  to?: string;
  type?: 'denial' | 'ban' | 'config' | 'user' | 'agent';
  userId?: string;
  actorId?: string;
  action?: string;
  resource?: string;
}

export interface AuditStats {
  totalEvents: number;
  denialCount: number;
  banCount: number;
  configChangeCount: number;
  recentEvents: TAudit[];
  eventsByType: Array<{ type: string; count: number }>;
}
