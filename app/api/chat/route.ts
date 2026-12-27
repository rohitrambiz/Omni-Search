import { NextRequest, NextResponse } from "next/server";

type ApiFormat = "openai-chat-completions" | "anthropic-messages" | "gemini-generate-content";
type ChatPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string; detail?: "auto" | "low" | "high" } }
  | { type: "video_url"; video_url: { url: string } }
  | { type: "file_data"; file_data: { data: string; mime_type: string; name?: string } };
type ChatMessage = { role: "user" | "assistant" | "system"; content: string | ChatPart[] };

const endpoints: Record<string, string> = {
  openai: "https://api.openai.com/v1",
  groq: "https://api.groq.com/openai/v1",
  deepseek: "https://api.deepseek.com/v1",
  openrouter: "https://openrouter.ai/api/v1",
  anthropic: "https://api.anthropic.com/v1",
  google: "https://generativelanguage.googleapis.com/v1beta",
  ollama: "http://localhost:11434/v1",
  cerebras: "https://api.cerebras.ai/v1",
  sambanova: "https://api.sambanova.ai/v1",
  together: "https://api.together.xyz/v1",
  fireworks: "https://api.fireworks.ai/inference/v1",
  deepinfra: "https://api.deepinfra.com/v1/openai",
  novita: "https://api.novita.ai/v3/openai",
  siliconflow: "https://api.siliconflow.com/v1",
  alibaba: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1",
  mistral: "https://api.mistral.ai/v1",
  xai: "https://api.x.ai/v1",
  nvidia: "https://integrate.api.nvidia.com/v1",
  cloudflare: "",
  custom: "",
};

function safeEndpoint(raw: string, fallback: string, allowLocal: boolean) {
  let u: URL;
  try { u = new URL(raw || fallback); } catch { throw new Error("Invalid endpoint URL."); }
  if (!["https:", "http:"].includes(u.protocol) || u.username || u.password) throw new Error("Use a valid HTTP(S) endpoint without embedded credentials.");
  const h = u.hostname.toLowerCase();
  if (allowLocal) {
    if (!["localhost", "127.0.0.1", "::1"].includes(h)) throw new Error("For Ollama, use localhost, 127.0.0.1 or ::1. Remote/private endpoints must use a separately secured connector.");
  } else {
    if (u.protocol !== "https:") throw new Error("Remote provider endpoints must use HTTPS to protect your API key.");
    if (["localhost", "127.0.0.1", "::1"].includes(h) || h.endsWith(".local") || /^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)) {
      throw new Error("Hosted OmniSearch cannot reach a user local/private endpoint. Run OmniSearch locally beside Ollama or use a reachable HTTPS endpoint.");
    }
  }
  return u.toString().replace(/\/$/, "");
}

function dataUrlParts(url: string) {
  const match = /^data:([^;,]+);base64,([\s\S]+)$/.exec(url);
  if (!match) throw new Error("Only base64 data URLs are supported for inline image/video attachments.");
  return { mimeType: match[1], data: match[2] };
}

function toGeminiParts(content: string | ChatPart[]) {
  if (typeof content === "string") return [{ text: content }];
  return content.map((part) => {
    if (part.type === "text") return { text: part.text };
    if (part.type === "file_data") {
      const inlineData = dataUrlParts(part.file_data.data);
      return { inlineData: { mimeType: part.file_data.mime_type || inlineData.mimeType, data: inlineData.data } };
    }
    const url = part.type === "image_url" ? part.image_url.url : part.video_url.url;
    if (url.startsWith("data:")) {
      const inlineData = dataUrlParts(url);
      return { inlineData: { mimeType: inlineData.mimeType, data: inlineData.data } };
    }
    return { fileData: { fileUri: url, mimeType: part.type === "image_url" ? "image/jpeg" : "video/mp4" } };
  });
}

