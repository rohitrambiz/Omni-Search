# OmniSearch

OmniSearch is a search **and creation** workspace. Its core principle is source transparency: AI synthesis and original provider results are displayed side by side, and each result retains its provider identity.

## Product architecture

### Workspace areas
- **Search:** side-by-side AI synthesis and independent web-engine result lists. Switch between the combined view and an individual engine's ranking.
- **Images:** visual discovery across Google Images, Google Lens, Brave Images, Pexels and Pixabay adapters.
- **Create:** image generation through OpenAI Images and Google Gemini adapters, with a provider/model selector.
- **Video:** reserved as a separate discovery and generation capability; not implemented yet.

### Provider architecture
- Web search adapters: SerpApi-backed Google, Bing and DuckDuckGo results, Brave Search, Tavily, Exa and a configurable custom JSON search adapter.
- Image search adapters: SerpApi (Google Images and Google Lens), Brave Images, Pexels and Pixabay.
- Image generation adapters: OpenAI Images and Google Gemini.
- Text synthesis adapters: OpenAI-compatible model endpoints (OpenAI, Groq, DeepSeek, OpenRouter and custom-compatible endpoints).

Each provider returns normalized results while retaining its own provider name, rank and error status. The UI does not pretend different engines have identical rankings.

## Local development

1. Install Node.js 20+.
2. Run npm install.
3. Run npm run dev.
4. Open http://localhost:3000.

No API secrets are required in environment variables for the BYOK prototype. Connect personal provider keys in Providers & settings.

## Personal API keys

The current prototype keeps keys in client component memory and passes them to server routes for the duration of requests. Refreshing the page clears the keys. Do not commit keys or put them in source code.

## Important production work still required

This is a functional integration prototype, not a production-ready multi-user service. Before public multi-user launch, implement:
- Authentication and strict per-user data isolation.
- Encrypted per-user credential vault (KMS/envelope encryption), credential rotation and deletion.
- Server-side credential references rather than passing raw keys from the browser.
- Rate limits, quotas, billing/usage accounting, abuse prevention and audit logs.
- SSRF-safe custom-provider execution (DNS/IP validation and egress controls).
- Robust retries, provider timeouts, cancellation, caching and observability.
- Tests for provider adapters, source attribution, error handling and accessibility.

Hosted Vercel functions cannot reach a user's localhost Ollama instance. Use a reachable HTTPS endpoint or self-host OmniSearch alongside Ollama.

## Provider API notes

- SerpApi provides Google, Bing and DuckDuckGo result adapters through one personal key. Direct Bing Search APIs were retired; Google's Custom Search JSON API is closed to new customers and discontinued for existing users in 2026.
- Bing requires an active Bing Search API credential/subscription.
- Google Lens and Google Images adapters use SerpApi.
- Image generation availability and model names depend on the user's provider account and API access; model IDs can be edited in the UI. Current defaults: OpenAI gpt-image-2.5-flare and Gemini gemini-3.1-flash-image.
- Provider terms, quotas, attribution and image licensing apply. Search results are not a license to reuse media.
