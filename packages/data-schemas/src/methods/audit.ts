import type { Model } from 'mongoose';
import type { IAudit, AuditQuery, AuditStats } from '../types';

export interface AuditMethods {
  getAuditStats: (query: AuditQuery) => Promise<AuditStats>;
  getAuditData: (query: AuditQuery) => Promise<IAudit[]>;
  createAuditLog: (data: Partial<IAudit>) => Promise<IAudit>;
}

export function createAuditMethods(mongoose: typeof import('mongoose')): AuditMethods {
  const Audit = mongoose.model<IAudit>('Audit');

  const getAuditStats = async (query: AuditQuery): Promise<AuditStats> => {
    const filter: any = {};
    
    if (query.from || query.to) {
      filter.timestamp = {};
      if (query.from) filter.timestamp.$gte = new Date(query.from);
      if (query.to) filter.timestamp.$lte = new Date(query.to);
    }
    
    if (query.type) {
      const typeActions: Record<string, string[]> = {
        denial: ['access_denied', 'quota_exceeded'],
        ban: ['user_banned', 'user_unbanned'],
        config: ['config_updated', 'mcp_configured'],
        user: ['user_created', 'user_deleted', 'balance_updated'],
        agent: ['agent_created', 'agent_updated', 'agent_deleted'],
      };
      filter.action = { $in: typeActions[query.type] || [] };
    }
    
    if (query.userId) filter.userId = query.userId;
    if (query.actorId) filter.actorId = query.actorId;
    if (query.action) filter.action = query.action;
    if (query.resource) filter.resource = query.resource;

    const [totalEvents, eventsByType, recentEvents] = await Promise.all([
      Audit.countDocuments(filter),
      Audit.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$action',
            count: { $sum: 1 },
          },
        },
        { $project: { type: '$_id', count: 1, _id: 0 } },
        { $sort: { count: -1 } },
      ]),
      Audit.find(filter)
        .populate('userId', 'email username')
        .populate('actorId', 'email username')
        .sort({ timestamp: -1 })
        .limit(10)
        .lean(),
    ]);

    const denialCount = eventsByType.filter(e => ['access_denied', 'quota_exceeded'].includes(e.type)).reduce((sum, e) => sum + e.count, 0);
    const banCount = eventsByType.filter(e => ['user_banned', 'user_unbanned'].includes(e.type)).reduce((sum, e) => sum + e.count, 0);
    const configChangeCount = eventsByType.filter(e => ['config_updated', 'mcp_configured'].includes(e.type)).reduce((sum, e) => sum + e.count, 0);

    return {
      totalEvents,
      denialCount,
      banCount,
      configChangeCount,
      recentEvents,
      eventsByType,
    };
  };

  const getAuditData = async (query: AuditQuery): Promise<IAudit[]> => {
    const filter: any = {};
    
    if (query.from || query.to) {
      filter.timestamp = {};
      if (query.from) filter.timestamp.$gte = new Date(query.from);
      if (query.to) filter.timestamp.$lte = new Date(query.to);
    }
    
    if (query.type) {
      const typeActions: Record<string, string[]> = {
        denial: ['access_denied', 'quota_exceeded'],
        ban: ['user_banned', 'user_unbanned'],
        config: ['config_updated', 'mcp_configured'],
        user: ['user_created', 'user_deleted', 'balance_updated'],
        agent: ['agent_created', 'agent_updated', 'agent_deleted'],
      };
      filter.action = { $in: typeActions[query.type] || [] };
    }
    
    if (query.userId) filter.userId = query.userId;
    if (query.actorId) filter.actorId = query.actorId;
    if (query.action) filter.action = query.action;
    if (query.resource) filter.resource = query.resource;

    return Audit.find(filter)
      .populate('userId', 'email username')
      .populate('actorId', 'email username')
      .sort({ timestamp: -1 })
      .limit(1000)
      .lean();
  };

  const createAuditLog = async (data: Partial<IAudit>): Promise<IAudit> => {
    return Audit.create(data);
  };

  return {
    getAuditStats,
    getAuditData,
    createAuditLog,
  };
}
