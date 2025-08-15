import { useState } from 'react';
import { SystemRoles } from 'librechat-data-provider';
import { useLocalize, useAuthContext } from '~/hooks';
import { Button, Input, Switch, Textarea } from '@librechat/client';
import { useGetStartupConfig } from '~/data-provider/Endpoints/queries';
import { adminApi } from '~/data-provider/Admin/api';

export default function LegalSettingsPage() {
  const localize = useLocalize();
  const { user } = useAuthContext();
  const { data: startupConfig } = useGetStartupConfig();
  const isAdmin = user?.role === SystemRoles.ADMIN;

  const initialPP = startupConfig?.interface?.privacyPolicy || {};
  const initialTOS = startupConfig?.interface?.termsOfService || {};

  const [ppUrl, setPpUrl] = useState<string>(initialPP.externalUrl || '');
  const [ppNewTab, setPpNewTab] = useState<boolean>(!!initialPP.openNewTab);
  const [tosUrl, setTosUrl] = useState<string>(initialTOS.externalUrl || '');
  const [tosNewTab, setTosNewTab] = useState<boolean>(!!initialTOS.openNewTab);
  const [tosModalAcceptance, setTosModalAcceptance] = useState<boolean>(!!initialTOS.modalAcceptance);
  const [tosTitle, setTosTitle] = useState<string>(initialTOS.modalTitle || '');
  const [tosContent, setTosContent] = useState<string>(
    Array.isArray(initialTOS.modalContent) ? initialTOS.modalContent.join('\n') : initialTOS.modalContent || '',
  );

  if (!isAdmin) return null;

  const handleSave = async () => {
    const patch: any = {
      privacyPolicy: { externalUrl: ppUrl || undefined, openNewTab: ppNewTab },
      termsOfService: {
        externalUrl: tosUrl || undefined,
        openNewTab: tosNewTab,
        modalAcceptance: tosModalAcceptance,
        modalTitle: tosTitle || undefined,
        modalContent: tosContent ? tosContent.split('\n') : undefined,
      },
    };
    await adminApi.updateInterface(patch);
  };

  return (
    <div className="p-4">
      <h3 className="mb-4 text-lg font-semibold">Legal Settings</h3>
      <div className="rounded-lg border border-border-light bg-surface-secondary p-4">
        <h4 className="mb-2 font-medium">Privacy Policy</h4>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Input placeholder="External URL" value={ppUrl} onChange={(e: any) => setPpUrl(e.target.value)} />
          <div className="flex items-center justify-between">
            <span>Open in new tab</span>
            <Switch checked={ppNewTab} onCheckedChange={setPpNewTab} />
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-border-light bg-surface-secondary p-4">
        <h4 className="mb-2 font-medium">Terms of Service</h4>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Input placeholder="External URL" value={tosUrl} onChange={(e: any) => setTosUrl(e.target.value)} />
          <div className="flex items-center justify-between">
            <span>Open in new tab</span>
            <Switch checked={tosNewTab} onCheckedChange={setTosNewTab} />
          </div>
          <div className="flex items-center justify-between">
            <span>Require Modal Acceptance</span>
            <Switch checked={tosModalAcceptance} onCheckedChange={setTosModalAcceptance} />
          </div>
          <Input placeholder="Modal Title" value={tosTitle} onChange={(e: any) => setTosTitle(e.target.value)} />
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm">Modal Content (one line per paragraph)</label>
            <Textarea value={tosContent} onChange={(e: any) => setTosContent(e.target.value)} className="h-40" />
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <Button size="sm" variant="submit" onClick={handleSave}>
            {localize('com_ui_save')}
          </Button>
        </div>
      </div>
    </div>
  );
}


