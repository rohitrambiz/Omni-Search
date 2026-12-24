# OmniSearch

OmniSearch is a source-transparent AI search and creation workspace. Original provider results retain their identity alongside AI synthesis.

## Workspaces

- **Chat (Text):** normal AI chat, web search and research with engine-specific original results, AI writing and lyrics tools.
- **Image:** image search, image generation, editing, enhancement, design and manipulation.
- **Audio:** Voice & Speech (TTS, voice generation/editing/separation) and Music & Songs (music, song and instrumental generation/editing). Lyrics stay in Chat.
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
