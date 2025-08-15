import { NavLink } from 'react-router-dom';
import { Users, Bot, BarChart3, Sliders, Settings, ArrowLeft } from 'lucide-react';
import { useLocalize } from '~/hooks';

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const localize = useLocalize();
  return (
    <div className="flex h-full">
      <div className="w-64 border-r border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
        <div className="p-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {localize('com_ui_admin')}
          </h2>
        </div>
        <nav className="space-y-1 px-2">
          <NavLink
            to="/d/prompts"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-gray-800 transition-colors hover:text-gray-900 dark:text-gray-200 dark:hover:text-gray-100"
          >
            <ArrowLeft className="h-4 w-4" />
            {localize('com_ui_go_back')}
          </NavLink>
          <NavLink
            to="/d/admin/overview"
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                  : 'text-gray-800 hover:text-gray-900 dark:text-gray-200 dark:hover:text-gray-100'
              }`
            }
          >
            <BarChart3 className="h-4 w-4" />
            {localize('com_ui_overview')}
          </NavLink>
          <NavLink
            to="/d/admin/users"
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                  : 'text-gray-800 hover:text-gray-900 dark:text-gray-200 dark:hover:text-gray-100'
              }`
            }
          >
            <Users className="h-4 w-4" />
            {localize('com_ui_users')}
          </NavLink>
          <NavLink
            to="/d/admin/endpoints"
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                  : 'text-gray-800 hover:text-gray-900 dark:text-gray-200 dark:hover:text-gray-100'
              }`
            }
          >
            <Settings className="h-4 w-4" />
            {localize('com_ui_endpoints_and_models')}
          </NavLink>
          <NavLink
            to="/d/admin/endpoints-config"
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                  : 'text-gray-800 hover:text-gray-900 dark:text-gray-200 dark:hover:text-gray-100'
              }`
            }
          >
            <Settings className="h-4 w-4" />
            {'Endpoints Config'}
          </NavLink>
          <NavLink
            to="/d/admin/memory"
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                  : 'text-gray-800 hover:text-gray-900 dark:text-gray-200 dark:hover:text-gray-100'
              }`
            }
          >
            <Settings className="h-4 w-4" />
            {localize('com_ui_memory')}
          </NavLink>
          <NavLink
            to="/d/admin/legal"
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                  : 'text-gray-800 hover:text-gray-900 dark:text-gray-200 dark:hover:text-gray-100'
              }`
            }
          >
            <Settings className="h-4 w-4" />
            {'Legal'}
          </NavLink>
          <NavLink
            to="/d/admin/groups"
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                  : 'text-gray-800 hover:text-gray-900 dark:text-gray-200 dark:hover:text-gray-100'
              }`
            }
          >
            <Settings className="h-4 w-4" />
            {'Groups'}
          </NavLink>
          <NavLink
            to="/d/admin/agents"
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                  : 'text-gray-800 hover:text-gray-900 dark:text-gray-200 dark:hover:text-gray-100'
              }`
            }
          >
            <Bot className="h-4 w-4" />
            {localize('com_ui_agents')}
          </NavLink>
          <NavLink
            to="/d/admin/limits"
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                  : 'text-gray-800 hover:text-gray-900 dark:text-gray-200 dark:hover:text-gray-100'
              }`
            }
          >
            <Sliders className="h-4 w-4" />
            {localize('com_ui_limits')}
          </NavLink>
          <NavLink
            to="/d/admin/mcp"
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                  : 'text-gray-800 hover:text-gray-900 dark:text-gray-200 dark:hover:text-gray-100'
              }`
            }
          >
            <Settings className="h-4 w-4" />
            {'MCP'}
          </NavLink>
          <NavLink
            to="/d/admin/reports"
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                  : 'text-gray-800 hover:text-gray-900 dark:text-gray-200 dark:hover:text-gray-100'
              }`
            }
          >
            <BarChart3 className="h-4 w-4" />
            {'Reports'}
          </NavLink>
        </nav>
      </div>
      <div className="flex-1 overflow-auto text-gray-900 dark:text-gray-100">{children}</div>
    </div>
  );
}
