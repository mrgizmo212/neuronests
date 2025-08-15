import { useCallback, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useGetModelsQuery } from 'librechat-data-provider/react-query';
import {
  Constants,
  FileSources,
  EModelEndpoint,
  isParamEndpoint,
  LocalStorageKeys,
  isAssistantsEndpoint,
  SystemRoles,
} from 'librechat-data-provider';
import { useRecoilState, useRecoilValue, useSetRecoilState, useRecoilCallback } from 'recoil';
import type {
  TPreset,
  TSubmission,
  TModelsConfig,
  TConversation,
  TEndpointsConfig,
} from 'librechat-data-provider';
import type { AssistantListItem } from '~/common';
import {
  getEndpointField,
  buildDefaultConvo,
  getDefaultEndpoint,
  getModelSpecPreset,
  getDefaultModelSpec,
  updateLastSelectedModel,
} from '~/utils';
import { useDeleteFilesMutation, useGetEndpointsQuery, useGetStartupConfig } from '~/data-provider';
import { useChatContext } from '~/Providers';
import { useAuthContext } from '~/hooks';
import { useListAgentsQuery } from '~/data-provider/Agents/queries';
import useAssistantListMap from './Assistants/useAssistantListMap';
import { useResetChatBadges } from './useChatBadges';
import { usePauseGlobalAudio } from './Audio';
import { logger } from '~/utils';
import store from '~/store';

