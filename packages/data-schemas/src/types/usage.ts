import type { Document } from 'mongoose';

export interface TUsage {
  userId: string;
  role: string;
  endpoint: string;
  model: string;
  agentId?: string;
  tokensIn: number;
  tokensOut: number;
  month: string;
  timestamp: Date;
}

export interface UsageDocument extends TUsage, Document {}

export interface UsageQuery {
  from?: string;
  to?: string;
  groupBy?: 'role' | 'user' | 'endpoint' | 'model' | 'agentId';
  userId?: string;
  role?: string;
  endpoint?: string;
  model?: string;
  agentId?: string;
}

export interface UsageStats {
  totalTokens: number;
  totalRequests: number;
  topEndpoints: Array<{ endpoint: string; tokens: number; requests: number }>;
  topModels: Array<{ model: string; tokens: number; requests: number }>;
  topAgents: Array<{ agentId: string; tokens: number; requests: number }>;
  usageByPeriod: Array<{ period: string; tokens: number; requests: number }>;
}
