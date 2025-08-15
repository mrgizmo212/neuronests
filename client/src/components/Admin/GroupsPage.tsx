import { useEffect, useMemo, useState } from 'react';
import { SystemRoles } from 'librechat-data-provider';
import { useLocalize, useAuthContext } from '~/hooks';
import { Button, Input, Textarea } from '@librechat/client';
import { adminApi } from '~/data-provider/Admin/api';

export default function GroupsPage() {
  const localize = useLocalize();
  const { user, token, isAuthenticated } = useAuthContext();
  const isAdmin = user?.role === SystemRoles.ADMIN;
  const t = (key: string, fallback: string) => {
    const v = (localize as any)(key);
    return v && v !== key ? v : fallback;
  };
  const [loading, setLoading] = useState(false);
  const [groups, setGroups] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [defaultGroupId, setDefaultGroupId] = useState('');
  const [requireApprovalGlobal, setRequireApprovalGlobal] = useState(false);

  const fetchGroups = async () => {
    setLoading(true);
    try {
      const data = await adminApi.listGroups();
      setGroups(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin && isAuthenticated && token) {
      fetchGroups();
    }
  }, [isAdmin, isAuthenticated, token]);

  const handleCreate = async () => {
    setLoading(true);
    try {
      await adminApi.createGroup({ name, description, requiresApproval });
      setName('');
      setDescription('');
      setRequiresApproval(false);
      await fetchGroups();
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setLoading(true);
    try {
      await adminApi.deleteGroup(id);
      await fetchGroups();
    } finally {
      setLoading(false);
    }
  };

  const handleSaveRegistration = async () => {
    setLoading(true);
    try {
      await adminApi.updateRegistrationSettings({
        requireApproval: requireApprovalGlobal,
        defaultGroupId: defaultGroupId || undefined,
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin) return null;

  return (
    <div className="p-4 space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{t('com_ui_groups', 'Groups')}</h3>
      </div>

      <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Input placeholder={t('com_ui_name', 'Name')} value={name} onChange={(e: any) => setName(e.target.value)} />
          <Input placeholder={t('com_ui_description', 'Description')} value={description} onChange={(e: any) => setDescription(e.target.value)} />
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={requiresApproval} onChange={(e) => setRequiresApproval(e.target.checked)} />
            {t('com_ui_requires_approval', 'Requires Approval')}
          </label>
        </div>
        <div className="mt-3 flex justify-end">
          <Button size="sm" variant="submit" onClick={handleCreate} disabled={!name || loading}>
            {t('com_ui_create', 'Create')}
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
        <h4 className="mb-2 font-medium">{t('com_ui_registration_policy', 'Registration Policy')}</h4>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={requireApprovalGlobal} onChange={(e) => setRequireApprovalGlobal(e.target.checked)} />
            {t('com_ui_require_approval', 'Require Approval')}
          </label>
          <select className="rounded-md border border-gray-500 bg-white px-2 py-2 text-base text-black dark:bg-gray-800 dark:text-gray-100" value={defaultGroupId} onChange={(e) => setDefaultGroupId(e.target.value)}>
            <option value="">{t('com_ui_default_group', 'Default Group (optional)')}</option>
            {groups.map((g) => (
              <option key={g._id} value={g._id}>{g.name}</option>
            ))}
          </select>
          <div />
        </div>
        <div className="mt-3 flex justify-end">
          <Button size="sm" variant="submit" onClick={handleSaveRegistration} disabled={loading}>
            {t('com_ui_save', 'Save')}
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border-light">
        <table className="w-full">
          <thead className="bg-surface-tertiary">
            <tr>
              <th className="p-2 text-left">{t('com_ui_name', 'Name')}</th>
              <th className="p-2 text-left">{t('com_ui_description', 'Description')}</th>
              <th className="p-2 text-left">{t('com_ui_requires_approval', 'Requires Approval')}</th>
              <th className="p-2 text-left">{t('com_ui_actions', 'Actions')}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="p-3" colSpan={4}>{t('com_ui_loading', 'Loading...')}</td></tr>
            ) : groups.length === 0 ? (
              <tr><td className="p-3" colSpan={4}>{t('com_ui_no_results', 'No groups')}</td></tr>
            ) : (
              groups.map((g) => (
                <tr key={g._id} className="border-t border-border-light">
                  <td className="p-2">{g.name}</td>
                  <td className="p-2">{g.description || '-'}</td>
                  <td className="p-2">{g.requiresApproval ? 'Yes' : 'No'}</td>
                  <td className="p-2">
                    <div className="flex gap-2">
                      <Button size="sm" variant="destructive" onClick={() => handleDelete(g._id)} disabled={loading}>
                        {t('com_ui_delete', 'Delete')}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}


