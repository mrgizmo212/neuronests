import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import type {
  UseInfiniteQueryOptions,
  QueryObserverResult,
  UseQueryOptions,
} from '@tanstack/react-query';
import { QueryKeys, dataService } from 'librechat-data-provider';
import { adminApi } from './api';


export const useGetAdminUsers = (query?: string, cursor?: string, limit?: number) => {
  return useQuery({
    queryKey: ['admin', 'users', query, cursor, limit],
    queryFn: () => adminApi.getUsers(query, cursor, limit || 100),
    enabled: true,
  });
};

// Wrapper matching component usage: useGetAdminUsersQuery({ query?, cursor? })
export const useGetAdminUsersQuery = (params?: { query?: string; cursor?: string }) => {
  return useGetAdminUsers(params?.query, params?.cursor);
};

export const useGetUsageStats = (filters: any) => {
  return useQuery({
    queryKey: ['admin', 'usage', 'stats', filters],
    queryFn: () => adminApi.getUsageStats(filters),
    enabled: true,
  });
};

export const useGetUsageData = (filters: any) => {
  return useQuery({
    queryKey: ['admin', 'usage', 'data', filters],
    queryFn: () => adminApi.getUsageData(filters),
    enabled: true,
  });
};

export const useGetAuditStats = (filters: any) => {
  return useQuery({
    queryKey: ['admin', 'audit', 'stats', filters],
    queryFn: () => adminApi.getAuditStats(filters),
    enabled: true,
  });
};

export const useGetAuditData = (filters: any) => {
  return useQuery({
    queryKey: ['admin', 'audit', 'data', filters],
    queryFn: () => adminApi.getAuditData(filters),
    enabled: true,
  });
};

// Admin agents list wrapper expected by components
export const useGetAdminAgentsQuery = (params?: any) => {
  return useQuery({
    queryKey: ['admin', 'agents', params],
    queryFn: () => dataService.listAgents(params as any),
    select: (res: any) => (res && res.data) || [],
    enabled: true,
  });
};

export const useGetUserPolicy = (userId: string) => {
  return useQuery({
    queryKey: ['admin', 'user', userId, 'policy'],
    queryFn: () => adminApi.getUserPolicy(userId),
    enabled: !!userId,
  });
};