const useNewConvo = (index = 0) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { data: startupConfig } = useGetStartupConfig();
  const clearAllConversations = store.useClearConvoState();
  const defaultPreset = useRecoilValue(store.defaultPreset);
  const { setConversation } = store.useCreateConversationAtom(index);
  const [files, setFiles] = useRecoilState(store.filesByIndex(index));
  const saveBadgesState = useRecoilValue<boolean>(store.saveBadgesState);
  const clearAllLatestMessages = store.useClearLatestMessages(`useNewConvo ${index}`);
  const setSubmission = useSetRecoilState<TSubmission | null>(store.submissionByIndex(index));
  const { data: endpointsConfig = {} as TEndpointsConfig } = useGetEndpointsQuery();

  const modelsQuery = useGetModelsQuery();
  const assistantsListMap = useAssistantListMap();
  const { pauseGlobalAudio } = usePauseGlobalAudio(index);
  const agentsQuery = useListAgentsQuery(undefined, { enabled: true });
  const saveDrafts = useRecoilValue<boolean>(store.saveDrafts);
  const resetBadges = useResetChatBadges();
  const { conversation: activeConvo } = useChatContext();
  const { user } = useAuthContext();
  const didApplyAgentDefaultRef = useRef(false);
  const didNormalizeAgentRef = useRef(false);

  const { mutateAsync } = useDeleteFilesMutation({
    onSuccess: () => {
      console.log('Files deleted');
    },
    onError: (error) => {
      console.log('Error deleting files:', error);
    },
  });

  const switchToConversation = useRecoilCallback(
    () =>
      async (
        conversation: TConversation,
        preset: Partial<TPreset> | null = null,
        modelsData?: TModelsConfig,
        buildDefault?: boolean,
        keepLatestMessage?: boolean,
        keepAddedConvos?: boolean,
        disableFocus?: boolean,
        _disableParams?: boolean,
      ) => {
        const modelsConfig = modelsData ?? modelsQuery.data;
        const { endpoint = null } = conversation;
        const buildDefaultConversation = (endpoint === null || buildDefault) ?? false;
        const activePreset =
          // use default preset only when it's defined,
          // preset is not provided,
          // endpoint matches or is null (to allow endpoint change),
          // and buildDefaultConversation is true
          defaultPreset &&
          !preset &&
          (defaultPreset.endpoint === endpoint || !endpoint) &&
          buildDefaultConversation
            ? defaultPreset
            : preset;

        const disableParams =
          _disableParams ??
          (activePreset?.presetId != null &&
            activePreset.presetId &&
            activePreset.presetId === defaultPreset?.presetId);

        if (buildDefaultConversation) {
          let defaultEndpoint = getDefaultEndpoint({
            convoSetup: activePreset ?? conversation,
            endpointsConfig,
          });

          if (!defaultEndpoint) {
            defaultEndpoint = Object.keys(endpointsConfig ?? {})[0] as EModelEndpoint;
          }

          // Prefer Agents when user has accessible agents and no explicit target
          const availableAgents = ((agentsQuery.data as any)?.data ?? []) as Array<any>;
          // Prefer an agent whose allowedGroups intersects the user's groups (if known)
          const userFromCache: any = (window as any)?.queryClient?.getQueryData?.(['user']);
          const userGroups: string[] = (userFromCache?.groups ?? []).map((g: any) =>
            typeof g === 'string' ? g : (g?._id?.toString?.() ?? ''),
          );
          const preferred = availableAgents.find((a: any) => {
            const grps = a?.access?.allowedGroups;
            return (
              Array.isArray(grps) &&
              grps.some((g: any) => userGroups.includes((g?._id ?? g).toString()))
            );
          });
          if (
            (defaultEndpoint == null || defaultEndpoint === EModelEndpoint.openAI) &&
            availableAgents.length > 0
          ) {
            defaultEndpoint = EModelEndpoint.agents as EModelEndpoint;
            if (!conversation.agent_id) {
              conversation.agent_id = (preferred?.id ?? availableAgents[0]?.id) as string;
            }
          }

          const endpointType = getEndpointField(endpointsConfig, defaultEndpoint, 'type');
          if (!conversation.endpointType && endpointType) {
            conversation.endpointType = endpointType;
          } else if (conversation.endpointType && !endpointType) {
            conversation.endpointType = undefined;
          }

          const isAssistantEndpoint = isAssistantsEndpoint(defaultEndpoint);
          const assistants: AssistantListItem[] = assistantsListMap[defaultEndpoint] ?? [];
          const currentAssistantId = conversation.assistant_id ?? '';
          const currentAssistant = assistantsListMap[defaultEndpoint]?.[currentAssistantId] as
            | AssistantListItem
            | undefined;

          if (currentAssistantId && !currentAssistant) {
            conversation.assistant_id = undefined;
          }

          if (!currentAssistantId && isAssistantEndpoint) {
            conversation.assistant_id =
              localStorage.getItem(
                `${LocalStorageKeys.ASST_ID_PREFIX}${index}${defaultEndpoint}`,
              ) ?? assistants[0]?.id;
          }

          if (
            currentAssistantId &&
            isAssistantEndpoint &&
            conversation.conversationId === Constants.NEW_CONVO
          ) {
            const assistant = assistants.find((asst) => asst.id === currentAssistantId);
            conversation.model = assistant?.model;
            updateLastSelectedModel({
              endpoint: defaultEndpoint,
              model: conversation.model,
            });
          }

          if (currentAssistantId && !isAssistantEndpoint) {
            conversation.assistant_id = undefined;
          }

          const models = modelsConfig?.[defaultEndpoint] ?? [];
          conversation = buildDefaultConvo({
            conversation,
            lastConversationSetup: activePreset as TConversation,
            endpoint: defaultEndpoint,
            models,
          });
        }

        if (disableParams === true) {
          conversation.disableParams = true;
        }

        if (!(keepAddedConvos ?? false)) {
          clearAllConversations(true);
        }
        const isCancelled = conversation.conversationId?.startsWith('_');
        if (isCancelled) {
          logger.log(
            'conversation',
            'Cancelled conversation, setting to `new` in `useNewConvo`',
            conversation,
          );
          setConversation({
            ...conversation,
            conversationId: Constants.NEW_CONVO as string,
          });
        } else {
          logger.log('conversation', 'Setting conversation from `useNewConvo`', conversation);
          setConversation(conversation);
        }
        setSubmission({} as TSubmission);
        if (!(keepLatestMessage ?? false)) {
          clearAllLatestMessages();
        }
        if (isCancelled) {
          return;
        }

        const searchParamsString = searchParams?.toString();
        const getParams = () => (searchParamsString ? `?${searchParamsString}` : '');

        if (conversation.conversationId === Constants.NEW_CONVO && !modelsData) {
          const appTitle = localStorage.getItem(LocalStorageKeys.APP_TITLE) ?? '';
          if (appTitle) {
            document.title = appTitle;
          }
          const path = `/c/${Constants.NEW_CONVO}${getParams()}`;
          navigate(path, { state: { focusChat: true } });
          return;
        }

        const path = `/c/${conversation.conversationId}${getParams()}`;
        navigate(path, {
          replace: true,
          state: disableFocus ? {} : { focusChat: true },
        });
      },
    [endpointsConfig, defaultPreset, assistantsListMap, modelsQuery.data],
  );

  const newConversation = useCallback(
    function createNewConvo({
      template: _template = {},
      preset: _preset,
      modelsData,
      disableFocus,
      buildDefault = true,
      keepLatestMessage = false,
      keepAddedConvos = false,
      disableParams,
    }: {
      template?: Partial<TConversation>;
      preset?: Partial<TPreset>;
      modelsData?: TModelsConfig;
      buildDefault?: boolean;
      disableFocus?: boolean;
      keepLatestMessage?: boolean;
      keepAddedConvos?: boolean;
      disableParams?: boolean;
    } = {}) {
      pauseGlobalAudio();
      if (!saveBadgesState) {
        resetBadges();
      }

      const templateConvoId = _template.conversationId ?? '';
      const paramEndpoint =
        isParamEndpoint(_template.endpoint ?? '', _template.endpointType ?? '') === true ||
        isParamEndpoint(_preset?.endpoint ?? '', _preset?.endpointType ?? '');
      const template =
        paramEndpoint === true && templateConvoId && templateConvoId === Constants.NEW_CONVO
          ? { endpoint: _template.endpoint }
          : _template;

      const conversation = {
        conversationId: Constants.NEW_CONVO as string,
        title: 'New Chat',
        endpoint: null,
        ...template,
        createdAt: '',
        updatedAt: '',
      };

      let preset = _preset;
      const defaultModelSpec = getDefaultModelSpec(startupConfig);
      if (
        !preset &&
        startupConfig &&
        (startupConfig.modelSpecs?.prioritize === true ||
          (startupConfig.interface?.modelSelect ?? true) !== true) &&
        defaultModelSpec
      ) {
        preset = getModelSpecPreset(defaultModelSpec);
      }

      if (conversation.conversationId === 'new' && !modelsData) {
        const filesToDelete = Array.from(files.values())
          .filter(
            (file) =>
              file.filepath != null &&
              file.filepath !== '' &&
              file.source &&
              !(file.embedded ?? false) &&
              file.temp_file_id,
          )
          .map((file) => ({
            file_id: file.file_id,
            embedded: !!(file.embedded ?? false),
            filepath: file.filepath as string,
            source: file.source as FileSources, // Ensure that the source is of type FileSources
          }));

        setFiles(new Map());
        localStorage.setItem(LocalStorageKeys.FILES_TO_DELETE, JSON.stringify({}));

        if (!saveDrafts && filesToDelete.length > 0) {
          mutateAsync({ files: filesToDelete });
        }
      }

      switchToConversation(
        conversation,
        preset,
        modelsData,
        buildDefault,
        keepLatestMessage,
        keepAddedConvos,
        disableFocus,
        disableParams,
      );
    },
    [
      files,
      setFiles,
      saveDrafts,
      mutateAsync,
      resetBadges,
      startupConfig,
      saveBadgesState,
      pauseGlobalAudio,
      switchToConversation,
    ],
  );

  // Early deterministic defaulting before agents load, using interface hints
  useEffect(() => {
    if (didApplyAgentDefaultRef.current) {
      return;
    }
    const isNew = activeConvo?.conversationId === Constants.NEW_CONVO;
    if (!isNew) {
      return;
    }

    const isAdmin = user?.role === SystemRoles.ADMIN;
    const forceAgents = !isAdmin && startupConfig?.interface?.modelSelect === false;
    if (!forceAgents) {
      return;
    }

    // Respect URL agent_id if present
    const urlAgentId = searchParams.get('agent_id') || undefined;
    const interfaceHints = (startupConfig?.interface ?? {}) as {
      defaultAgentId?: string;
      defaultAgentByRole?: Record<string, string>;
    };
    const byRole = interfaceHints?.defaultAgentByRole;
    const role = user?.role ?? SystemRoles.USER;
    const hintByRole = byRole?.[role] || undefined;
    const hintGlobal = interfaceHints?.defaultAgentId || undefined;
    const candidateDefaultAgentId = urlAgentId || hintByRole || hintGlobal || undefined;

    // Set endpoint=agents and prefill agent_id (may be undefined); render immediately
    didApplyAgentDefaultRef.current = true;
    const templateConvo: TConversation = {
      ...(activeConvo as TConversation),
      endpoint: EModelEndpoint.agents,
      agent_id: candidateDefaultAgentId ?? (activeConvo as TConversation)?.agent_id,
    } as TConversation;
    switchToConversation(templateConvo, null, undefined, true, false, true, false);
  }, [activeConvo, startupConfig, user, searchParams, switchToConversation]);

  // Normalization after agents load: ensure valid agent_id for Agents endpoint
  useEffect(() => {
    if (!agentsQuery.isFetched || didNormalizeAgentRef.current) {
      return;
    }
    const availableAgents = (((agentsQuery.data as any)?.data ?? []) as Array<any>) ?? [];
    const hasAgents = availableAgents.length > 0;
    const isNew = activeConvo?.conversationId === Constants.NEW_CONVO;
    const isAgentsEndpointCurrent = activeConvo?.endpoint === EModelEndpoint.agents;
    const selectedId = (activeConvo as TConversation | null)?.agent_id;

    if (!isNew || !isAgentsEndpointCurrent) {
      return;
    }

    // If no agents available, do nothing
    if (!hasAgents) {
      didNormalizeAgentRef.current = true;
      return;
    }

    const ids = new Set<string>(availableAgents.map((a: any) => String(a?.id || '')));
    let normalizedId: string | undefined = selectedId;
    if (!selectedId || !ids.has(String(selectedId))) {
      normalizedId = (availableAgents?.[0]?.id as string) || undefined;
    }

    if (normalizedId && normalizedId !== selectedId) {
      didNormalizeAgentRef.current = true;
      const templateConvo: TConversation = {
        ...(activeConvo as TConversation),
        agent_id: normalizedId,
      } as TConversation;
      switchToConversation(templateConvo, null, undefined, true, false, true, false);
    } else {
      didNormalizeAgentRef.current = true;
    }
  }, [agentsQuery.isFetched, agentsQuery.data, activeConvo, switchToConversation]);

  return {
    switchToConversation,
    newConversation,
  };
};

export default useNewConvo;
