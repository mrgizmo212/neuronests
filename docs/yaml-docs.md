## LibreChat YAML Configuration Reference (v1.2.8)

Authoritative guide for `librechat.yaml`, based on the current codebase schemas and loaders. Validate against this reference, not legacy examples.

- Default path: `./librechat.yaml`
- Override with env: `CONFIG_PATH` (absolute/relative path or HTTPS URL)
- Helm: mount via `librechat.configYamlContent` or `librechat.existingConfigYaml` (see `helm/librechat/values.yaml`)
- Strict schema validation: invalid or unknown keys are rejected
- When `cache: true`, the loaded object is cached for runtime use

Reference docs: [librechat.yaml – Config Guide](https://www.librechat.ai/docs/configuration/librechat_yaml)

### Root keys

| Key | Type | Default | Notes |
| --- | --- | --- | --- |
| `version` | string | required | Must match current schema version `1.2.8`. Mismatch logs an “Outdated Config version” notice. |
| `cache` | boolean | `true` | Caches the parsed config for faster access. |
| `fileStrategy` | enum | `local` | One of: `local`, `firebase`, `azure`, `azure_blob`, `openai`, `s3`, `vectordb`, `execute_code`, `mistral_ocr`, `azure_mistral_ocr`, `vertexai_mistral_ocr`, `text`. Sets `CDN_PROVIDER` and initializes the corresponding backend. |
| `secureImageLinks` | boolean | — | Enables secure image link handling (forwarded to `app.locals`). |
| `imageOutputType` | enum | `png` | One of: `png`, `webp`, `jpeg` (case-sensitive). Invalid values throw. |
| `includedTools` | string[] | — | Explicit allowlist of Structured Tools (by tool file or tool name). If set together with `filteredTools`, `filteredTools` is ignored. |
| `filteredTools` | string[] | — | Blocklist of Structured Tools (by tool file or tool name). Ignored when `includedTools` is provided. |
| `actions` | object | — | `actions.allowedDomains?: string[]`; restricts OpenAPI Actions tool domains. Supports exact hostnames and wildcards like `*.example.com`. If unset, all domains allowed. |
| `registration` | object | `{ socialLogins: [google, facebook, openid, github, discord, saml] }` | `socialLogins?: string[]` controls enabled providers in UI. `allowedDomains?: string[]` restricts sign-up/login email domains by exact domain match (no wildcards). |
| `balance` | object | disabled | See Balance section. |
| `speech` | object | — | See Speech (TTS/STT) section. |
| `rateLimits` | object | — | Per-feature rate limiting (file uploads, conversation import, TTS, STT). |
| `fileConfig` | object | — | File upload limits per-endpoint; server and avatar limits; client-side image resize; image generation size. |
| `memory` | object | — | User Memories feature, personalization toggles, optional memory agent. |
| `ocr` | object | — | OCR provider strategy and credentials. |
| `webSearch` | object | — | Web Search provider selection and credentials (env-var references recommended). |
| `mcpServers` | object | — | Model Context Protocol (MCP) server definitions (stdio/websocket/SSE/HTTP). |
| `interface` | object | defaults applied | UI toggles, policy links, welcome text, MCP UI placeholder, temporary chat retention. |
| `turnstile` | object | — | Cloudflare Turnstile site key and UI options. Enabled when `siteKey` present. |
| `modelSpecs` | object | — | Define curated model presets/specs and (optionally) added endpoints in UI. |
| `endpoints` | object | — | Per-endpoint configuration (OpenAI, Azure, Google, Anthropic, Bedrock, Assistants, Agents, Custom, plus `all`). |

### interface

UI/UX features and policy links. Defaults dynamically adjust if `modelSpecs` are present.

- `customWelcome?: string`
- `privacyPolicy?: { externalUrl?: string; openNewTab?: boolean }`
- `termsOfService?: { externalUrl?: string; openNewTab?: boolean; modalAcceptance?: boolean; modalTitle?: string; modalContent?: string | string[] }`
- `mcpServers?: { placeholder?: string }` (UI placeholder only; runtime servers are defined under root `mcpServers`)
- Toggles (all optional booleans): `endpointsMenu`, `modelSelect`, `parameters`, `sidePanel`, `multiConvo`, `bookmarks`, `memories`, `prompts`, `presets`, `agents`, `temporaryChat`, `runCode`, `webSearch`, `fileSearch`
- `temporaryChatRetention?: number` (hours; min 1, max 8760)

Behavioral notes:
- If `modelSpecs.list` exists, some toggles (e.g., `endpointsMenu`, `parameters`, `presets`) default to `false` unless overridden, to streamline the curated experience.

### actions

Restrict tool Actions (OpenAPI specs) by domain.

- `allowedDomains?: string[]` — exact hostnames or wildcard entries (`*.example.com`).
  - Domain checks normalize and compare hostnames. If unset or empty, all domains are allowed.

### registration

- `socialLogins?: string[]` — enabled identities in UI (e.g., `['github','google','discord','openid','facebook','apple','saml']`).
- `allowedDomains?: string[]` — exact email domain allowlist for sign-in/up. If absent, all email domains allowed.

### balance

Optional token “balance” feature.

- `enabled?: boolean` (default `false`)
- `startBalance?: number` (default `20000`)
- `autoRefillEnabled?: boolean` (default `false`)
- `refillIntervalValue?: number` (default `30`)
- `refillIntervalUnit?: 'seconds'|'minutes'|'hours'|'days'|'weeks'|'months'` (default `days`)
- `refillAmount?: number` (default `10000`)

### speech (TTS/STT)

Top-level: `speech: { tts?: ..., stt?: ..., speechTab?: ... }`

TTS providers (any subset):
- `openai: { url?: string; apiKey: string; model: string; voices: string[] }`
- `azureOpenAI: { instanceName: string; apiKey: string; deploymentName: string; apiVersion: string; model: string; voices: string[] }`
- `elevenlabs: { url?: string; websocketUrl?: string; apiKey: string; model: string; voices: string[]; voice_settings?: { similarity_boost?: number; stability?: number; style?: number; use_speaker_boost?: boolean }; pronunciation_dictionary_locators?: string[] }`
- `localai: { url: string; apiKey?: string; voices: string[]; backend: string }`

STT providers (any subset):
- `openai: { url?: string; apiKey: string; model: string }`
- `azureOpenAI: { instanceName: string; apiKey: string; deploymentName: string; apiVersion: string }`

Optional UI defaults (`speechTab`):
- `conversationMode?: boolean`
- `advancedMode?: boolean`
- `speechToText?: boolean | { engineSTT?: string; languageSTT?: string; autoTranscribeAudio?: boolean; decibelValue?: number; autoSendText?: number }`
- `textToSpeech?: boolean | { engineTTS?: string; voice?: string; languageTTS?: string; automaticPlayback?: boolean; playbackRate?: number; cacheTTS?: boolean }`

Note: The Speech config format recently changed; invalid legacy keys will be rejected with a guidance log.

### rateLimits

Optional per-feature limits. Each entry supports:

`{ ipMax?: number; ipWindowInMinutes?: number; userMax?: number; userWindowInMinutes?: number }`

- `fileUploads?: {...}`
- `conversationsImport?: {...}`
- `tts?: {...}`
- `stt?: {...}`

### fileConfig

Configure uploads globally and per-endpoint. Numeric sizes are specified in megabytes (MB) and converted internally.

- `endpoints?: Record<string, { disabled?: boolean; fileLimit?: number; fileSizeLimit?: number; totalSizeLimit?: number; supportedMimeTypes?: (string|regex)[] }>`
  - Keys can be endpoint names like `assistants`, `azureAssistants`, `agents`, `openAI`, `default`, or any custom endpoint `name`.
  - `disabled: true` hard-disables uploads for that endpoint.
- `serverFileSizeLimit?: number` (MB)
- `avatarSizeLimit?: number` (MB)
- `imageGeneration?: { percentage?: number (0–100); px?: number }`
- `clientImageResize?: { enabled?: boolean; maxWidth?: number; maxHeight?: number; quality?: number (0–1) }`

### memory

User Memories and personalization.

- `disabled?: boolean`
- `validKeys?: string[]` — restrict stored keys
- `tokenLimit?: number`
- `charLimit?: number` (default `10000`)
- `personalize?: boolean` (default `true`)
- `messageWindowSize?: number` (default `5`)
- `agent?: { id: string } | { provider: string; model: string; instructions?: string; model_parameters?: Record<string, any> }`

### ocr

- `strategy?: 'mistral_ocr' | 'custom_ocr' | 'azure_mistral_ocr' | 'vertexai_mistral_ocr'` (default `mistral_ocr`)
- `apiKey?: string` (default `'${OCR_API_KEY}'`)
- `baseURL?: string` (default `'${OCR_BASEURL}'`)
- `mistralModel?: string`

### webSearch

Provider selection and credentials. Use env-var references like `'${SERPER_API_KEY}'` in YAML; hardcoding keys will trigger warnings.

- `searchProvider?: 'serper' | 'searxng'`
- `scraperType?: 'firecrawl' | 'serper'`
- `rerankerType?: 'jina' | 'cohere'`
- `scraperTimeout?: number`
- `safeSearch?: 0|1|2` (`0` Off, `1` Moderate [default], `2` Strict)
- Keys with env-var defaults: `serperApiKey`, `searxngInstanceUrl`, `searxngApiKey`, `firecrawlApiKey`, `firecrawlApiUrl`, `jinaApiKey`, `cohereApiKey`
- `firecrawlOptions?` with fields: `formats`, `includeTags`, `excludeTags`, `headers`, `waitFor`, `timeout`, `maxAge`, `mobile`, `skipTlsVerification`, `blockAds`, `removeBase64Images`, `parsePDF`, `storeInCache`, `zeroDataRetention`, `location?: { country?: string; languages?: string[] }`, `onlyMainContent`, `changeTrackingOptions?: { modes?: string[]; schema?: Record<string, unknown>; prompt?: string; tag?: string | null }`

### mcpServers (runtime servers)

Define MCP servers by name. Each entry uses one of these transports:

- `stdio`:
  - `type?: 'stdio'`
  - `command: string`
  - `args: string[]`
  - `env?: Record<string,string>` (values support `${ENV}` interpolation)
  - `stderr?: any`
- `websocket`:
  - `type?: 'websocket'`
  - `url: ws://... | wss://...` (supports `${ENV}`)
- `sse`:
  - `type?: 'sse'`
  - `url: http(s)://...` (supports `${ENV}`), `headers?: Record<string,string>`
- `streamable-http` / `http`:
  - `type: 'streamable-http' | 'http'`
  - `url: http(s)://...` (supports `${ENV}`), `headers?: Record<string,string>`

Shared optional fields:
- `iconPath?: string`
- `timeout?: number`, `initTimeout?: number`
- `chatMenu?: boolean` (show/hide in chat MCP select)
- `serverInstructions?: boolean | string` (true to use server-provided instructions, or provide custom instructions)
- `oauth?: { authorization_url?: string; token_url?: string; client_id?: string; client_secret?: string; scope?: string; redirect_uri?: string; token_exchange_method?: 'default_post'|'basic_auth_header'; grant_types_supported?: string[]; token_endpoint_auth_methods_supported?: string[]; response_types_supported?: string[]; code_challenge_methods_supported?: string[] }`
- `customUserVars?: Record<string, { title: string; description: string }>`

Note: UI placeholder for MCP select lives under `interface.mcpServers.placeholder`.

### turnstile

Cloudflare Turnstile (enabled iff `siteKey` present).

- `siteKey: string`
- `options?: { language?: string ('auto' default); size?: 'normal'|'compact'|'flexible'|'invisible' ('normal' default) }`

### modelSpecs

Curated presets and (optionally) added endpoint choices. Shape:

- `enforce?: boolean` (default `false`) — enforce only the listed specs in UI (conflicts with some interface toggles)
- `prioritize?: boolean` (default `true`) — prioritize specs over default listings
- `addedEndpoints?: (string | EModelEndpoint)[]` — add provider/model selections alongside specs (requires `interface.modelSelect: true`)
- `list: Array<{ name: string; label: string; preset: TPreset; order?: number; default?: boolean; description?: string; showIconInMenu?: boolean; showIconInHeader?: boolean; iconURL?: string | EModelEndpoint; authType?: 'override_auth'|'user_provided'|'system_defined' }>`

Notes:
- For `preset.endpoint: 'custom'`, you must use the custom endpoint’s actual `name` instead. Custom endpoint names are case-sensitive as defined in YAML.
- If `enforce` is true and interface toggles like `endpointsMenu`, `modelSelect`, `presets`, or `parameters` are enabled, a warning is logged about potential conflicts.

### endpoints

Top-level shape:

```
endpoints:
  all?: BaseEndpoint
  openAI?: BaseEndpoint
  google?: BaseEndpoint
  anthropic?: BaseEndpoint
  gptPlugins?: BaseEndpoint
  bedrock?: BaseEndpoint
  azureOpenAI?: AzureOpenAIEndpoint
  assistants?: AssistantsEndpoint
  azureAssistants?: AssistantsEndpoint
  agents?: AgentsEndpoint
  custom?: CustomEndpoint[]
```

BaseEndpoint (applies to many endpoints and to `all`):
- `streamRate?: number`
- `titlePrompt?: string`
- `titleModel?: string`
- `titleConvo?: boolean`
- `titleMethod?: 'completion'|'functions'|'structured'`
- `titleEndpoint?: string`
- `titlePromptTemplate?: string`

AssistantsEndpoint (OpenAI Assistants v2 or Azure Assistants):
- `disableBuilder?: boolean`
- `pollIntervalMs?: number`
- `timeoutMs?: number`
- `version?: number|string` (defaults to 2 for `assistants`, 1 for `azureAssistants`)
- `supportedIds?: string[]` and/or `excludedIds?: string[]` (if both set, `excludedIds` is ignored)
- `privateAssistants?: boolean` (ignores supported/excluded lists when true)
- `retrievalModels?: string[]` (defaults include known OpenAI retrieval models)
- `capabilities?: ('code_interpreter'|'retrieval'|'actions'|'tools'|'image_vision')[]` (defaults to all shown)
- General extras: `apiKey?: string`, `models?: { default: string[]; fetch?: boolean; userIdQuery?: boolean }`, `headers?: Record<string,any>` and BaseEndpoint fields above

AgentsEndpoint:
- `recursionLimit?: number`, `maxRecursionLimit?: number`
- `disableBuilder?: boolean` (default `false`)
- `allowedProviders?: (string | EModelEndpoint)[]`
- `capabilities?: ('hide_sequential_outputs'|'end_after_tools'|'execute_code'|'file_search'|'web_search'|'artifacts'|'actions'|'tools'|'chain'|'ocr')[]` (defaults to the full set)
- Inherits BaseEndpoint fields

AzureOpenAIEndpoint:
- `groups: Array<{ group: string; apiKey: string; instanceName?: string; baseURL?: string; version?: string; assistants?: boolean; addParams?: Record<string,any>; dropParams?: string[]; forcePrompt?: boolean; additionalHeaders?: Record<string,any>; models: Record<string, (boolean | { deploymentName?: string; version?: string; assistants?: boolean })> }>`
- `plugins?: boolean`
- `assistants?: boolean` (enables Azure Assistants endpoint; must have at least one assistants-capable model)
- Inherits select BaseEndpoint fields: `streamRate`, `titleConvo`, `titleMethod`, `titleModel`, `titlePrompt`, `titlePromptTemplate`, `summarize`, `summaryModel`, `customOrder`

CustomEndpoint (for third-party providers via OpenAI-compatible APIs):
- Required: `name: string` (must NOT be a built-in endpoint name), `apiKey: string`, `baseURL: string`, `models: { default: string[]; fetch?: boolean; userIdQuery?: boolean }`
- Optional: `summarize?: boolean`, `summaryModel?: string`, `forcePrompt?: boolean`, `modelDisplayLabel?: string`, `headers?: Record<string,any>`, `addParams?: Record<string,any>`, `dropParams?: string[]`, `customOrder?: number`, `directEndpoint?: boolean`, `titleMessageRole?: string`
- Optional `customParams`: `{ defaultParamsEndpoint: string; paramDefinitions?: Record<string,any>[] }`
  - `defaultParamsEndpoint` must be one of the supported parameter profiles; `paramDefinitions` are validated against known parameter keys.

Parameter profiles for `customParams.defaultParamsEndpoint` include the standard per-endpoint parameter sets used in the UI (OpenAI/Google/Anthropic/Bedrock variants). Invalid keys are rejected.

### imageOutputType

Global default for image output format in image-generation or image-resizing flows.

- Allowed: `png` (default), `webp`, `jpeg` — values are case-sensitive.

### fileStrategy

Sets storage backend and initializes services accordingly:

- `local`
- `firebase` — initializes Firebase client/storage
- `azure_blob` — initializes Azure Blob Storage
- `s3` — initializes S3 client
- `openai`, `azure` — used for OpenAI/Azure-hosted files
- `vectordb`, `execute_code`, OCR variants — used internally for specialized flows

### Example snippets (real variable references)

Azure OpenAI + Assistants:

```yaml
endpoints:
  azureOpenAI:
    assistants: true
    groups:
      - group: my-resource-sweden
        apiKey: "${SWEDEN_API_KEY}"
        instanceName: my-resource-sweden
        version: "2024-03-01-preview"
        models:
          gpt-4o: true
          gpt-4o-mini: { assistants: true }
```

Custom provider (OpenRouter):

```yaml
endpoints:
  custom:
    - name: "OpenRouter"
      apiKey: "${OPENROUTER_KEY}"
      baseURL: "https://openrouter.ai/api/v1"
      models:
        default: ["meta-llama/llama-3-70b-instruct"]
        fetch: true
      titleConvo: true
      titleModel: "meta-llama/llama-3-70b-instruct"
      dropParams: ["stop"]
      modelDisplayLabel: "OpenRouter"
```

Web Search providers with env references:

```yaml
webSearch:
  searchProvider: serper
  serperApiKey: "${SERPER_API_KEY}"
  firecrawlApiKey: "${FIRECRAWL_API_KEY}"
  firecrawlApiUrl: "${FIRECRAWL_API_URL}"
  safeSearch: 1
```

### Loading and validation behavior

- The loader accepts local files or HTTPS URLs (via `CONFIG_PATH`).
- YAML is parsed and validated with a strict schema; unrecognized keys are rejected.
- `imageOutputType` values are checked and invalid entries throw with a helpful message.
- If web search keys are hard-coded (not `${ENV}`), a warning is logged with guidance to move secrets to environment variables.
- When `cache: true`, the config object is cached for reuse.

### Versioning

- Current config schema version: `1.2.8`
- If your `version` is older (e.g., `1.2.1`), a notice is logged pointing to changelogs. Update your YAML to access newer features.

### Tips

- Use `endpoints.all` for shared title-generation settings across providers.
- Custom endpoint `name` is used throughout the UI and APIs; keep it unique and stable.
- For model curation, prefer `modelSpecs` and set interface toggles accordingly to avoid conflicts.