function normalizedStream(upstream: ReadableStream<Uint8Array>, format: ApiFormat) {
  const reader = upstream.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const raw = line.slice(5).trim();
          if (!raw) continue;
          if (raw === "[DONE]") {
            controller.enqueue(encoder.encode("data: [DONE]\n\n"));
            continue;
          }
          try {
            const data = JSON.parse(raw);
            let text = "";
            if (format === "anthropic-messages") {
              if (data.type === "content_block_delta" && data.delta?.type === "text_delta") text = data.delta.text || "";
              if (data.type === "message_stop") {
                controller.enqueue(encoder.encode("data: [DONE]\n\n"));
                continue;
              }
            } else if (format === "gemini-generate-content") {
              text = (data.candidates?.[0]?.content?.parts || []).filter((part: any) => !part.thought).map((part: any) => part.text || "").join("");
            } else {
              text = data.choices?.[0]?.delta?.content || "";
            }
            if (text) controller.enqueue(encoder.encode("data: " + JSON.stringify({ choices: [{ delta: { content: text } }] }) + "\n\n"));
          } catch { /* Ignore non-JSON stream frames. */ }
        }
        if (done) {
          if (buffer.trim()) {
            const raw = buffer.startsWith("data:") ? buffer.slice(5).trim() : "";
            if (raw && raw !== "[DONE]") {
              try {
                const data = JSON.parse(raw);
                const text = format === "gemini-generate-content"
                  ? (data.candidates?.[0]?.content?.parts || []).filter((part: any) => !part.thought).map((part: any) => part.text || "").join("")
                  : format === "anthropic-messages" && data.type === "content_block_delta" ? data.delta?.text || "" : "";
                if (text) controller.enqueue(encoder.encode("data: " + JSON.stringify({ choices: [{ delta: { content: text } }] }) + "\n\n"));
              } catch { /* Ignore an incomplete trailing event. */ }
            }
          }
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        }
      } catch (error) { controller.error(error); }
    },
    cancel() { reader.cancel(); },
  });
}

