# OmniSearch

Unified workspace for personal AI models, multi-provider search and agent tools.

## Current milestone
- Unified conversation workspace with Auto, Research and Agent modes (Agent is a planned placeholder).
- Streaming chat through OpenAI-compatible providers: OpenAI, Groq, DeepSeek, OpenRouter, Ollama-compatible and custom endpoints.
- Parallel search across Tavily, Brave Search and Exa, with URL deduplication and source cards.
- Personal API keys held in browser memory for the active session only; never persist keys in localStorage or commit them.

## Planned production work
Authentication, per-user encrypted credential storage, durable conversation history, agent execution with explicit permissions, rate limits, quotas, and abuse controls must be completed before public multi-user rollout.

Hosted Vercel functions cannot reach a user's localhost Ollama instance. Use a public HTTPS endpoint or self-host OmniSearch beside Ollama.

## Local development
The Next.js application source is being added in the current implementation milestone. Run `npm install` and `npm run dev` once the app files are present.
