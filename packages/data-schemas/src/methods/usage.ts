import type { Model } from 'mongoose';
import type { IUsage, UsageQuery, UsageStats } from '../types';

export interface UsageMethods {
  getUsageStats: (query: UsageQuery) => Promise<UsageStats>;
  getUsageData: (query: UsageQuery) => Promise<IUsage[]>;
}

export function createUsageMethods(mongoose: typeof import('mongoose')): UsageMethods {
  const Usage = mongoose.model<IUsage>('Usage');

  const getUsageStats = async (query: UsageQuery): Promise<UsageStats> => {
    const filter: any = {};
    
    if (query.from || query.to) {
      filter.timestamp = {};
      if (query.from) filter.timestamp.$gte = new Date(query.from);
      if (query.to) filter.timestamp.$lte = new Date(query.to);
    }
    
    if (query.userId) filter.userId = query.userId;
    if (query.role) filter.role = query.role;
    if (query.endpoint) filter.endpoint = query.endpoint;
    if (query.model) filter.model = query.model;
    if (query.agentId) filter.agentId = query.agentId;

    const [totalStats, topEndpoints, topModels, topAgents, usageByPeriod] = await Promise.all([
      Usage.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalTokens: { $sum: { $add: ['$tokensIn', '$tokensOut'] } },
            totalRequests: { $sum: 1 },
          },
        },
      ]),
      Usage.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$endpoint',
            tokens: { $sum: { $add: ['$tokensIn', '$tokensOut'] } },
            requests: { $sum: 1 },
          },
        },
        { $sort: { tokens: -1 } },
        { $limit: 10 },
        { $project: { endpoint: '$_id', tokens: 1, requests: 1, _id: 0 } },
      ]),
      Usage.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$model',
            tokens: { $sum: { $add: ['$tokensIn', '$tokensOut'] } },
            requests: { $sum: 1 },
          },
        },
        { $sort: { tokens: -1 } },
        { $limit: 10 },
        { $project: { model: '$_id', tokens: 1, requests: 1, _id: 0 } },
      ]),
      Usage.aggregate([
        { $match: { ...filter, agentId: { $exists: true, $ne: null } } },
        {
          $group: {
            _id: '$agentId',
            tokens: { $sum: { $add: ['$tokensIn', '$tokensOut'] } },
            requests: { $sum: 1 },
          },
        },
        { $sort: { tokens: -1 } },
        { $limit: 10 },
        { $project: { agentId: '$_id', tokens: 1, requests: 1, _id: 0 } },
      ]),
      Usage.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$month',
            tokens: { $sum: { $add: ['$tokensIn', '$tokensOut'] } },
            requests: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $project: { period: '$_id', tokens: 1, requests: 1, _id: 0 } },
      ]),
    ]);

    return {
      totalTokens: totalStats[0]?.totalTokens || 0,
      totalRequests: totalStats[0]?.totalRequests || 0,
      topEndpoints,
      topModels,
      topAgents,
      usageByPeriod,
    };
  };

  const getUsageData = async (query: UsageQuery): Promise<IUsage[]> => {
    const filter: any = {};
    
    if (query.from || query.to) {
      filter.timestamp = {};
      if (query.from) filter.timestamp.$gte = new Date(query.from);
      if (query.to) filter.timestamp.$lte = new Date(query.to);
    }
    
    if (query.userId) filter.userId = query.userId;
    if (query.role) filter.role = query.role;
    if (query.endpoint) filter.endpoint = query.endpoint;
    if (query.model) filter.model = query.model;
    if (query.agentId) filter.agentId = query.agentId;

    return Usage.find(filter)
      .populate('userId', 'email username')
      .sort({ timestamp: -1 })
      .limit(1000)
      .lean();
  };

  return {
    getUsageStats,
    getUsageData,
  };
}
