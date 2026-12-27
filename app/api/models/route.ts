import { NextRequest, NextResponse } from "next/server";

const providers: Record<string, { endpoint: string; website: string; kind: "openai" | "google" | "openrouter" | "ollama" }> = {
  google: { endpoint: "https://generativelanguage.googleapis.com/v1beta", website: "https://aistudio.google.com/apikey", kind: "google" },
  groq: { endpoint: "https://api.groq.com/openai/v1", website: "https://console.groq.com/keys", kind: "openai" },
  deepseek: { endpoint: "https://api.deepseek.com/v1", website: "https://platform.deepseek.com/api_keys", kind: "openai" },
  openrouter: { endpoint: "https://openrouter.ai/api/v1", website: "https://openrouter.ai/settings/keys", kind: "openrouter" },
  ollama: { endpoint: "http://localhost:11434", website: "https://ollama.com/download", kind: "ollama" },
  custom: { endpoint: "", website: "", kind: "openai" },
};

function validEndpoint(raw: string, provider: string) {
  const url = new URL(raw || providers[provider]?.endpoint || "");
  const host = url.hostname.toLowerCase();
  if (provider === "ollama") {
    if (!["localhost", "127.0.0.1", "::1"].includes(host)) throw new Error("Ollama discovery is only allowed on localhost.");
  } else {
    if (url.protocol !== "https:") throw new Error("Model discovery requires an HTTPS provider endpoint.");
    if (["localhost", "127.0.0.1", "::1"].includes(host) || host.endsWith(".local") || /^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host)) {
      throw new Error("Private network endpoints are not available from hosted OmniSearch.");
    }
  }
  if (url.username || url.password) throw new Error("Do not put credentials in endpoint URLs.");
  return url.toString().replace(/\/$/, "");
}

function inferCapabilities(model: any, provider: string) {
  const modalities = model?.architecture?.input_modalities || model?.input_modalities || model?.modalities || [];
  const haystack = [model?.id, model?.name, model?.displayName, model?.description, model?.owned_by].filter(Boolean).join(" ").toLowerCase();
  const vision = modalities.includes("image") || /vision|multimodal|image|\bvl\b|gemini|llava|moondream|pixtral|qwen3-vl|gemma-3/.test(haystack);
  const thinking = /thinking|reasoning|r1|o1|o3|gpt-oss|deepseek-v3/.test(haystack) || (model?.supported_parameters || []).some((x: string) => /reasoning|thinking/.test(x));
  return { vision, thinking };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const provider = String(body.provider || "");
    const config = providers[provider];
    if (!config) return NextResponse.json({ error: "Unsupported provider." }, { status: 400 });
    const key = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
    if (provider !== "ollama" && !key) return NextResponse.json({ error: "Enter the provider API key first." }, { status: 400 });
    const endpoint = validEndpoint(String(body.endpoint || ""), provider);
    const headers: Record<string, string> = { Accept: "application/json" };
    if (provider === "google") headers["x-goog-api-key"] = key;
    else if (provider !== "ollama") headers.Authorization = "Bearer " + key;

    let url = "";
    if (config.kind === "google") url = endpoint + "/models?pageSize=1000";
    else if (config.kind === "ollama") url = endpoint.replace(/\/v1$/, "") + "/api/tags";
    else url = endpoint + "/models";

    const response = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(15000) });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = payload?.error?.message || payload?.error?.metadata?.raw || payload?.message || "Provider model discovery failed (" + response.status + ").";
      return NextResponse.json({ error: String(message).slice(0, 500) }, { status: response.status });
    }

    const rawModels = config.kind === "google" ? (payload.models || [])
      : config.kind === "ollama" ? (payload.models || [])
      : (payload.data || payload.models || []);
    const models = rawModels.map((model: any) => {
      const id = String(config.kind === "google" ? model.name?.replace(/^models\//, "") : model.id || model.name || "");
      const name = String(model.displayName || model.name || id);
      const capabilities = inferCapabilities(model, provider);
      const isGoogle = config.kind === "google";
      const isOllama = config.kind === "ollama";
      const vision = capabilities.vision || (isGoogle && /gemini/i.test(id) && !/embedding|aqa|tts|image-generation/i.test(id));
      return {
        id, name, provider, providerName: provider === "google" ? "Google AI Studio" : provider === "ollama" ? "Ollama · Local" : provider === "openrouter" ? "OpenRouter" : provider === "groq" ? "Groq" : provider === "deepseek" ? "DeepSeek" : "Custom provider",
        category: vision ? "vision" : "text", vision,
        thinking: capabilities.thinking || (isGoogle && /gemini/i.test(id)),
        apiFormat: isGoogle ? "gemini-generate-content" : "openai-chat-completions",
        endpoint, offline: isOllama, source: "live-provider-catalog"
      };
    }).filter((model: any) => model.id && (config.kind !== "google" || (rawModels.find((m: any) => (m.name || "").endsWith(model.id))?.supportedGenerationMethods || []).includes("generateContent")));
    return NextResponse.json({ provider, models, count: models.length, source: "provider API", website: config.website });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not discover provider models." }, { status: 400 });
  }
}
