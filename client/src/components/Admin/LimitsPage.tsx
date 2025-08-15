import { useState } from 'react';
import { Sliders, Edit, Save, X } from 'lucide-react';
import { SystemRoles, Permissions, PermissionTypes } from 'librechat-data-provider';
import { useLocalize, useAuthContext } from '~/hooks';
import { Button, Input, Switch } from '@librechat/client';
import { useUpdateAgentPermissionsMutation } from '~/data-provider/roles';
import { useGetStartupConfig } from '~/data-provider/Endpoints/queries';
import { adminApi } from '~/data-provider/Admin/api';

export const LimitsPage = () => {
  const localize = useLocalize();
  const { user, roles } = useAuthContext();
  const [editMode, setEditMode] = useState(false);
  const updateAgentPerms = useUpdateAgentPermissionsMutation();
  const { data: startupConfig } = useGetStartupConfig();
  
  const [userAgentLimit, setUserAgentLimit] = useState(
    roles?.[SystemRoles.USER]?.permissions?.[PermissionTypes.AGENTS]?.[Permissions.MAX_CREATE] || 10
  );
  
  const [adminAgentLimit, setAdminAgentLimit] = useState(
    roles?.[SystemRoles.ADMIN]?.permissions?.[PermissionTypes.AGENTS]?.[Permissions.MAX_CREATE] || 100
  );

  if (user?.role !== SystemRoles.ADMIN) {
    return null;
  }

  const [balanceEnabled, setBalanceEnabled] = useState<boolean>(
    startupConfig?.balance?.enabled ?? false,
  );
  const [startBalance, setStartBalance] = useState<number>(
    startupConfig?.balance?.startBalance ?? 0,
  );

  const handleSave = async () => {
    await Promise.all([
      updateAgentPerms.mutateAsync({
        roleName: SystemRoles.USER,
        updates: { [Permissions.MAX_CREATE]: Number(userAgentLimit) },
      }),
      updateAgentPerms.mutateAsync({
        roleName: SystemRoles.ADMIN,
        updates: { [Permissions.MAX_CREATE]: Number(adminAgentLimit) },
      }),
      adminApi.updateBalance({ enabled: balanceEnabled, startBalance: Number(startBalance) }),
    ]);
    setEditMode(false);
  };

  const handleCancel = () => {
    setEditMode(false);
  };

  return (
    <div className="p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold">{localize('com_ui_limits')}</h3>
        {!editMode ? (
          <Button
            size="sm"
            variant="outline"
            className="gap-1"
            onClick={() => setEditMode(true)}
          >
            <Edit className="h-4 w-4" />
            {localize('com_ui_edit')}
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="gap-1"
              onClick={handleCancel}
            >
              <X className="h-4 w-4" />
              {localize('com_ui_cancel')}
            </Button>
            <Button
              size="sm"
              variant="submit"
              className="gap-1"
              onClick={handleSave}
            >
              <Save className="h-4 w-4" />
              {localize('com_ui_save')}
            </Button>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
        <h4 className="mb-4 font-medium">{localize('com_ui_agent_creation_limits')}</h4>
        <div className="space-y-4">
          <div>
            <p className="mb-1 font-medium">{SystemRoles.USER}</p>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min="0"
                value={userAgentLimit}
                onChange={(e) => setUserAgentLimit(parseInt(e.target.value))}
                disabled={!editMode}
                className="w-24"
              />
              <span className="text-sm text-text-secondary">
                {localize('com_ui_max_agents_per_user')}
              </span>
            </div>
          </div>
          <div>
            <p className="mb-1 font-medium">{SystemRoles.ADMIN}</p>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min="0"
                value={adminAgentLimit}
                onChange={(e) => setAdminAgentLimit(parseInt(e.target.value))}
                disabled={!editMode}
                className="w-24"
              />
              <span className="text-sm text-text-secondary">
                {localize('com_ui_max_agents_per_user')}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-border-light bg-surface-secondary p-4">
        <h4 className="mb-4 font-medium">{localize('com_ui_token_limits')}</h4>
        <div className="space-y-4">
          <div>
            <p className="mb-1 font-medium">{localize('com_ui_balance_enforcement')}</p>
            <div className="flex items-center gap-2">
              <Switch
                checked={balanceEnabled}
                onCheckedChange={setBalanceEnabled}
                disabled={!editMode}
              />
              <span className="text-sm text-text-secondary">
                {localize('com_ui_balance_enforcement_description')}
              </span>
            </div>
          </div>
          <div>
            <p className="mb-1 font-medium">{localize('com_ui_starting_balance')}</p>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min="0"
                value={startBalance}
                onChange={(e) => setStartBalance(parseInt(e.target.value))}
                disabled={!editMode}
                className="w-24"
              />
              <span className="text-sm text-text-secondary">
                {localize('com_ui_tokens_for_new_users')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LimitsPage;
