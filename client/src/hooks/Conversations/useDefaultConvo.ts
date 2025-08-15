import { excludedKeys } from 'librechat-data-provider';
import { useGetModelsQuery } from 'librechat-data-provider/react-query';
import { EModelEndpoint } from 'librechat-data-provider';
import type {
  TEndpointsConfig,
  TModelsConfig,
  TConversation,
  TPreset,
} from 'librechat-data-provider';
import { getDefaultEndpoint, buildDefaultConvo } from '~/utils';
import { useGetEndpointsQuery } from '~/data-provider';
import { useListAgentsQuery } from '~/data-provider/Agents/queries';

type TDefaultConvo = {
  conversation: Partial<TConversation>;
  preset?: Partial<TPreset> | null;
  cleanInput?: boolean;
  cleanOutput?: boolean;
};

const exceptions = new Set(['spec', 'iconURL']);

const useDefaultConvo = () => {
  const { data: endpointsConfig = {} as TEndpointsConfig } = useGetEndpointsQuery();
  const { data: modelsConfig = {} as TModelsConfig } = useGetModelsQuery();
  const agentsQuery = useListAgentsQuery(undefined, { enabled: true });

  const getDefaultConversation = ({
    conversation: _convo,
    preset,
    cleanInput,
    cleanOutput,
  }: TDefaultConvo) => {
    let endpoint = getDefaultEndpoint({
      convoSetup: preset as TPreset,
      endpointsConfig,
    });

    const availableAgents = (agentsQuery.data as any)?.data ?? [];
    const userFromCache: any = (window as any)?.queryClient?.getQueryData?.(['user']);
    const userGroups: string[] = (userFromCache?.groups ?? []).map((g: any) =>
      typeof g === 'string' ? g : (g?._id?.toString?.() ?? ''),
    );
    const preferred = availableAgents.find((a: any) =>
      Array.isArray(a?.access?.allowedGroups) &&
      a.access.allowedGroups.some((g: any) => userGroups.includes((g?._id ?? g).toString())),
    );
    const firstAgentId = (preferred?.id ?? availableAgents?.[0]?.id) as string | undefined;

    // Prefer Agents by default when user has accessible agents and no explicit endpoint chosen
    if ((endpoint == null || endpoint === EModelEndpoint.openAI) && firstAgentId) {
      endpoint = EModelEndpoint.agents as any;
      // Ensure agent id is preselected
      if (preset) {
        (preset as any).agent_id = (preset as any)?.agent_id ?? firstAgentId;
      }
    }

    const models = modelsConfig[endpoint ?? ''] || [];
    const conversation = { ..._convo };
    if (cleanInput === true) {
      for (const key in conversation) {
        if (excludedKeys.has(key) && !exceptions.has(key)) {
          continue;
        }
        if (conversation[key] == null) {
          continue;
        }
        conversation[key] = undefined;
      }
    }

    const defaultConvo = buildDefaultConvo({
      conversation: conversation as TConversation,
      endpoint,
      lastConversationSetup: preset as TConversation,
      models,
    });

    if (!cleanOutput) {
      return defaultConvo;
    }

    for (const key in defaultConvo) {
      if (excludedKeys.has(key) && !exceptions.has(key)) {
        continue;
      }
      if (defaultConvo[key] == null) {
        continue;
      }
      defaultConvo[key] = undefined;
    }

    return defaultConvo;
  };

  return getDefaultConversation;
};

export default useDefaultConvo;
