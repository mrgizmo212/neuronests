import { useEffect, useMemo, useState } from 'react';
import { Edit, Save, X } from 'lucide-react';
import * as Ariakit from '@ariakit/react';
import { DropdownPopup, Switch as UISwitch } from '@librechat/client';
import { Permissions, PermissionTypes } from 'librechat-data-provider';
import { useGetRole } from '~/data-provider/roles';
import { dataService } from 'librechat-data-provider';
import { SystemRoles } from 'librechat-data-provider';
import { useLocalize, useAuthContext } from '~/hooks';
import { Button, Switch } from '@librechat/client';
import { useGetStartupConfig } from '~/data-provider/Endpoints/queries';
import { adminApi } from '~/data-provider/Admin/api';

export const EndpointsModelsPage = () => {
  const localize = useLocalize();
  const { user } = useAuthContext();
  const [editMode, setEditMode] = useState(false);
  const { data: startupConfig } = useGetStartupConfig();
  const [endpointsMenu, setEndpointsMenu] = useState<boolean>(
    startupConfig?.interface?.endpointsMenu ?? true,
  );
  const [modelSelect, setModelSelect] = useState<boolean>(
    startupConfig?.interface?.modelSelect ?? true,
  );
  const [parameters, setParameters] = useState<boolean>(
    startupConfig?.interface?.parameters ?? true,
  );
  const [presets, setPresets] = useState<boolean>(startupConfig?.interface?.presets ?? true);
  // Deterministic defaults (free text to avoid blocking on lists)
  const [defaultAgentId, setDefaultAgentId] = useState<string>(
    (startupConfig?.interface as any)?.defaultAgentId ?? '',
  );
  const [defaultAgentByRole, setDefaultAgentByRole] = useState<Record<string, string>>(
    ((startupConfig?.interface as any)?.defaultAgentByRole as Record<string, string>) ?? {},
  );

  const isAdmin = user?.role === SystemRoles.ADMIN;

  // Feature Access: Bookmarks & Attach Files (File Search)
  const [selectedRole, setSelectedRole] = useState<SystemRoles>(SystemRoles.USER);
  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);
  const roleQuery = useGetRole(selectedRole);
  const [bookmarkUse, setBookmarkUse] = useState<boolean>(false);
  const [fileSearchUse, setFileSearchUse] = useState<boolean>(false);

  useEffect(() => {
    const b = !!roleQuery.data?.permissions?.[PermissionTypes.BOOKMARKS]?.[Permissions.USE];
    const f = !!roleQuery.data?.permissions?.[PermissionTypes.FILE_SEARCH]?.[Permissions.USE];
    setBookmarkUse(b);
    setFileSearchUse(f);
  }, [roleQuery.data?.permissions]);

  const saveFeatureAccess = async () => {
    await Promise.all([
      dataService.updateBookmarkPermissions({
        roleName: selectedRole,
        updates: { [Permissions.USE]: bookmarkUse },
      }),
      dataService.updateFileSearchPermissions({
        roleName: selectedRole,
        updates: { [Permissions.USE]: fileSearchUse },
      }),
    ]);
  };

  const handleSave = async () => {
    await adminApi.updateInterface({
      endpointsMenu,
      modelSelect,
      parameters,
      presets,
      // Include hints if provided (empty string treated as undefined on server merge)
      ...(defaultAgentId ? { defaultAgentId } : {}),
      ...(Object.keys(defaultAgentByRole).length > 0 ? { defaultAgentByRole } : {}),
    });
    setEditMode(false);
  };

  const handleCancel = () => {
    setEditMode(false);
  };

  // Build editable model specs map
  const specs = useMemo(() => startupConfig?.modelSpecs?.list || [], [startupConfig?.modelSpecs]);
  const initialEnabledMap = useMemo(() => {
    const map = {} as Record<string, boolean>;
    const overrides = (startupConfig?.modelSpecs as any)?.overrides?.enabled || {};
    for (const spec of specs) {
      const key = `${spec.preset.endpoint}::${spec.preset.model}`;
      const ov = overrides[key];
      map[key] = ov === false ? false : true;
    }
    return map;
  }, [startupConfig?.modelSpecs, specs]);
  const [enabledMap, setEnabledMap] = useState<Record<string, boolean>>(initialEnabledMap);
  useEffect(() => {
    setEnabledMap(initialEnabledMap);
  }, [initialEnabledMap]);

  const toggleSpec = (key: string, value: boolean) => {
    setEnabledMap((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveSpecs = async () => {
    await adminApi.updateModelSpecs({ enabled: enabledMap });
  };

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold">{localize('com_ui_endpoints_and_models')}</h3>
        {!editMode ? (
          <Button size="sm" variant="outline" className="gap-1" onClick={() => setEditMode(true)}>
            <Edit className="h-4 w-4" />
            {localize('com_ui_edit')}
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="gap-1" onClick={handleCancel}>
              <X className="h-4 w-4" />
              {localize('com_ui_cancel')}
            </Button>
            <Button size="sm" variant="submit" className="gap-1" onClick={handleSave}>
              <Save className="h-4 w-4" />
              {localize('com_ui_save')}
            </Button>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
        <h4 className="mb-4 font-medium">{localize('com_ui_interface_settings')}</h4>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{localize('com_ui_endpoints_menu')}</p>
              <p className="text-sm text-text-secondary">
                {localize('com_ui_endpoints_menu_description')}
              </p>
            </div>
            <Switch
              checked={endpointsMenu}
              onCheckedChange={setEndpointsMenu}
              disabled={!editMode}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{localize('com_ui_model_select')}</p>
              <p className="text-sm text-text-secondary">
                {localize('com_ui_model_select_description')}
              </p>
            </div>
            <Switch checked={modelSelect} onCheckedChange={setModelSelect} disabled={!editMode} />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{localize('com_ui_parameters')}</p>
              <p className="text-sm text-text-secondary">
                {localize('com_ui_parameters_description')}
              </p>
            </div>
            <Switch checked={parameters} onCheckedChange={setParameters} disabled={!editMode} />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{localize('com_ui_presets')}</p>
              <p className="text-sm text-text-secondary">
                {localize('com_ui_presets_description')}
              </p>
            </div>
            <Switch checked={presets} onCheckedChange={setPresets} disabled={!editMode} />
          </div>

          {/* Deterministic defaults for Agents */}
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{localize('com_ui_default_agent_hint')}</p>
              <p className="text-sm text-text-secondary">{localize('com_ui_default_agent_desc')}</p>
            </div>
            <input
              className="min-w-[16rem] rounded-md border border-border-light bg-transparent p-2 text-sm"
              value={defaultAgentId}
              onChange={(e) => setDefaultAgentId(e.target.value)}
              placeholder={localize('com_ui_agent_id_placeholder')}
              disabled={!editMode}
            />
          </div>
          <div className="space-y-2">
            <div>
              <p className="font-medium">{localize('com_ui_per_role_agent_hint')}</p>
              <p className="text-sm text-text-secondary">
                {localize('com_ui_per_role_agent_desc')}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {(['USER', 'ADMIN'] as const).map((role) => (
                <div key={role} className="flex items-center justify-between gap-2">
                  <label className="w-24 text-sm font-medium">{role}</label>
                  <input
                    className="flex-1 rounded-md border border-border-light bg-transparent p-2 text-sm"
                    value={defaultAgentByRole?.[role] ?? ''}
                    onChange={(e) =>
                      setDefaultAgentByRole((prev) => ({ ...prev, [role]: e.target.value }))
                    }
                    placeholder="agent-id"
                    disabled={!editMode}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-border-light bg-surface-secondary p-4">
        <h4 className="mb-4 font-medium">{localize('com_ui_features_and_access')}</h4>
        <div className="mb-3 flex items-center gap-2">
          <span className="font-medium">{localize('com_ui_role_select')}</span>
          <DropdownPopup
            unmountOnHide={true}
            menuId="features-role-dropdown"
            isOpen={isRoleMenuOpen}
            setIsOpen={setIsRoleMenuOpen}
            trigger={
              <Ariakit.MenuButton className="inline-flex items-center justify-center rounded-lg border border-border-light bg-transparent px-2 py-1 text-text-primary">
                {selectedRole}
              </Ariakit.MenuButton>
            }
            items={[
              { label: SystemRoles.USER, onClick: () => setSelectedRole(SystemRoles.USER) },
              { label: SystemRoles.ADMIN, onClick: () => setSelectedRole(SystemRoles.ADMIN) },
            ]}
            itemClassName="items-center justify-center"
            sameWidth={true}
          />
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{localize('com_ui_bookmarks')}</p>
              <p className="text-sm text-text-secondary">{localize('com_ui_allow_use')}</p>
            </div>
            <UISwitch
              checked={bookmarkUse}
              onCheckedChange={setBookmarkUse}
              disabled={roleQuery.isLoading}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">{localize('com_ui_attach_files')}</p>
              <p className="text-sm text-text-secondary">{localize('com_ui_allow_use')}</p>
            </div>
            <UISwitch
              checked={fileSearchUse}
              onCheckedChange={setFileSearchUse}
              disabled={roleQuery.isLoading}
            />
          </div>
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <Button size="sm" variant="outline" className="gap-1" onClick={() => roleQuery.refetch()}>
            <X className="h-4 w-4" />
            {localize('com_ui_refresh')}
          </Button>
          <Button size="sm" variant="submit" className="gap-1" onClick={saveFeatureAccess}>
            <Save className="h-4 w-4" />
            {localize('com_ui_save')}
          </Button>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-border-light bg-surface-secondary p-4">
        <h4 className="mb-4 font-medium">{localize('com_ui_model_specs')}</h4>
        <div className="overflow-hidden rounded-lg border border-border-light">
          <table className="w-full">
            <thead className="bg-surface-tertiary">
              <tr>
                <th className="p-2 text-left">{localize('com_ui_name')}</th>
                <th className="p-2 text-left">{localize('com_ui_endpoint')}</th>
                <th className="p-2 text-left">{localize('com_ui_name')}</th>
                <th className="p-2 text-left">{localize('com_ui_enabled')}</th>
              </tr>
            </thead>
            <tbody>
              {specs.map((spec) => {
                const key = `${spec.preset.endpoint}::${spec.preset.model}`;
                const enabled = enabledMap[key] ?? true;
                return (
                  <tr key={key} className="border-t border-border-light">
                    <td className="p-2">{spec.name || spec.preset.model}</td>
                    <td className="p-2">{spec.preset.endpoint}</td>
                    <td className="p-2">{spec.preset.model}</td>
                    <td className="p-2">
                      <Switch
                        checked={enabled}
                        onCheckedChange={(val) => toggleSpec(key, val)}
                        disabled={!editMode}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {editMode && (
          <div className="mt-3 flex justify-end">
            <Button size="sm" variant="submit" className="gap-1" onClick={handleSaveSpecs}>
              <Save className="h-4 w-4" />
              {localize('com_ui_save')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default EndpointsModelsPage;
