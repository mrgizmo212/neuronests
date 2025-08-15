import React, { useEffect, useMemo, useState } from 'react';
import { Users, Search, Ban, Trash2, DollarSign, Settings, Check, X } from 'lucide-react';
import { useGetAdminUsers, useGetUserPolicy, useUpdateUserPolicy } from '~/data-provider/Admin';
import { adminApi } from '~/data-provider/Admin/api';

export default function UsersPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);
  const [userOverrides, setUserOverrides] = useState({ agentMaxCreate: '', monthlyTokenCap: '' });
  const [allGroups, setAllGroups] = useState<Array<{ _id: string; name: string }>>([]);
  const [userGroups, setUserGroups] = useState<string[]>([]);
  const [groupMap, setGroupMap] = useState<Record<string, string>>({});

  const { data: users, isLoading } = useGetAdminUsers(searchTerm, undefined, 9999);
  const { data: userPolicy } = useGetUserPolicy(selectedUser?.id);
  const updateUserPolicyMutation = useUpdateUserPolicy();

  const toId = (v: any) =>
    typeof v === 'string' ? v : v?._id?.toString?.() ?? v?.toString?.() ?? '';

  const handleUserSelect = (user: any) => {
    setSelectedUser(user);
    setUserOverrides({
      agentMaxCreate: userPolicy?.agentMaxCreate?.toString() || '',
      monthlyTokenCap: userPolicy?.monthlyTokenCap?.toString() || '',
    });
    const ids = (user?.groups || []).map(toId).filter(Boolean);
    setUserGroups(ids);
    setIsUserDialogOpen(true);
  };

  const handleSaveUserOverrides = () => {
    if (!selectedUser) return;
    
    const data = {
      agentMaxCreate: userOverrides.agentMaxCreate ? parseInt(userOverrides.agentMaxCreate) : undefined,
      monthlyTokenCap: userOverrides.monthlyTokenCap ? parseInt(userOverrides.monthlyTokenCap) : undefined,
    };

    updateUserPolicyMutation.mutate({ userId: selectedUser.id, data }, {
      onSuccess: () => {
        setIsUserDialogOpen(false);
        setSelectedUser(null);
      },
    });
  };

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [usersPerPage, setUsersPerPage] = useState(50);

  const allFilteredUsers = (users?.users || []).filter((user: any) =>
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.username?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Paginate the filtered results
  const indexOfLastUser = currentPage * usersPerPage;
  const indexOfFirstUser = indexOfLastUser - usersPerPage;
  const filteredUsers = allFilteredUsers.slice(indexOfFirstUser, indexOfLastUser);
  const totalPages = Math.ceil(allFilteredUsers.length / usersPerPage);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const bulkApprove = async (action: 'approve' | 'reject') => {
    if (selectedIds.length === 0) return;
    await adminApi.bulkApproveUsers(selectedIds, action);
    setSelectedIds([]);
  };

  const loadGroups = async () => {
    try {
      const data = await adminApi.listGroups();
      if (Array.isArray(data)) setAllGroups(data.map((g: any) => ({ _id: g._id, name: g.name })));
    } catch {}
  };

  useEffect(() => {
    if (isUserDialogOpen) loadGroups();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isUserDialogOpen]);

  // Load groups once for table badges
  useEffect(() => {
    (async () => {
      try {
        const data = await adminApi.listGroups();
        if (Array.isArray(data)) {
          setGroupMap(
            data.reduce((acc: Record<string, string>, g: any) => {
              const id = (g?._id?.toString?.() ?? g?._id) as string;
              if (id) acc[id] = g.name;
              return acc;
            }, {}),
          );
        }
      } catch {}
    })();
  }, []);

  const toggleUserGroup = (groupId: string) => {
    setUserGroups((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId],
    );
  };

  const saveUserGroups = async () => {
    if (!selectedUser) return;
    const current = (selectedUser?.groups || []).map(toId).filter(Boolean);
    const toAdd = userGroups.filter((g) => !current.includes(g));
    const toRemove = current.filter((g) => !userGroups.includes(g));

    for (const g of toAdd) {
      await adminApi.updateGroupMembership(g, { add: [selectedUser.id] });
    }
    for (const g of toRemove) {
      await adminApi.updateGroupMembership(g, { remove: [selectedUser.id] });
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">User Management</h1>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Users className="h-5 w-5" />
            Users
          </h3>
          <div className="flex items-center gap-2 mt-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-10 w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              />
            </div>
            {selectedIds.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => bulkApprove('approve')}
                  className="px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  <Check className="inline h-4 w-4 mr-1" /> Approve
                </button>
                <button
                  onClick={() => bulkApprove('reject')}
                  className="px-3 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                >
                  <X className="inline h-4 w-4 mr-1" /> Reject
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="p-4">
          {isLoading ? (
            <div className="text-center py-8">Loading users...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="p-3"><input type="checkbox" aria-label="select-all"
                      onChange={(e) => setSelectedIds(e.target.checked ? filteredUsers.map((u: any) => u.id) : [])}
                      checked={selectedIds.length > 0 && selectedIds.length === filteredUsers.length && filteredUsers.length > 0}
                    /></th>
                    <th className="text-left p-3">Email</th>
                    <th className="text-left p-3">Role</th>
                    <th className="text-left p-3">Groups</th>
                    <th className="text-left p-3">Email Verified</th>
                    <th className="text-left p-3">Approval</th>
                    <th className="text-left p-3">Created</th>
                    <th className="text-left p-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user: any) => (
                    <tr key={user.id} className="border-b hover:bg-gray-50 dark:hover:bg-gray-800">
                      <td className="p-3"><input type="checkbox" checked={selectedIds.includes(user.id)} onChange={() => toggleSelect(user.id)} /></td>
                      <td className="p-3">
                        <div>
                          <div className="font-medium">{user.email}</div>
                          {user.username && (
                            <div className="text-sm text-gray-500">@{user.username}</div>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          user.role === 'ADMIN' 
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' 
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {Array.isArray(user.groups) && user.groups.length > 0 ? (
                            user.groups.map((g: any) => {
                              const id = (typeof g === 'string' ? g : g?._id?.toString?.() ?? g?.toString?.() ?? '') as string;
                              const label = groupMap[id] || (id ? `${id.slice(0, 6)}…` : '-');
                              return (
                                <span
                                  key={id || Math.random().toString(36)}
                                  className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-800 dark:bg-gray-800 dark:text-gray-200"
                                >
                                  {label}
                                </span>
                              );
                            })
                          ) : (
                            <span className="text-sm text-gray-500">-</span>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          user.emailVerified 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
                            : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                        }`}>
                          {user.emailVerified ? 'Verified' : 'Unverified'}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          user.approvalStatus === 'approved'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            : user.approvalStatus === 'pending'
                            ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                            : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                        }`}>
                          {user.approvalStatus || 'approved'}
                        </span>
                      </td>
                      <td className="p-3">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleUserSelect(user)}
                            className="p-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded"
                          >
                            <Settings className="h-4 w-4" />
                          </button>
                          <button className="p-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded">
                            <DollarSign className="h-4 w-4" />
                          </button>
                          <button className="p-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded">
                            <Ban className="h-4 w-4" />
                          </button>
                          <button className="p-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {allFilteredUsers.length > 0 && (
                <div className="flex items-center justify-between p-4 border-t">
                  <div className="text-sm text-gray-500">
                    Showing {Math.min(indexOfFirstUser + 1, allFilteredUsers.length)}-{Math.min(indexOfLastUser, allFilteredUsers.length)} of {allFilteredUsers.length} users
                  </div>
                  <div className="flex items-center gap-2">
                    <select 
                      value={usersPerPage}
                      onChange={(e) => {
                        setUsersPerPage(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                    >
                      <option value="10">10 per page</option>
                      <option value="25">25 per page</option>
                      <option value="50">50 per page</option>
                      <option value="100">100 per page</option>
                      <option value="500">500 per page</option>
                      <option value="9999">All</option>
                    </select>
                    {totalPages > 1 && (
                      <>
                        <button 
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          disabled={currentPage === 1}
                          className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded disabled:opacity-50 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700"
                        >
                          Previous
                        </button>
                        <span className="px-3 text-gray-900 dark:text-gray-100">
                          Page {currentPage} of {totalPages}
                        </span>
                        <button 
                          onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                          disabled={currentPage === totalPages}
                          className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded disabled:opacity-50 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700"
                        >
                          Next
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {isUserDialogOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">User Settings: {selectedUser?.email}</h3>
            <div className="space-y-4">
              <div>
                <div className="mb-2 text-sm font-medium">Groups</div>
                <div className="max-h-40 overflow-auto space-y-1 border rounded-md p-2">
                  {allGroups.length === 0 ? (
                    <div className="text-sm text-gray-500">No groups</div>
                  ) : (
                    allGroups.map((g) => (
                      <label key={g._id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={userGroups.includes(g._id)}
                          onChange={() => toggleUserGroup(g._id)}
                        />
                        <span>{g.name}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Max Agents</label>
                <input
                  type="number"
                  value={userOverrides.agentMaxCreate}
                  onChange={(e) => setUserOverrides(prev => ({ ...prev, agentMaxCreate: e.target.value }))}
                  placeholder="Leave empty for role default"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Monthly Token Cap</label>
                <input
                  type="number"
                  value={userOverrides.monthlyTokenCap}
                  onChange={(e) => setUserOverrides(prev => ({ ...prev, monthlyTokenCap: e.target.value }))}
                  placeholder="Leave empty for role default"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setIsUserDialogOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => { await saveUserGroups(); handleSaveUserOverrides(); }}
                  disabled={updateUserPolicyMutation.isLoading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {updateUserPolicyMutation.isLoading ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
