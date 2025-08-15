import React, { useState } from 'react';
import { Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@librechat/client';
import { useGetUsageStats, useGetAuditStats, useGetUsageData, useGetAuditData } from '~/data-provider/Admin';


export default function ReportsPage() {
  const [usageFilters, setUsageFilters] = useState({
    from: '',
    to: '',
    groupBy: '',
    userId: '',
    role: '',
    endpoint: '',
    model: '',
  });

  const [auditFilters, setAuditFilters] = useState({
    from: '',
    to: '',
    type: '',
    userId: '',
    action: '',
  });

  const { data: usageStats, isLoading: usageStatsLoading } = useGetUsageStats(usageFilters);
  const { data: auditStats, isLoading: auditStatsLoading } = useGetAuditStats(auditFilters);
  const { data: usageData, isLoading: usageDataLoading } = useGetUsageData(usageFilters);
  const { data: auditData, isLoading: auditDataLoading } = useGetAuditData(auditFilters);

  const handleUsageFilterChange = (key: string, value: string) => {
    setUsageFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleAuditFilterChange = (key: string, value: string) => {
    setAuditFilters(prev => ({ ...prev, [key]: value }));
  };

  const exportUsageData = () => {
    if (!usageData) return;
    const csv = [
      ['Date', 'User', 'Role', 'Endpoint', 'Model', 'Tokens In', 'Tokens Out'].join(','),
      ...usageData.map(row => [
        new Date(row.timestamp).toISOString(),
        row.userId?.email || row.userId,
        row.role,
        row.endpoint,
        row.model,
        row.tokensIn,
        row.tokensOut,
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `usage-data-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const exportAuditData = () => {
    if (!auditData) return;
    const csv = [
      ['Date', 'Actor', 'User', 'Action', 'Resource', 'Reason', 'Details'].join(','),
      ...auditData.map(row => [
        new Date(row.timestamp).toISOString(),
        row.actorId?.email || row.actorId,
        row.userId?.email || row.userId,
        row.action,
        row.resource,
        row.reason || '',
        JSON.stringify(row.details || {}),
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-data-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Reports & Analytics</h1>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
          <div className="flex flex-row items-center justify-between pb-2">
            <h4 className="text-sm font-medium">Total Tokens</h4>
          </div>
          <div className="text-2xl font-bold">
            {usageStatsLoading ? '...' : (usageStats?.totalTokens || 0).toLocaleString()}
          </div>
        </div>

        <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
          <div className="flex flex-row items-center justify-between pb-2">
            <h4 className="text-sm font-medium">Total Requests</h4>
          </div>
          <div className="text-2xl font-bold">
            {usageStatsLoading ? '...' : (usageStats?.totalRequests || 0).toLocaleString()}
          </div>
        </div>

        <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
          <div className="flex flex-row items-center justify-between pb-2">
            <h4 className="text-sm font-medium">Audit Events</h4>
          </div>
          <div className="text-2xl font-bold">
            {auditStatsLoading ? '...' : (auditStats?.totalEvents || 0).toLocaleString()}
          </div>
        </div>

        <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
          <div className="flex flex-row items-center justify-between pb-2">
            <h4 className="text-sm font-medium">User Bans</h4>
          </div>
          <div className="text-2xl font-bold">
            {auditStatsLoading ? '...' : (auditStats?.banCount || 0).toLocaleString()}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
          <h4 className="mb-2 font-medium">Usage by Period</h4>
          <div className="flex h-64 items-center justify-center text-gray-500">
            Chart visualization would go here
          </div>
        </div>

        <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
          <h4 className="mb-2 font-medium">Top Endpoints</h4>
          <div className="space-y-2">
            {(usageStats?.topEndpoints || []).slice(0, 5).map((endpoint, index) => (
              <div key={index} className="flex items-center justify-between">
                <span className="text-sm">{endpoint.endpoint}</span>
                <span className="text-sm font-medium">{endpoint.tokens.toLocaleString()} tokens</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h4 className="mr-auto font-medium">Usage Analytics</h4>
          <Input
            placeholder="From date"
            type="date"
            value={usageFilters.from}
            onChange={(e) => handleUsageFilterChange('from', e.target.value)}
            className="w-40"
          />
          <Input
            placeholder="To date"
            type="date"
            value={usageFilters.to}
            onChange={(e) => handleUsageFilterChange('to', e.target.value)}
            className="w-40"
          />
          <Select value={usageFilters.role} onValueChange={(value) => handleUsageFilterChange('role', value)}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="USER">User</SelectItem>
              <SelectItem value="ADMIN">Admin</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={exportUsageData} disabled={!usageData}>
            Export CSV
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="p-2 text-left">Date</th>
                <th className="p-2 text-left">User</th>
                <th className="p-2 text-left">Role</th>
                <th className="p-2 text-left">Endpoint</th>
                <th className="p-2 text-left">Model</th>
                <th className="p-2 text-left">Tokens</th>
              </tr>
            </thead>
            <tbody>
              {usageDataLoading ? (
                <tr><td colSpan={6} className="p-4 text-center">Loading...</td></tr>
              ) : (
                (usageData || []).slice(0, 50).map((row, index) => (
                  <tr key={index} className="border-b">
                    <td className="p-2">{new Date(row.timestamp).toLocaleDateString()}</td>
                    <td className="p-2">{row.userId?.email || row.userId}</td>
                    <td className="p-2">{row.role}</td>
                    <td className="p-2">{row.endpoint}</td>
                    <td className="p-2">{row.model}</td>
                    <td className="p-2">{(row.tokensIn + row.tokensOut).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h4 className="mr-auto font-medium">Audit Log</h4>
          <Input
            placeholder="From date"
            type="date"
            value={auditFilters.from}
            onChange={(e) => handleAuditFilterChange('from', e.target.value)}
            className="w-40"
          />
          <Input
            placeholder="To date"
            type="date"
            value={auditFilters.to}
            onChange={(e) => handleAuditFilterChange('to', e.target.value)}
            className="w-40"
          />
          <Select value={auditFilters.type} onValueChange={(value) => handleAuditFilterChange('type', value)}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="ban">Bans</SelectItem>
              <SelectItem value="user">Users</SelectItem>
              <SelectItem value="agent">Agents</SelectItem>
              <SelectItem value="config">Config</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={exportAuditData} disabled={!auditData}>
            Export CSV
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="p-2 text-left">Date</th>
                <th className="p-2 text-left">Actor</th>
                <th className="p-2 text-left">Action</th>
                <th className="p-2 text-left">Resource</th>
                <th className="p-2 text-left">Target</th>
                <th className="p-2 text-left">Reason</th>
              </tr>
            </thead>
            <tbody>
              {auditDataLoading ? (
                <tr><td colSpan={6} className="p-4 text-center">Loading...</td></tr>
              ) : (
                (auditData || []).slice(0, 50).map((row, index) => (
                  <tr key={index} className="border-b">
                    <td className="p-2">{new Date(row.timestamp).toLocaleDateString()}</td>
                    <td className="p-2">{row.actorId?.email || row.actorId}</td>
                    <td className="p-2">{row.action}</td>
                    <td className="p-2">{row.resource}</td>
                    <td className="p-2">{row.userId?.email || row.userId}</td>
                    <td className="p-2">{row.reason || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
