# OmniSearch

OmniSearch is a source-transparent AI search and creation workspace. Original provider results retain their identity alongside AI synthesis.

## Workspaces

- **Chat:** a model-aware multi-provider chat workspace with text and vision model selection, capability-gated attachments/camera/video recording, optional thinking controls, an on-screen keyboard and voice input. Writing and lyrics are handled as prompts through general-purpose AI models rather than separate tools.
- **Image:** image search, image generation, editing, enhancement, design and manipulation.
- **Audio:** Voice & Speech (TTS, voice generation/editing/separation) and Music & Songs (music, song and instrumental generation/editing). Lyrics and text fixing are handled directly by the selected AI model; there are no separate writing or lyrics workspaces.
- **Video:** video search, text/image-to-video, generation, editing, animation/effects and avatar tools.

## Directory architecture

Tools are classified by what they create, process or find, not by their original bookmark folder. Each catalogue record is canonical and can be cross-listed as capabilities expand. External destinations open in a new tab; they are not presented as native OmniSearch integrations. The initial directory covers model chat destinations and providers (OpenAI, Anthropic, Google, xAI, DeepSeek, Qwen, Kimi, GLM, Mistral, OpenRouter, Cerebras, SambaNova, Novita, Baseten, Alibaba Model Studio, GroqCloud, Hugging Face, ModelScope, Ollama and LM Studio), plus curated writing, lyrics, image, audio and video tools.

## Unified provider directory

Open `/directory` for a searchable catalogue spanning AI chat and model hubs, web search, image discovery and editing, writing, lyrics, voice, music and video tools. The directory deduplicates destinations, supports category and access filters, and links directly to each provider website.

Access labels are intentionally separate from native integration status:
- **Free · no key:** destinations usable for basic access without configuring an API key.
- **Free API · key:** providers with a free API tier or free model access that still require an API key; quotas and eligibility may change.
- **Direct website:** open the provider's own website. This does not imply that OmniSearch has an API integration or that the service is free.

The directory is a curated index, not a claim that every provider is free or has a public API. Verify current terms, free quotas and model availability with the provider.

## AI-led search workspace

The primary Web Search workflow separates retrieval from answering:

1. A configurable **AI search agent** plans a small set of focused query variations from the user's prompt.
2. OmniSearch runs those queries in parallel against every configured search adapter. Results are deduplicated by URL while retaining the originating engine, title, URL and snippet.
3. The **left panel (~68%)** presents conventional, filterable source results. The **right panel (~32%)** presents a cited synthesis from a separately selected answer model.
4. The search agent and answer model can use different providers and model IDs.

The AI model does not automatically have access to every public search engine. It plans and coordinates retrieval through the search adapters that are configured and reachable. One SerpApi credential can currently power the Google, Bing, DuckDuckGo, Yahoo, Yandex, Baidu and Naver adapters; Brave, Kagi, Tavily, Exa and a custom HTTPS JSON endpoint are optional additional sources. A model API key and search-source access may incur provider-specific costs or quota limits. If the agent key is absent, OmniSearch falls back to searching the original query without AI query expansion; if the answer-model key is absent, original results remain available without synthesis.

## Native integrations

The current OpenAI-compatible chat gateway supports OpenAI, Groq, DeepSeek, OpenRouter and custom-compatible endpoints. Web search adapters include SerpApi-backed Google, Bing and DuckDuckGo, Brave, Tavily, Exa and a custom JSON endpoint. Image discovery adapters include SerpApi Google Images/Lens, Brave Images, Pexels and Pixabay. Image generation adapters include OpenAI Images and Google Gemini. Other directory entries are external links until a tested native adapter is implemented.

Model names, availability, prices and capabilities change frequently. Verify current model IDs and API access in the provider's own model catalogue before use.

## Local development

1. Install Node.js 20+.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open http://localhost:3000.

## Credentials and production readiness

The current prototype keeps API keys in client component memory and passes them to server routes for requests; refresh clears them. Never commit API keys. Before public multi-user launch, add authentication, per-user isolation, encrypted credential storage, quotas, rate limits, audit logs, SSRF-safe custom connectors, retries, caching and observability. Hosted Vercel functions cannot reach a user's localhost Ollama instance; use a reachable HTTPS endpoint or self-host alongside Ollama.


## Universal search architecture (December 2026)

The main composer opens in **Universal Web Search** mode. The separate Web Search tab is removed from the visible workspace navigation; search engines are deliberately retained as backend sources. Selecting an AI model switches the same composer into AI chat mode. Search and AI chat are distinct execution paths.

### Search aggregation