export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    const provider = String(b.provider || "");
    if (!(provider in endpoints)) return NextResponse.json({ error: "Unsupported provider." }, { status: 400 });
    const format = String(b.apiFormat || "openai-chat-completions") as ApiFormat;
    if (!["openai-chat-completions", "anthropic-messages", "gemini-generate-content"].includes(format)) {
      return NextResponse.json({ error: "Unsupported API format." }, { status: 400 });
    }
    if (provider === "anthropic" && format !== "anthropic-messages") return NextResponse.json({ error: "Anthropic requires the Messages API format." }, { status: 400 });
    if (provider === "google" && format !== "gemini-generate-content") return NextResponse.json({ error: "Google requires the Gemini Generate Content API format." }, { status: 400 });
    if (provider === "cloudflare" && !/\/accounts\/[^/]+\/ai\/v1\/?$/.test(String(b.endpoint || ""))) return NextResponse.json({ error: "Cloudflare endpoint must include /accounts/YOUR_ACCOUNT_ID/ai/v1." }, { status: 400 });
    if (["openai", "groq", "deepseek", "openrouter", "ollama", "nvidia", "cloudflare"].includes(provider) && format !== "openai-chat-completions") {
      return NextResponse.json({ error: "This provider is configured for OpenAI-compatible Chat Completions." }, { status: 400 });
    }

    const key = typeof b.apiKey === "string" ? b.apiKey.trim() : "";
    if (provider !== "ollama" && !key) return NextResponse.json({ error: "Add your personal API key in Manage API Keys." }, { status: 400 });
    const model = String(b.model || "").trim();
    if (!model || model.length > 160) return NextResponse.json({ error: "Enter a valid model ID." }, { status: 400 });
    const messages = (Array.isArray(b.messages) ? b.messages.slice(-30) : []) as ChatMessage[];
    if (!messages.length || messages.some((m) =>
      !["user", "assistant", "system"].includes(m.role) ||
      !(typeof m.content === "string" || (Array.isArray(m.content) && m.content.every((p) =>
        p && (p.type === "text" && typeof p.text === "string" ||
        p.type === "image_url" && typeof p.image_url?.url === "string" ||
        p.type === "video_url" && typeof p.video_url?.url === "string" ||
        p.type === "file_data" && typeof p.file_data?.data === "string" && typeof p.file_data?.mime_type === "string")
      )))
    )) return NextResponse.json({ error: "Invalid chat messages." }, { status: 400 });

    const endpoint = safeEndpoint(String(b.endpoint || ""), endpoints[provider], provider === "ollama");
    const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "text/event-stream" };
    let url = "";
    let body: any;

    if (format === "anthropic-messages") {
      headers["x-api-key"] = key;
      headers["anthropic-version"] = "2023-06-01";
      url = endpoint + "/messages";
      body = {
        model, max_tokens: provider === "groq" ? 512 : 2048, stream: true,
        system: messages.filter((m) => m.role === "system").map((m) => typeof m.content === "string" ? m.content : "").join("\n\n"),
        messages: messages.filter((m) => m.role !== "system").map((m) => ({
          role: m.role,
          content: typeof m.content === "string" ? m.content : m.content.map((part) => {
            if (part.type === "text") return { type: "text", text: part.text };
            if (part.type === "image_url") {
              const parsed = dataUrlParts(part.image_url.url);
              return { type: "image", source: { type: "base64", media_type: parsed.mimeType, data: parsed.data } };
            }
            throw new Error("Video input is not wired for the Anthropic Messages adapter yet.");
          })
        })),
      };
    } else if (format === "gemini-generate-content") {
      headers["x-goog-api-key"] = key;
      url = endpoint + "/models/" + encodeURIComponent(model) + ":streamGenerateContent?alt=sse";
      const system = messages.filter((m) => m.role === "system").flatMap((m) => typeof m.content === "string" ? [{ text: m.content }] : toGeminiParts(m.content));
      body = {
        contents: messages.filter((m) => m.role !== "system").map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: toGeminiParts(m.content),
        })),
        ...(system.length ? { systemInstruction: { parts: system } } : {}),
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 2048,
          ...(typeof b.thinking === "boolean" ? { thinkingConfig: b.thinking ? { thinkingLevel: String(b.thinkingLevel || "high").toUpperCase() } : { thinkingLevel: "MINIMAL" } } : {})
        },
      };
    } else {
      if (provider === "openrouter") {
        headers["HTTP-Referer"] = "https://omni-search-nu.vercel.app";
        headers["X-Title"] = "OmniSearch";
      }
      if (key) headers.Authorization = "Bearer " + key;
      url = endpoint + "/chat/completions";
      body = {
        model, messages, stream: true, temperature: 0.4, max_tokens: provider === "groq" ? 512 : 2048,
        ...(typeof b.thinking === "boolean" && provider === "groq" ? { reasoning_effort: b.thinking ? String(b.thinkingLevel || "high") : "none" } : {}),
        ...(typeof b.thinking === "boolean" && provider === "ollama" ? { reasoning_effort: b.thinking ? String(b.thinkingLevel || "high") : "none" } : {}),
        ...(typeof b.thinking === "boolean" && provider === "openrouter" ? { reasoning: b.thinking ? { enabled: true, effort: String(b.thinkingLevel || "high") } : { enabled: false } } : {}),
        ...(b.thinking === true && provider === "deepseek" ? { thinking: { type: "enabled" } } : {}),
      };
    }

    const upstream = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(90000) });
    if (!upstream.ok) return NextResponse.json({ error: "Provider error (" + upstream.status + "): " + (await upstream.text()).slice(0, 800) }, { status: upstream.status });
    if (!upstream.body) return NextResponse.json({ error: "Provider returned no stream." }, { status: 502 });
    const stream = format === "openai-chat-completions" ? upstream.body : normalizedStream(upstream.body, format);
    return new Response(stream, { headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Chat failed." }, { status: 500 });
  }
}
