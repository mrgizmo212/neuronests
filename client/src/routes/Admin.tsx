import { Routes, Route, Navigate } from 'react-router-dom';
import { SystemRoles } from 'librechat-data-provider';
import { useAuthContext } from '~/hooks';
import {
  OverviewPage,
  EndpointsModelsPage,
  AgentsPage,
  LimitsPage,
  MCPPage,
  ReportsPage,
  UsersPage,
} from '~/components/Admin';
import EndpointsConfigPage from '~/components/Admin/EndpointsConfigPage';
import MemorySettingsPage from '~/components/Admin/MemorySettingsPage';
import LegalSettingsPage from '~/components/Admin/LegalSettingsPage';
import GroupsPage from '~/components/Admin/GroupsPage';
import AdminShell from '~/components/Admin/AdminShell';

const AdminDashboard = () => {
  const { user } = useAuthContext();

  if (user?.role !== SystemRoles.ADMIN) {
    return <Navigate to="/" replace />;
  }

  return (
    <AdminShell>
      <Routes>
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<OverviewPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="endpoints" element={<EndpointsModelsPage />} />
        <Route path="endpoints-config" element={<EndpointsConfigPage />} />
        <Route path="agents" element={<AgentsPage />} />
        <Route path="limits" element={<LimitsPage />} />
        <Route path="mcp" element={<MCPPage />} />
        <Route path="groups" element={<GroupsPage />} />
        <Route path="memory" element={<MemorySettingsPage />} />
        <Route path="legal" element={<LegalSettingsPage />} />
        <Route path="reports" element={<ReportsPage />} />
      </Routes>
    </AdminShell>
  );
};

export default AdminDashboard;
