import { useState } from 'react';
import { SystemRoles } from 'librechat-data-provider';
import { useLocalize, useAuthContext } from '~/hooks';
import { Button, Input, Switch, Textarea } from '@librechat/client';
import { useGetStartupConfig } from '~/data-provider/Endpoints/queries';
import { adminApi } from '~/data-provider/Admin/api';

export default function MemorySettingsPage() {
  const localize = useLocalize();
  const { user } = useAuthContext();
  const { data: startupConfig } = useGetStartupConfig();
  const isAdmin = user?.role === SystemRoles.ADMIN;
  const [loading, setLoading] = useState(false);

  const initial = startupConfig?.memory || {};
  const [disabled, setDisabled] = useState<boolean>(!!initial.disabled);
  const [validKeys, setValidKeys] = useState<string>((initial.validKeys || []).join(','));
  const [tokenLimit, setTokenLimit] = useState<number | undefined>(initial.tokenLimit);
  const [charLimit, setCharLimit] = useState<number>(initial.charLimit ?? 10000);
  const [personalize, setPersonalize] = useState<boolean>(initial.personalize !== false);
  const [messageWindowSize, setMessageWindowSize] = useState<number>(
    initial.messageWindowSize ?? 5,
  );

  if (!isAdmin) return null;

  const handleSave = async () => {
    setLoading(true);
    try {
      const memory: any = {
        disabled,
        personalize,
        charLimit: Number(charLimit),
        messageWindowSize: Number(messageWindowSize),
      };
      if (tokenLimit != null) memory.tokenLimit = Number(tokenLimit);
      const keys = validKeys
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      if (keys.length > 0) memory.validKeys = keys;
      await adminApi.updateMemory({ memory });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4">
      <h3 className="mb-4 text-lg font-semibold">Memory Settings</h3>
      <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex items-center justify-between">
            <span>Disabled</span>
            <Switch checked={disabled} onCheckedChange={setDisabled} />
          </div>
          <div className="flex items-center justify-between">
            <span>Personalize</span>
            <Switch checked={personalize} onCheckedChange={setPersonalize} />
          </div>
          <div>
            <label className="mb-1 block text-sm">Valid Keys (comma separated)</label>
            <Textarea value={validKeys} onChange={(e: any) => setValidKeys(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-sm">Token Limit</label>
            <Input
              type="number"
              value={tokenLimit ?? ''}
              onChange={(e: any) => setTokenLimit(e.target.value ? Number(e.target.value) : undefined)}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm">Char Limit</label>
            <Input type="number" value={charLimit} onChange={(e: any) => setCharLimit(Number(e.target.value))} />
          </div>
          <div>
            <label className="mb-1 block text-sm">Message Window Size</label>
            <Input
              type="number"
              value={messageWindowSize}
              onChange={(e: any) => setMessageWindowSize(Number(e.target.value))}
            />
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <Button size="sm" variant="submit" disabled={loading} onClick={handleSave}>
            {localize('com_ui_save')}
          </Button>
        </div>
      </div>
    </div>
  );
}


