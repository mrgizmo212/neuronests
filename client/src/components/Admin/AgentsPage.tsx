import { useState, useEffect } from 'react';
import { Settings, Search, Filter, Globe, Lock, User, Trash2, Shield } from 'lucide-react';
import { SystemRoles, dataService } from 'librechat-data-provider';
import { useLocalize, useAuthContext } from '~/hooks';
import { useGetStartupConfig } from '~/data-provider/Endpoints/queries';
import { formatDate } from '~/utils';
import {
  Button,
  Input,
  DropdownPopup,
  OGDialog,
  OGDialogTrigger,
  OGDialogTemplate,
} from '@librechat/client';
import { useGetAdminAgentsQuery } from '~/data-provider/Admin';
import { useDeleteAgentMutation } from '~/data-provider/Agents/mutations';
import { adminApi } from '~/data-provider/Admin/api';

export const AgentsPage = () => {
  const localize = useLocalize();
  const { user } = useAuthContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);

  const { data: agents, isLoading } = useGetAdminAgentsQuery({ admin: true });
  const deleteAgent = useDeleteAgentMutation({
    onSuccess: () => {
      // no-op; list refetch handled by query invalidation in hook
    },
  });

  const handleDelete = (agentId: string) => {
    deleteAgent.mutate({ agent_id: agentId });
  };

  // no-op placeholder (removed usage)

  const { data: startupConfig } = useGetStartupConfig();
  const [filteredAgents, setFilteredAgents] = useState<any[]>([]);

  useEffect(() => {
    if (!agents) return;

    let filtered = [...agents];

    const instanceProjectId = startupConfig?.instanceProjectId;
    if (instanceProjectId) {
      filtered = filtered.map((agent: any) => ({
        ...agent,
        isGlobal:
          Array.isArray(agent.projectIds) &&
          agent.projectIds.some((p: any) => (p?.toString?.() ?? p) === instanceProjectId),
      }));
    }

    if (searchQuery) {
      filtered = filtered.filter(
        (agent) =>
          agent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          agent.description?.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    }

    switch (filter) {
      case 'global':
        filtered = filtered.filter((agent) => agent.isGlobal);
        break;
      case 'private':
        filtered = filtered.filter((agent) => !agent.isGlobal);
        break;
      case 'collaborative':
        filtered = filtered.filter((agent) => agent.isCollaborative);
        break;
      case 'non-collaborative':
        filtered = filtered.filter((agent) => !agent.isCollaborative);
        break;
      default:
        break;
    }

    setFilteredAgents(filtered);
  }, [agents, searchQuery, filter, startupConfig?.instanceProjectId]);

  if (user?.role !== SystemRoles.ADMIN) {
    return null;
  }

  const filterOptions = [
    {
      label: localize('com_ui_all_agents'),
      onClick: () => setFilter('all'),
    },
    {
      label: localize('com_ui_global_only'),
      onClick: () => setFilter('global'),
    },
    {
      label: localize('com_ui_private_only'),
      onClick: () => setFilter('private'),
    },
    {
      label: localize('com_ui_collaborative'),
      onClick: () => setFilter('collaborative'),
    },
    {
      label: localize('com_ui_non_collaborative'),
      onClick: () => setFilter('non-collaborative'),
    },
  ];

  return (
    <div className="p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold">{localize('com_ui_agents')}</h3>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <Input
            className="pl-8"
            placeholder={localize('com_ui_search_agents')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <DropdownPopup
          unmountOnHide={true}
          menuId="agent-filter-dropdown"
          isOpen={isFilterMenuOpen}
          setIsOpen={setIsFilterMenuOpen}
          trigger={
            <Button size="sm" variant="outline" className="gap-1">
              <Filter className="h-4 w-4" />
              {localize('com_ui_filter')}
            </Button>
          }
          items={filterOptions}
          itemClassName="items-center justify-start"
          sameWidth={true}
        />
      </div>

      <div className="overflow-hidden rounded-lg border border-border-light">
        <table className="w-full">
          <thead className="bg-surface-tertiary">
            <tr>
              <th className="p-2 text-left">{localize('com_ui_name')}</th>
              <th className="p-2 text-left">{localize('com_ui_provider')}</th>
              <th className="p-2 text-center">{localize('com_ui_global')}</th>
              <th className="p-2 text-center">{localize('com_ui_collaborative')}</th>
              <th className="p-2 text-left">{localize('com_ui_author')}</th>
              <th className="p-2 text-left">{localize('com_ui_updated')}</th>
              <th className="p-2 text-left">{localize('com_ui_actions')}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} className="p-4 text-center">
                  {localize('com_ui_loading')}
                </td>
              </tr>
            ) : filteredAgents.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-4 text-center">
                  {localize('com_ui_no_agents_found')}
                </td>
              </tr>
            ) : (
              filteredAgents.map((agent) => (
                <tr key={agent.id} className="border-t border-border-light">
                  <td className="p-2">
                    <div className="flex items-center gap-2">
                      <Settings className="h-4 w-4 text-blue-500" />
                      {agent.name}
                    </div>
                  </td>
                  <td className="p-2">{agent.provider || '-'}</td>
                  <td className="p-2 text-center">
                    {agent.isGlobal ? (
                      <Globe className="mx-auto h-4 w-4 text-green-500" />
                    ) : (
                      <Lock className="mx-auto h-4 w-4 text-text-secondary" />
                    )}
                  </td>
                  <td className="p-2 text-center">
                    {agent.isCollaborative ? (
                      <User className="mx-auto h-4 w-4 text-green-500" />
                    ) : (
                      <Lock className="mx-auto h-4 w-4 text-text-secondary" />
                    )}
                  </td>
                  <td className="p-2">{agent.authorName || '-'}</td>
                  <td className="p-2">{agent?.updatedAt ? formatDate(agent.updatedAt) : '-'}</td>
                  <td className="p-2">
                    <div className="flex items-center gap-1">
                      <AgentAccessDialog agentId={agent.id} />
                      <OGDialog>
                        <OGDialogTrigger asChild>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 text-red-500"
                            aria-label="Delete agent"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </OGDialogTrigger>
                        <OGDialogTemplate
                          title={localize('com_ui_delete') + ' ' + localize('com_ui_agent')}
                          className="max-w-[420px]"
                          main={
                            <div className="text-sm">{localize('com_ui_delete_agent_confirm')}</div>
                          }
                          selection={{
                            selectText: localize('com_ui_delete'),
                            selectClasses: 'bg-red-600 hover:bg-red-700 text-white',
                            selectHandler: () => handleDelete(agent.id),
                          }}
                        />
                      </OGDialog>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <div>
          {filteredAgents.length > 0 && (
            <p className="text-sm text-text-secondary">
              {localize('com_ui_showing')} {filteredAgents.length} {localize('com_ui_agents')}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(currentPage - 1)}
          >
            {localize('com_ui_previous')}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={true}
            onClick={() => setCurrentPage(currentPage + 1)}
          >
            {localize('com_ui_next')}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AgentsPage;

function AgentAccessDialog({ agentId }: { agentId: string }) {
  const localize = useLocalize();
  const [allowedRoles, setAllowedRoles] = useState<string[]>([]);
  const [allowedUsers, setAllowedUsers] = useState<string[]>([]);
  const [allowedGroups, setAllowedGroups] = useState<string[]>([]);
  const [groups, setGroups] = useState<Array<{ _id: string; name: string }>>([]);
  const [open, setOpen] = useState(false);

  const onSave = async () => {
    try {
      const roles = allowedRoles.map((s) => s.trim()).filter(Boolean);
      const users = allowedUsers.map((s) => s.trim()).filter(Boolean);
      const groupsIds = allowedGroups.map((s) => s.trim()).filter(Boolean);
      await adminApi.updateAgentAccess(agentId, {
        allowedRoles: roles,
        allowedUsers: users,
        allowedGroups: groupsIds,
      });
      setOpen(false);
    } catch (_e) {
      // silent for now; admin api handles errors
    }
  };

  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const glist = await adminApi.listGroups();
        if (Array.isArray(glist)) {
          setGroups(glist.map((g: any) => ({ _id: g._id, name: g.name })));
        }
      } catch {
        // noop
      }
      try {
        const agent = await dataService.getAgentById({ agent_id: agentId });
        const access = (agent as any)?.access || {};
        setAllowedRoles(Array.isArray(access.allowedRoles) ? access.allowedRoles : []);
        setAllowedUsers(Array.isArray(access.allowedUsers) ? access.allowedUsers : []);
        setAllowedGroups(
          Array.isArray(access.allowedGroups)
            ? access.allowedGroups
                .map((v: any) => (typeof v === 'string' ? v : (v?._id?.toString?.() ?? '')))
                .filter(Boolean)
            : [],
        );
      } catch {
        // noop
      }
    })();
  }, [open, agentId]);

  return (
    <OGDialog open={open} onOpenChange={setOpen}>
      <OGDialogTrigger asChild>
        <Button
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0"
          aria-label={localize('com_ui_admin_settings')}
        >
          <Shield className="h-4 w-4" />
        </Button>
      </OGDialogTrigger>
      <OGDialogTemplate
        title={localize('com_ui_admin_settings') + ' - Access'}
        className="max-w-[520px]"
        main={
          <div className="flex flex-col gap-3">
            <div className="text-sm text-text-secondary">{localize('com_ui_admin_settings')}</div>
            <div>
              <label className="mb-1 block text-sm">{localize('com_ui_role_select')}</label>
              <Input
                value={allowedRoles.join(',')}
                onChange={(e) =>
                  setAllowedRoles(
                    e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  )
                }
                placeholder="ADMIN, USER"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm">{localize('com_ui_users')}</label>
              <Input
                value={allowedUsers.join(',')}
                onChange={(e) =>
                  setAllowedUsers(
                    e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  )
                }
                placeholder="<userId1>, <userId2>"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm">{'Groups'}</label>
              <div className="max-h-40 space-y-1 overflow-auto rounded-md border p-2">
                {groups.length === 0 ? (
                  <div className="text-sm text-text-secondary">{'No groups'}</div>
                ) : (
                  groups.map((g) => (
                    <label key={g._id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={allowedGroups.includes(g._id)}
                        onChange={() =>
                          setAllowedGroups((prev) =>
                            prev.includes(g._id)
                              ? prev.filter((id) => id !== g._id)
                              : [...prev, g._id],
                          )
                        }
                      />
                      <span>{g.name}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>
        }
        selection={{
          selectText: localize('com_ui_save'),
          selectHandler: onSave,
        }}
      />
    </OGDialog>
  );
}