- `data/search-engines.ts` is the internal discovery registry. It preserves the user's search-engine directory as backend/catalogue data; it is not a user-facing list of tabs.
- `app/api/search/route.ts` fans a query out to configured direct adapters (SerpApi-backed Google/Bing/DuckDuckGo/Yahoo/Yandex/Baidu/Naver, Brave, Kagi, Tavily, Exa, custom JSON) and an optional SearXNG metasearch instance.
- SearXNG can query the engines enabled in its own configuration. The upstream engine catalogue and enabled defaults evolve; the actual set depends on the deployed instance configuration and the health/availability of each upstream search service.
- Results are normalized and deduplicated across every query and adapter by canonical URL (tracking parameters and fragments removed). A duplicate becomes one result with the union of its `sources` values, so source attribution is retained instead of hiding where duplicates were found.
- Failed adapters are reported separately; one failing source does not discard successful results.
- Search engine names and source attribution belong on each result, not in a separate Web Search tab.

### Run SearXNG locally

1. Install Docker Desktop.
2. Copy `.env.example` to `.env` and replace `SEARXNG_SECRET` with a long random secret. The Compose file injects it into SearXNG; do not commit the real `.env` file.
3. Start it with `docker compose -f docker-compose.searxng.yml up -d`.
4. Keep `SEARXNG_URL=http://127.0.0.1:8080` in the OmniSearch server environment and restart the app. The example environment file includes this value for local development.
5. JSON is enabled in `searxng/settings.yml`; SearXNG returns 403 if JSON output is not enabled.
6. Run a search in OmniSearch. Results retain the individual SearXNG engine names in their source labels, and duplicates across AI-planned query batches are merged by canonical URL.

The included Compose service binds to `127.0.0.1` and is intended for local use. Do not expose it as an unrestricted public service. A shared/public instance needs access control, rate limiting backed by Valkey, resource limits and monitoring. For a Vercel deployment, use a separately hosted, reachable HTTPS instance and protect both it and the OmniSearch search endpoint against abuse.

For a hosted Vercel deployment, `SEARXNG_URL` must point to a reachable HTTPS SearXNG service; Vercel cannot access your desktop's localhost. Keep the SearXNG instance private or protected against abuse. Do not expose an unrestricted public metasearch endpoint.

### AI provider and model discovery

- `data/ai-providers.ts` maintains provider homepages and official model-catalogue/API documentation links.
- The provider manager now includes additional OpenAI-compatible providers.
- `POST /api/models` discovers the current model IDs from providers that expose a model-list endpoint (OpenAI-compatible `/models`, Gemini `/models`, Anthropic `/v1/models`, and local Ollama `/models`). This avoids maintaining an ever-stale hardcoded list of model IDs.
- The Chat model manager's **Discover models** action imports returned model IDs into the model selector. Capability labels are inferred conservatively from provider metadata/model naming and must be verified; model-list endpoints do not universally report vision, video or reasoning capabilities.
- Free tiers, model availability, model capability and quotas change frequently. A provider appearing in the directory does not mean every model is free or that every model supports vision/reasoning.

### Important deployment requirements

- Configure `SEARXNG_URL` in the deployment environment before expecting universal search to return results.
- Search engine adapters that require paid API credentials remain available as optional parallel sources. SearXNG is the broad metasearch route; it is not a promise that every bookmark URL is directly queryable.
- The AOFIRS/bookmark directory contains a mix of live search engines, metasearch instances, specialist databases and informational directories. Only actual configured adapters are queried; directory-only records remain discovery links, not fabricated API integrations.
- Verify the deployment with multiple search terms and confirm that duplicate URLs collapse into one result with multiple source labels.


### Free-first AI providers: NVIDIA Build / NIM and Cloudflare Workers AI

- **NVIDIA Build / NIM** is available in the provider selector through NVIDIA's OpenAI-compatible hosted API at `https://integrate.api.nvidia.com/v1`. Add a personal NVIDIA Developer API key, then use **Discover models**. NVIDIA documents free hosted API access for development/prototyping; it is not a promise of unlimited or production-free inference.
- **Cloudflare Workers AI** is available through the provider selector and uses the OpenAI-compatible Chat Completions API. In Manage API Keys, paste a Cloudflare API token and set the endpoint to `https://api.cloudflare.com/client/v4/accounts/YOUR_ACCOUNT_ID/ai/v1`. **Discover models** reads the account's Workers AI model catalog and returns `@cf/` model IDs. The Workers Free plan includes 10,000 Neurons/day; some models require a paid plan, so check the model's pricing/availability before use.
- Both providers are placed in the free-first section, before paid providers. Credentials and quotas are controlled by the providers; OmniSearch does not subsidize inference.


### SearXNG integration and licensing

OmniSearch communicates with SearXNG through its documented HTTP search API; it does not vendor or copy SearXNG's Python engine implementation. SearXNG is a separate AGPL-3.0-licensed service. If you modify or redistribute SearXNG itself, review the upstream license and corresponding source-disclosure obligations. Keep the upstream service and its notices intact.

