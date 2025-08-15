import { request } from '~/utils';

export const adminApi = {
  getUsers: async (query?: string, cursor?: string, limit: number = 100) => {
    const params = new URLSearchParams();
    if (query) params.append('query', query);
    if (cursor) params.append('cursor', cursor);
    params.append('limit', limit.toString());

    return request(`/api/admin/users?${params.toString()}`);
  },

  getUser: async (userId: string) => {
    return request(`/api/admin/users/${userId}`);
  },

  banUser: async (userId: string, data: any) => {
    return request(`/api/admin/users/${userId}/ban`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  unbanUser: async (userId: string) => {
    return request(`/api/admin/users/${userId}/ban`, {
      method: 'DELETE',
    });
  },

  deleteUser: async (userId: string) => {
    return request(`/api/admin/users/${userId}`, {
      method: 'DELETE',
    });
  },

  updateUserBalance: async (userId: string, data: any) => {
    return request(`/api/admin/users/${userId}/balance`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  getUserPolicy: async (userId: string) => {
    return request(`/api/admin/users/${userId}/policy`);
  },

  updateUserPolicy: async (userId: string, data: any) => {
    return request(`/api/admin/users/${userId}/policy`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  // Bulk approve/reject users
  bulkApproveUsers: async (userIds: string[], action: 'approve' | 'reject') => {
    return request(`/api/admin/users/approve`, {
      method: 'POST',
      body: JSON.stringify({ userIds, action }),
    });
  },

  // Groups API
  listGroups: async () => request(`/api/admin/groups`),
  createGroup: async (data: any) =>
    request(`/api/admin/groups`, { method: 'POST', body: JSON.stringify(data) }),
  updateGroup: async (id: string, patch: any) =>
    request(`/api/admin/groups/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteGroup: async (id: string) =>
    request(`/api/admin/groups/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  updateGroupMembership: async (id: string, data: { add?: string[]; remove?: string[] }) =>
    request(`/api/admin/groups/${encodeURIComponent(id)}/users`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateRegistrationSettings: async (data: {
    requireApproval?: boolean;
    defaultGroupId?: string;
  }) =>
    request(`/api/admin/groups/settings/registration`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // Admin interface toggles
  updateInterface: async (data: {
    endpointsMenu?: boolean;
    modelSelect?: boolean;
    parameters?: boolean;
    presets?: boolean;
    defaultAgentId?: string;
    defaultAgentByRole?: Record<string, string>;
  }) => {
    return request(`/api/config/interface`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  // Admin MCP enablement overrides per server
  updateMCPOverrides: async (data: { enabled?: Record<string, boolean> }) => {
    return request(`/api/config/mcp`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  updateBalance: async (data: { enabled?: boolean; startBalance?: number }) => {
    return request(`/api/config/balance`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  updateModelSpecs: async (data: { enabled: Record<string, boolean> }) => {
    return request(`/api/config/model-specs`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  // Admin Config CRUD (YAML parity)
  updateMemory: async (data: { memory: any }) => {
    return request(`/api/config/memory`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  updateEndpoints: async (data: { endpoints: Record<string, any> }) => {
    return request(`/api/config/endpoints`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  createCustomEndpoint: async (endpoint: Record<string, any>) => {
    return request(`/api/config/endpoints/custom`, {
      method: 'POST',
      body: JSON.stringify({ endpoint }),
    });
  },

  updateCustomEndpoint: async (name: string, patch: Record<string, any>) => {
    return request(`/api/config/endpoints/custom/${encodeURIComponent(name)}`, {
      method: 'PATCH',
      body: JSON.stringify({ patch }),
    });
  },

  deleteCustomEndpoint: async (name: string) => {
    return request(`/api/config/endpoints/custom/${encodeURIComponent(name)}`, {
      method: 'DELETE',
    });
  },

  createMCPServer: async (args: { name: string; server: Record<string, any> }) => {
    return request(`/api/config/mcp/server`, {
      method: 'POST',
      body: JSON.stringify(args),
    });
  },

  updateMCPServer: async (name: string, patch: Record<string, any>) => {
    return request(`/api/config/mcp/server/${encodeURIComponent(name)}`, {
      method: 'PATCH',
      body: JSON.stringify({ patch }),
    });
  },

  deleteMCPServer: async (name: string) => {
    return request(`/api/config/mcp/server/${encodeURIComponent(name)}`, {
      method: 'DELETE',
    });
  },

  reloadMCP: async () => {
    return request(`/api/config/mcp/reload`, { method: 'POST' });
  },

  reinitializeMCPServer: async (name: string) => {
    return request(`/api/mcp/${encodeURIComponent(name)}/reinitialize`, {
      method: 'POST',
    });
  },

  // MCP setup details (merged config + connections)
  getMCPSetup: async () => {
    return request(`/api/mcp/setup`);
  },

  getUsageStats: async (filters: any) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== 'all') params.append(key, value as string);
    });

    return request(`/api/admin/reporting/usage/stats?${params.toString()}`);
  },

  getUsageData: async (filters: any) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== 'all') params.append(key, value as string);
    });

    return request(`/api/admin/reporting/usage/data?${params.toString()}`);
  },

  getAuditStats: async (filters: any) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== 'all') params.append(key, value as string);
    });

    return request(`/api/admin/reporting/audit/stats?${params.toString()}`);
  },

  getAuditData: async (filters: any) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== 'all') params.append(key, value as string);
    });

    return request(`/api/admin/reporting/audit/data?${params.toString()}`);
  },

  updateAgentAccess: async (agentId: string, data: any) => {
    return request(`/api/agents/${agentId}/access`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },
};
