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


## Unified Chat search and live model discovery

- Chat is the single conversational workspace; the separate Web Search tab is removed from the Chat navigation.
- Enable **Web search** in the composer to query every connected search adapter through `/api/search`.
- Search adapters currently include SerpApi (Google, Bing, DuckDuckGo, Yahoo, Yandex, Baidu and Naver), Brave Search, Kagi, Tavily and Exa.
- Results are normalized and deduplicated by canonical URL. A merged result retains the names of every engine that returned it; source links are displayed under the assistant response.
- Search API credentials are entered in the Chat model selector's **Manage API keys** panel and remain in browser memory for the current session.

### Live model catalogues

Use **Manage API keys → Connect & load models**. The app requests the current model catalogue from the selected provider rather than asking the user to type model IDs.

Supported catalogue sources:
- Google AI Studio: `GET /v1beta/models`
- Groq, DeepSeek and OpenRouter: their provider `/models` endpoints
- Ollama: local `/api/tags`
- Custom OpenAI-compatible endpoints: `/models`

Model names and IDs are populated from provider responses. Vision and reasoning labels are inferred from provider metadata and model naming where the provider does not publish modality metadata; verify capabilities against the provider's own model documentation before relying on a classification.

Official key pages are linked in the provider connection panel. Model IDs are never intended to be manually maintained in the UI; reconnect or reload the catalogue to pick up provider changes.

### Search and key limitations

- Only connected/configured search providers can return results; the app reports provider failures rather than inventing results.
- A search-enabled chat request sends retrieved result titles, URLs and snippets to the selected AI model as evidence. The model is instructed to cite those source IDs.
- Keys are session-only and are not encrypted/persisted. Add OS keychain storage for Electron or an authenticated encrypted credential vault before production.
- Hosted Vercel cannot access local Ollama. Local Ollama model discovery and inference require a locally running OmniSearch instance.
