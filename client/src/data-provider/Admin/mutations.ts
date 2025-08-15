import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UseMutationOptions } from '@tanstack/react-query';
import { QueryKeys, dataService } from 'librechat-data-provider';
import { adminApi } from './api';


export const useUpdateUserBalance = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ userId, data }: { userId: string; data: any }) => 
      adminApi.updateUserBalance(userId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
};

export const useUpdateUserPolicy = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ userId, data }: { userId: string; data: any }) => 
      adminApi.updateUserPolicy(userId, data),
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'user', userId, 'policy'] });
    },
  });
};

export const useUpdateAgentAccess = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ agentId, data }: { agentId: string; data: any }) => 
      adminApi.updateAgentAccess(agentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });
};
