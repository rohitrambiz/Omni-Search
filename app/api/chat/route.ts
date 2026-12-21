import { NextRequest, NextResponse } from "next/server";

type ApiFormat = "openai-chat-completions" | "anthropic-messages" | "gemini-generate-content";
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
  custom: "",
};

function safeEndpoint(raw: string, fallback: string) {
  let u: URL;
  try { u = new URL(raw || fallback); } catch { throw new Error("Invalid endpoint URL."); }
  if (!["https:", "http:"].includes(u.protocol) || u.username || u.password) throw new Error("Use a valid HTTP(S) endpoint without embedded credentials.");
  const h = u.hostname.toLowerCase();
  if (["localhost", "127.0.0.1", "::1"].includes(h) || h.endsWith(".local") || /^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)) {
    throw new Error("Hosted OmniSearch cannot reach local/private endpoints. Use a public HTTPS endpoint or self-host beside Ollama.");
  }
  return u.toString().replace(/\/$/, "");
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
              text = (data.candidates?.[0]?.content?.parts || []).map((part: any) => part.text || "").join("");
            } else {
              text = data.choices?.[0]?.delta?.content || "";
            }
            if (text) controller.enqueue(encoder.encode("data: " + JSON.stringify({ choices: [{ delta: { content: text } }] }) + "\n\n"));
          } catch {
            // Ignore provider event frames that are not JSON payloads.
          }
        }
        if (done) {
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        }
      } catch (error) {
        controller.error(error);
      }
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
    if (["openai", "groq", "deepseek", "openrouter", "ollama"].includes(provider) && format !== "openai-chat-completions") {
      return NextResponse.json({ error: "This provider is configured for OpenAI-compatible Chat Completions. Use a custom adapter for another format." }, { status: 400 });
    }
    const key = typeof b.apiKey === "string" ? b.apiKey.trim() : "";
    if (provider !== "ollama" && !key) return NextResponse.json({ error: "Add your personal API key in Connections & settings." }, { status: 400 });
    const model = String(b.model || "").trim();
    if (!model || model.length > 160) return NextResponse.json({ error: "Enter a valid model ID." }, { status: 400 });
    const messages = Array.isArray(b.messages) ? b.messages.slice(-30) : [];
    if (!messages.length || messages.some((m: any) => !["user", "assistant", "system"].includes(m.role) || typeof m.content !== "string")) {
      return NextResponse.json({ error: "Invalid messages." }, { status: 400 });
    }
    const endpoint = safeEndpoint(String(b.endpoint || ""), endpoints[provider]);
    const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "text/event-stream" };
    let url = "";
    let body: any;
    if (format === "anthropic-messages") {
      headers["x-api-key"] = key;
      headers["anthropic-version"] = "2023-06-01";
      url = endpoint + "/messages";
      body = {
        model,
        max_tokens: 4096,
        stream: true,
        system: messages.filter((m: any) => m.role === "system").map((m: any) => m.content).join("\n\n"),
        messages: messages.filter((m: any) => m.role !== "system").map((m: any) => ({ role: m.role, content: m.content })),
      };
    } else if (format === "gemini-generate-content") {
      headers["x-goog-api-key"] = key;
      url = endpoint + "/models/" + encodeURIComponent(model) + ":streamGenerateContent?alt=sse";
      body = {
        contents: messages.filter((m: any) => m.role !== "system").map((m: any) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
        ...(messages.some((m: any) => m.role === "system") ? { systemInstruction: { parts: [{ text: messages.filter((m: any) => m.role === "system").map((m: any) => m.content).join("\n\n") }] } } : {}),
        generationConfig: { temperature: 0.4 },
      };
    } else {
      if (provider === "openrouter") {
        headers["HTTP-Referer"] = "https://omni-search-nu.vercel.app";
        headers["X-Title"] = "OmniSearch";
      }
      if (key) headers.Authorization = "Bearer " + key;
      url = endpoint + "/chat/completions";
      body = { model, messages, stream: true, temperature: 0.4 };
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
