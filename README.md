# OmniSearch

A unified workspace bringing personal AI model providers, multiple web-search engines and future agent tools into one conversation surface.

## Architecture

- **Frontend:** Next.js App Router, React and TypeScript. One conversation workspace with Auto, Research and Agent modes.
- **Model gateway:** server-side OpenAI-compatible streaming endpoint. Initial adapters: OpenAI, Groq, DeepSeek, OpenRouter, Ollama-compatible and custom endpoints.
- **Search gateway:** parallel Tavily, Brave Search and Exa requests, merged and URL-deduplicated into cited source cards.
- **Credentials:** personal BYOK keys are held in client memory for the active session and passed only to server routes. They are not written to localStorage, cookies or the repository.
- **Deployment:** Vercel-compatible Next.js app.

## Local development

1. Install Node.js 20+.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open http://localhost:3000.

No environment secrets are needed for the session-only MVP. Add provider keys through **Connections & settings**.

## Current scope

Implemented: unified chat UI, streaming model responses, session-only personal API keys, provider selection, multi-engine search and source cards.

Planned: authentication, encrypted per-user credential vault, persistent conversation history, model comparison, real agent runtime with tool permissions and approval gates, rate limits, quotas, audit logs and production security review.

**Do not expose this MVP as a public multi-user service yet.** Authentication, per-user data isolation, encrypted credential storage, rate limiting, abuse controls and quotas must be implemented first. Hosted Vercel functions cannot reach a user's localhost Ollama instance; use a public HTTPS endpoint or self-host OmniSearch alongside Ollama.

Never commit API keys or other secrets.
