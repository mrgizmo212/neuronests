import { useMemo, useState } from 'react';
import { SystemRoles } from 'librechat-data-provider';
import { useLocalize, useAuthContext } from '~/hooks';
import { Button, Input, Textarea, Switch } from '@librechat/client';
import { useGetStartupConfig } from '~/data-provider/Endpoints/queries';
import { adminApi } from '~/data-provider/Admin/api';

export default function EndpointsConfigPage() {
  const localize = useLocalize();
  const { user } = useAuthContext();
  const { data: startupConfig } = useGetStartupConfig();
  const isAdmin = user?.role === SystemRoles.ADMIN;
  const [loading, setLoading] = useState(false);

  // Known Endpoints quick patch form (raw JSON)
  const [endpointsJson, setEndpointsJson] = useState<string>('');

  // Custom endpoint simple form
  const [customName, setCustomName] = useState('');
  const [customBaseURL, setCustomBaseURL] = useState('');
  const [customApiKey, setCustomApiKey] = useState('');
  const [customModels, setCustomModels] = useState(''); // comma-separated

  // Known Endpoints simple, safe fields per provider
  const [openAIBaseURL, setOpenAIBaseURL] = useState('');
  const [googleBaseURL, setGoogleBaseURL] = useState('');
  const [anthropicBaseURL, setAnthropicBaseURL] = useState('');
  const [bedrockBaseURL, setBedrockBaseURL] = useState('');
  const [allBaseURL, setAllBaseURL] = useState('');

  const [assistantsDisableBuilder, setAssistantsDisableBuilder] = useState(false);
  const [azureAssistantsDisableBuilder, setAzureAssistantsDisableBuilder] = useState(false);
  const [agentsDisableBuilder, setAgentsDisableBuilder] = useState(false);

  const [azureOpenAIBaseURL, setAzureOpenAIBaseURL] = useState('');
  const [azureOpenAIApiKey, setAzureOpenAIApiKey] = useState('');
  const [assistantsApiKey, setAssistantsApiKey] = useState('');
  const [azureAssistantsApiKey, setAzureAssistantsApiKey] = useState('');

  const currentCustom = useMemo(() => {
    return startupConfig?.endpoints?.custom ?? [];
  }, [startupConfig]);

  if (!isAdmin) return null;

  const handlePatchEndpoints = async () => {
    setLoading(true);
    try {
      const parsed = JSON.parse(endpointsJson || '{}');
      await adminApi.updateEndpoints({ endpoints: parsed });
      setEndpointsJson('');
    } catch (e) {
      console.error('Invalid endpoints JSON', e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustom = async () => {
    setLoading(true);
    try {
      const models = customModels
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      const endpoint = {
        name: customName,
        apiKey: customApiKey,
        baseURL: customBaseURL,
        models: { default: models, fetch: false },
      } as Record<string, any>;
      await adminApi.createCustomEndpoint(endpoint);
      setCustomName('');
      setCustomBaseURL('');
      setCustomApiKey('');
      setCustomModels('');
    } catch (e) {
      console.error('Failed to add custom endpoint', e);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCustom = async (name: string) => {
    setLoading(true);
    try {
      await adminApi.deleteCustomEndpoint(name);
    } catch (e) {
      console.error('Failed to delete custom endpoint', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4">
      <h3 className="mb-4 text-lg font-semibold">{localize('com_ui_endpoints_and_models')}</h3>

      {/* Known Endpoints */}
      <div className="mb-6 rounded-lg border border-border-light bg-surface-secondary p-4">
        <h4 className="mb-2 font-medium">Known Endpoints</h4>
        <div className="space-y-4">
          {/* OpenAI */}
          <div className="rounded-md border border-border-light p-3">
            <div className="mb-2 font-medium">OpenAI</div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Input
                placeholder="Base URL"
                value={openAIBaseURL}
                onChange={(e: any) => setOpenAIBaseURL(e.target.value)}
              />
            </div>
            <div className="mt-3 flex justify-end">
              <Button
                size="sm"
                variant="submit"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  try {
                    await adminApi.updateEndpoints({ endpoints: { openAI: { baseURL: openAIBaseURL || undefined } } });
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                {localize('com_ui_save')}
              </Button>
            </div>
          </div>

          {/* Google */}
          <div className="rounded-md border border-border-light p-3">
            <div className="mb-2 font-medium">Google</div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Input
                placeholder="Base URL"
                value={googleBaseURL}
                onChange={(e: any) => setGoogleBaseURL(e.target.value)}
              />
            </div>
            <div className="mt-3 flex justify-end">
              <Button
                size="sm"
                variant="submit"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  try {
                    await adminApi.updateEndpoints({ endpoints: { google: { baseURL: googleBaseURL || undefined } } });
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                {localize('com_ui_save')}
              </Button>
            </div>
          </div>

          {/* Anthropic */}
          <div className="rounded-md border border-border-light p-3">
            <div className="mb-2 font-medium">Anthropic</div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Input
                placeholder="Base URL"
                value={anthropicBaseURL}
                onChange={(e: any) => setAnthropicBaseURL(e.target.value)}
              />
            </div>
            <div className="mt-3 flex justify-end">
              <Button
                size="sm"
                variant="submit"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  try {
                    await adminApi.updateEndpoints({ endpoints: { anthropic: { baseURL: anthropicBaseURL || undefined } } });
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                {localize('com_ui_save')}
              </Button>
            </div>
          </div>

          {/* Bedrock */}
          <div className="rounded-md border border-border-light p-3">
            <div className="mb-2 font-medium">AWS Bedrock</div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Input
                placeholder="Base URL"
                value={bedrockBaseURL}
                onChange={(e: any) => setBedrockBaseURL(e.target.value)}
              />
            </div>
            <div className="mt-3 flex justify-end">
              <Button
                size="sm"
                variant="submit"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  try {
                    await adminApi.updateEndpoints({ endpoints: { bedrock: { baseURL: bedrockBaseURL || undefined } } });
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                {localize('com_ui_save')}
              </Button>
            </div>
          </div>

          {/* All */}
          <div className="rounded-md border border-border-light p-3">
            <div className="mb-2 font-medium">All (defaults)</div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Input
                placeholder="Base URL"
                value={allBaseURL}
                onChange={(e: any) => setAllBaseURL(e.target.value)}
              />
            </div>
            <div className="mt-3 flex justify-end">
              <Button
                size="sm"
                variant="submit"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  try {
                    await adminApi.updateEndpoints({ endpoints: { all: { baseURL: allBaseURL || undefined } } });
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                {localize('com_ui_save')}
              </Button>
            </div>
          </div>

          {/* Assistants */}
          <div className="rounded-md border border-border-light p-3">
            <div className="mb-2 font-medium">Assistants</div>
            <div className="flex items-center justify-between">
              <span>Disable Builder</span>
              <Switch
                checked={assistantsDisableBuilder}
                onCheckedChange={setAssistantsDisableBuilder}
              />
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              <Input
                type="password"
                placeholder="API Key (write-only)"
                value={assistantsApiKey}
                onChange={(e: any) => setAssistantsApiKey(e.target.value)}
              />
            </div>
            <div className="mt-3 flex justify-end">
              <Button
                size="sm"
                variant="submit"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  try {
                    const payload: any = { disableBuilder: assistantsDisableBuilder };
                    if (assistantsApiKey) payload.apiKey = assistantsApiKey;
                    await adminApi.updateEndpoints({ endpoints: { assistants: payload } });
                    setAssistantsApiKey('');
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                {localize('com_ui_save')}
              </Button>
            </div>
          </div>

          {/* Azure Assistants */}
          <div className="rounded-md border border-border-light p-3">
            <div className="mb-2 font-medium">Azure Assistants</div>
            <div className="flex items-center justify-between">
              <span>Disable Builder</span>
              <Switch
                checked={azureAssistantsDisableBuilder}
                onCheckedChange={setAzureAssistantsDisableBuilder}
              />
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              <Input
                type="password"
                placeholder="API Key (write-only)"
                value={azureAssistantsApiKey}
                onChange={(e: any) => setAzureAssistantsApiKey(e.target.value)}
              />
            </div>
            <div className="mt-3 flex justify-end">
              <Button
                size="sm"
                variant="submit"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  try {
                    const payload: any = { disableBuilder: azureAssistantsDisableBuilder };
                    if (azureAssistantsApiKey) payload.apiKey = azureAssistantsApiKey;
                    await adminApi.updateEndpoints({ endpoints: { azureAssistants: payload } });
                    setAzureAssistantsApiKey('');
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                {localize('com_ui_save')}
              </Button>
            </div>
          </div>

          {/* Agents */}
          <div className="rounded-md border border-border-light p-3">
            <div className="mb-2 font-medium">Agents</div>
            <div className="flex items-center justify-between">
              <span>Disable Builder</span>
              <Switch checked={agentsDisableBuilder} onCheckedChange={setAgentsDisableBuilder} />
            </div>
            <div className="mt-3 flex justify-end">
              <Button
                size="sm"
                variant="submit"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  try {
                    await adminApi.updateEndpoints({ endpoints: { agents: { disableBuilder: agentsDisableBuilder } } });
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                {localize('com_ui_save')}
              </Button>
            </div>
          </div>

          {/* Azure OpenAI */}
          <div className="rounded-md border border-border-light p-3">
            <div className="mb-2 font-medium">Azure OpenAI</div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Input
                placeholder="Base URL"
                value={azureOpenAIBaseURL}
                onChange={(e: any) => setAzureOpenAIBaseURL(e.target.value)}
              />
              <Input
                type="password"
                placeholder="API Key (write-only)"
                value={azureOpenAIApiKey}
                onChange={(e: any) => setAzureOpenAIApiKey(e.target.value)}
              />
            </div>
            <div className="mt-3 flex justify-end">
              <Button
                size="sm"
                variant="submit"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  try {
                    const payload: any = {};
                    if (azureOpenAIBaseURL) payload.baseURL = azureOpenAIBaseURL;
                    if (azureOpenAIApiKey) payload.apiKey = azureOpenAIApiKey;
                    await adminApi.updateEndpoints({ endpoints: { azureOpenAI: payload } });
                    setAzureOpenAIApiKey('');
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                {localize('com_ui_save')}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-6 rounded-lg border border-border-light bg-surface-secondary p-4">
        <h4 className="mb-2 font-medium">Known Endpoints (raw JSON patch)</h4>
        <p className="mb-3 text-sm text-text-secondary">
          Provide a partial `endpoints` object. Example: {"{\\\"openAI\\\": {\\\"apiKey\\\": \\\"...\\\"}}"}
        </p>
        <Textarea
          value={endpointsJson}
          onChange={(e: any) => setEndpointsJson(e.target.value)}
          className="h-40 w-full"
          placeholder={'{\n  "openAI": { "apiKey": "..." }\n}'}
        />
        <div className="mt-3 flex justify-end">
          <Button size="sm" variant="submit" disabled={loading} onClick={handlePatchEndpoints}>
            {localize('com_ui_save')}
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
        <h4 className="mb-2 font-medium">Custom Endpoints</h4>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Input
            placeholder="Name (unique)"
            value={customName}
            onChange={(e: any) => setCustomName(e.target.value)}
          />
          <Input
            placeholder="Base URL"
            value={customBaseURL}
            onChange={(e: any) => setCustomBaseURL(e.target.value)}
          />
          <Input
            placeholder="API Key"
            value={customApiKey}
            onChange={(e: any) => setCustomApiKey(e.target.value)}
          />
          <Input
            placeholder="Models (comma-separated)"
            value={customModels}
            onChange={(e: any) => setCustomModels(e.target.value)}
          />
        </div>
        <div className="mt-3 flex justify-end">
          <Button size="sm" variant="submit" disabled={loading} onClick={handleAddCustom}>
            {localize('com_ui_add')}
          </Button>
        </div>

        <div className="mt-6 overflow-hidden rounded-lg border border-border-light">
          <table className="w-full">
            <thead className="bg-surface-tertiary">
              <tr>
                <th className="p-2 text-left">Name</th>
                <th className="p-2 text-left">Base URL</th>
                <th className="p-2 text-left">Models</th>
                <th className="p-2 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(currentCustom) && currentCustom.length > 0 ? (
                currentCustom.map((ep: any) => (
                  <tr key={ep?.name} className="border-t border-border-light">
                    <td className="p-2">{ep?.name}</td>
                    <td className="p-2">{ep?.baseURL || '-'}</td>
                    <td className="p-2">{ep?.models?.default?.join(', ') || '-'}</td>
                    <td className="p-2">
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={loading}
                        onClick={() => handleDeleteCustom(ep?.name)}
                      >
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="p-2" colSpan={4}>
                    None
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


