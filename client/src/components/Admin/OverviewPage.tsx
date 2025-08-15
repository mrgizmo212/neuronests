import { useState, useEffect } from 'react';
import { BarChart3, Users, Settings, Server } from 'lucide-react';
import { SystemRoles } from 'librechat-data-provider';
import { useLocalize, useAuthContext } from '~/hooks';
import { useGetAdminUsersQuery, useGetAdminAgentsQuery } from '~/data-provider/Admin';
import { useGetStartupConfig } from '~/data-provider/Endpoints/queries';

export const OverviewPage = () => {
  const localize = useLocalize();
  const { user } = useAuthContext();
  const [userCount, setUserCount] = useState(0);
  const [agentCount, setAgentCount] = useState(0);
  const [globalAgentCount, setGlobalAgentCount] = useState(0);

  const { data: usersData } = useGetAdminUsersQuery({ limit: 1 });
  const { data: agentsData } = useGetAdminAgentsQuery({ admin: true });
  const { data: startupConfig } = useGetStartupConfig();

  useEffect(() => {
    if (usersData?.users) {
      setUserCount(usersData.users.length);
    }
  }, [usersData]);

  useEffect(() => {
    if (!agentsData) return;
    setAgentCount(agentsData.length);

    const instanceProjectId = startupConfig?.instanceProjectId;
    if (!instanceProjectId) {
      setGlobalAgentCount(0);
      return;
    }

    const globalCount = agentsData.reduce((acc: number, agent: any) => {
      const projectIds = Array.isArray(agent.projectIds) ? agent.projectIds : [];
      const isGlobal = projectIds.some((p: any) => (p?.toString?.() ?? p) === instanceProjectId);
      return acc + (isGlobal ? 1 : 0);
    }, 0);
    setGlobalAgentCount(globalCount);
  }, [agentsData, startupConfig?.instanceProjectId]);

  if (user?.role !== SystemRoles.ADMIN) {
    return null;
  }

  return (
    <div className="p-4">
      <h3 className="mb-4 text-lg font-semibold">{localize('com_ui_overview')}</h3>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-500" />
            <h4 className="font-medium">{localize('com_ui_users')}</h4>
          </div>
          <p className="mt-2 text-2xl font-bold">{userCount}</p>
        </div>
        <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-green-500" />
            <h4 className="font-medium">{localize('com_ui_agents')}</h4>
          </div>
          <p className="mt-2 text-2xl font-bold">{agentCount}</p>
          <p className="text-sm text-text-secondary">
            {globalAgentCount} {localize('com_ui_global')}
          </p>
        </div>
        <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
          <div className="flex items-center gap-2">
            <Server className="h-5 w-5 text-purple-500" />
            <h4 className="font-medium">{localize('com_ui_endpoints')}</h4>
          </div>
          <p className="mt-2 text-2xl font-bold">-</p>
        </div>
      </div>
      <div className="mt-8">
        <h4 className="mb-2 font-medium">{localize('com_ui_activity')}</h4>
        <div className="h-64 rounded-lg border border-border-light bg-surface-secondary p-4">
          <div className="flex h-full items-center justify-center">
            <BarChart3 className="h-12 w-12 text-text-secondary opacity-50" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default OverviewPage;
