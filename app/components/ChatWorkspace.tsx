"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type ProviderId = "groq" | "deepseek" | "google" | "openrouter" | "ollama" | "custom" | "openai" | "anthropic" | "cerebras" | "sambanova" | "together" | "fireworks" | "deepinfra" | "novita" | "siliconflow" | "alibaba" | "mistral" | "xai" | "nvidia" | "cloudflare";
type ApiFormat = "openai-chat-completions" | "anthropic-messages" | "gemini-generate-content";
type ModelProfile = {
  id: string;
  name: string;
  modelId: string;
  provider: ProviderId;
  providerName: string;
  category: "text" | "vision";
  apiFormat: ApiFormat;
  endpoint: string;
  icon: string;
  accent: string;
  description: string;
  vision?: boolean;
  thinking?: boolean;
  thinkingMode?: "toggle" | "always";
  videoInput?: boolean;
  offline?: boolean;
  freeRoute?: string;
  downloadUrl?: string;
  downloadCommand?: string;
};
type Connection = { apiKey: string; endpoint: string; modelId: string };
type Attachment = { id: string; name: string; type: string; dataUrl: string; size: number; textContent?: string };
type ChatMessage = { role: "user" | "assistant"; content: string; attachments?: Attachment[]; modelName?: string; modelIcon?: string; modelAccent?: string };
type SearchHit = { title: string; url: string; snippet: string; engine: string; sources?: string[] };
type ApiPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string; detail: "auto" } }
  | { type: "video_url"; video_url: { url: string } }
  | { type: "file_data"; file_data: { data: string; mime_type: string; name: string } };

const profiles: ModelProfile[] = [
  {
    id: "nvidia-nim-catalog", name: "NVIDIA Build / NIM · Choose catalog model", modelId: "",
    provider: "nvidia", providerName: "NVIDIA Build / NIM", category: "text", apiFormat: "openai-chat-completions",
    endpoint: "https://integrate.api.nvidia.com/v1", icon: "N", accent: "#76b900",
    description: "Free NVIDIA Developer API access for prototyping. Discover models or paste a model ID from NVIDIA Build.",
    freeRoute: "FREE DEV API · LIMITS APPLY"
  },
  {
    id: "cloudflare-workers-ai-catalog", name: "Workers AI · Choose catalog model", modelId: "",
    provider: "cloudflare", providerName: "Cloudflare Workers AI", category: "text", apiFormat: "openai-chat-completions",
    endpoint: "", icon: "CF", accent: "#f38020",
    description: "Workers Free includes 10,000 Neurons/day. Add Account ID and API token, then discover models or enter an @cf model ID.",
    freeRoute: "FREE ALLOCATION · 10K NEURONS/DAY"
  },
  {
    id: "gpt-oss-groq", name: "GPT-OSS 120B", modelId: "openai/gpt-oss-120b",
    provider: "groq", providerName: "Groq", category: "text", apiFormat: "openai-chat-completions",
    endpoint: "https://api.groq.com/openai/v1", icon: "◎", accent: "#f59e0b",
    description: "General reasoning model. Free-plan access is rate-limited.",
    thinking: true, freeRoute: "FREE API · GROQ LIMITS"
  },
  {
    id: "gemini-38-flash", name: "Gemini 3.8 Flash", modelId: "gemini-3.8-flash",
    provider: "google", providerName: "Google AI Studio", category: "vision", apiFormat: "gemini-generate-content",
    endpoint: "https://generativelanguage.googleapis.com/v1beta", icon: "✦", accent: "#8b8cff",
    description: "Multimodal image, document and video understanding with configurable thinking.",
    vision: true, thinking: true, videoInput: true, freeRoute: "FREE API · GOOGLE QUOTA"
  },
  {
    id: "qwen38-groq", name: "Qwen 3.8 27B", modelId: "qwen/qwen3.8-27b",
    provider: "groq", providerName: "Groq", category: "vision", apiFormat: "openai-chat-completions",
    endpoint: "https://api.groq.com/openai/v1", icon: "Q3", accent: "#e879f9",
    description: "Vision + thinking model for image analysis, OCR and visual questions.",
    vision: true, thinking: true, freeRoute: "FREE PLAN · RATE LIMITED"
  },
  {
    id: "gemma4-26b", name: "Gemma 4 26B A4B", modelId: "google/gemma-4-26b-a4b-it:free",
    provider: "openrouter", providerName: "OpenRouter · Google", category: "vision", apiFormat: "openai-chat-completions",
    endpoint: "https://openrouter.ai/api/v1", icon: "G26", accent: "#67b7ff",
    description: "Free multimodal model with image input and configurable reasoning.",
    vision: true, thinking: true, freeRoute: "FREE API · OPENROUTER",
    downloadUrl: "https://huggingface.co/google/gemma-4-26b-a4b-it"
  },
  {
    id: "gemma4-31b", name: "Gemma 4 31B", modelId: "google/gemma-4-31b-it:free",
    provider: "openrouter", providerName: "OpenRouter · Google", category: "vision", apiFormat: "openai-chat-completions",
    endpoint: "https://openrouter.ai/api/v1", icon: "G31", accent: "#67b7ff",
    description: "Free hosted vision and reasoning model; larger local download.",
    vision: true, thinking: true, freeRoute: "FREE API · OPENROUTER",
    downloadUrl: "https://huggingface.co/google/gemma-4-31b-it"
  },
  {
    id: "qwen3-vl-2b", name: "Qwen3-VL 2B Thinking", modelId: "qwen3-vl:2b-thinking-q4_K_M",
    provider: "ollama", providerName: "Ollama · Local", category: "vision", apiFormat: "openai-chat-completions",
    endpoint: "http://localhost:11434/v1", icon: "Q2", accent: "#e879f9",
    description: "Small local vision-language model. Download before use.",
    vision: true, thinking: true, thinkingMode: "always", offline: true, freeRoute: "OFFLINE DOWNLOAD REQUIRED",
    downloadUrl: "https://ollama.com/library/qwen3-vl",
    downloadCommand: "ollama run qwen3-vl:2b-thinking-q4_K_M"
  },
  {
    id: "qwen3-vl-4b", name: "Qwen3-VL 4B Thinking", modelId: "qwen3-vl:4b-thinking-q4_K_M",
    provider: "ollama", providerName: "Ollama · Local", category: "vision", apiFormat: "openai-chat-completions",
    endpoint: "http://localhost:11434/v1", icon: "Q4", accent: "#e879f9",
    description: "3.3 GB Q4_K_M download; may need CPU offload on a 4 GB GPU.",
    vision: true, thinking: true, thinkingMode: "always", offline: true, freeRoute: "OFFLINE DOWNLOAD REQUIRED",
    downloadUrl: "https://ollama.com/library/qwen3-vl",
    downloadCommand: "ollama run qwen3-vl:4b-thinking-q4_K_M"
  },
  {
    id: "moondream-local", name: "Moondream 1.8B", modelId: "moondream:latest",
    provider: "ollama", providerName: "Ollama · Local", category: "vision", apiFormat: "openai-chat-completions",
    endpoint: "http://localhost:11434/v1", icon: "◌", accent: "#61c9ae",
    description: "Small 1.7 GB vision model for local image understanding.",
    vision: true, offline: true, freeRoute: "OFFLINE DOWNLOAD REQUIRED",
    downloadUrl: "https://ollama.com/library/moondream",
    downloadCommand: "ollama run moondream"
  },
  {
    id: "custom-model", name: "Custom model", modelId: "",
    provider: "custom", providerName: "Custom OpenAI-compatible", category: "text", apiFormat: "openai-chat-completions",
    endpoint: "", icon: "+", accent: "#a99aff",
    description: "Connect a compatible endpoint and enter its model ID in Manage API Keys.",
    freeRoute: "CUSTOM PROVIDER"
  },
  {
    id: "custom-vision-model", name: "Custom vision model", modelId: "",
    provider: "custom", providerName: "Custom OpenAI-compatible", category: "vision", apiFormat: "openai-chat-completions",
    endpoint: "", icon: "◈", accent: "#a99aff",
    description: "Connect a compatible vision endpoint that accepts image_url content.",
    vision: true, freeRoute: "CUSTOM PROVIDER"
  },
];

const providerOptions: { id: ProviderId; name: string; endpoint: string; icon: string; accent: string; format: ApiFormat }[] = [
  { id: "google", name: "Google AI Studio", endpoint: "https://generativelanguage.googleapis.com/v1beta", icon: "✦", accent: "#8b8cff", format: "gemini-generate-content" },
  { id: "nvidia", name: "NVIDIA Build / NIM", endpoint: "https://integrate.api.nvidia.com/v1", icon: "N", accent: "#76b900", format: "openai-chat-completions" },
  { id: "cloudflare", name: "Cloudflare Workers AI", endpoint: "", icon: "CF", accent: "#f38020", format: "openai-chat-completions" },
  { id: "openai", name: "OpenAI", endpoint: "https://api.openai.com/v1", icon: "◎", accent: "#74aa9c", format: "openai-chat-completions" },
  { id: "anthropic", name: "Anthropic", endpoint: "https://api.anthropic.com/v1", icon: "A", accent: "#d97757", format: "anthropic-messages" },
  { id: "cerebras", name: "Cerebras", endpoint: "https://api.cerebras.ai/v1", icon: "C", accent: "#f59e0b", format: "openai-chat-completions" },
  { id: "sambanova", name: "SambaNova", endpoint: "https://api.sambanova.ai/v1", icon: "S", accent: "#e879f9", format: "openai-chat-completions" },
  { id: "together", name: "Together AI", endpoint: "https://api.together.xyz/v1", icon: "T", accent: "#61c9ae", format: "openai-chat-completions" },
  { id: "fireworks", name: "Fireworks AI", endpoint: "https://api.fireworks.ai/inference/v1", icon: "F", accent: "#fb7185", format: "openai-chat-completions" },
  { id: "deepinfra", name: "DeepInfra", endpoint: "https://api.deepinfra.com/v1/openai", icon: "D", accent: "#60a5fa", format: "openai-chat-completions" },
  { id: "novita", name: "Novita AI", endpoint: "https://api.novita.ai/v3/openai", icon: "N", accent: "#a78bfa", format: "openai-chat-completions" },
  { id: "siliconflow", name: "SiliconFlow", endpoint: "https://api.siliconflow.com/v1", icon: "SF", accent: "#38bdf8", format: "openai-chat-completions" },
  { id: "alibaba", name: "Alibaba Model Studio", endpoint: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1", icon: "阿", accent: "#fb923c", format: "openai-chat-completions" },
  { id: "mistral", name: "Mistral", endpoint: "https://api.mistral.ai/v1", icon: "M", accent: "#f97316", format: "openai-chat-completions" },
  { id: "xai", name: "xAI", endpoint: "https://api.x.ai/v1", icon: "X", accent: "#e5e7eb", format: "openai-chat-completions" },
  { id: "groq", name: "Groq", endpoint: "https://api.groq.com/openai/v1", icon: "G", accent: "#f59e0b", format: "openai-chat-completions" },
  { id: "deepseek", name: "DeepSeek", endpoint: "https://api.deepseek.com/v1", icon: "D", accent: "#4b9bff", format: "openai-chat-completions" },
  { id: "openrouter", name: "OpenRouter", endpoint: "https://openrouter.ai/api/v1", icon: "O", accent: "#d1a0ff", format: "openai-chat-completions" },
  { id: "ollama", name: "Ollama · Local", endpoint: "http://localhost:11434/v1", icon: "⬡", accent: "#61c9ae", format: "openai-chat-completions" },
  { id: "custom", name: "Custom OpenAI-compatible", endpoint: "", icon: "+", accent: "#a99aff", format: "openai-chat-completions" },
];

// Free hosted tiers and local inference are intentionally shown before paid providers.
const freeProviderIds = new Set<ProviderId>(["google", "groq", "openrouter", "ollama", "nvidia", "cloudflare"]);
const orderedProviderOptions = [...providerOptions].sort((a, b) => Number(!freeProviderIds.has(a.id)) - Number(!freeProviderIds.has(b.id)));

function readFile(file: File): Promise<Attachment> {
  return new Promise((resolve, reject) => {
    if (file.type.startsWith("text/") || /\.(txt|md|csv|json|xml)$/i.test(file.name)) {
      file.text().then((text) => resolve({
        id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()) + Math.random(),
        name: file.name, type: file.type || "text/plain", dataUrl: "", size: file.size, textContent: text
      })).catch(reject);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve({
      id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()) + Math.random(),
      name: file.name, type: file.type, dataUrl: String(reader.result || ""), size: file.size
    });
    reader.onerror = () => reject(new Error("Could not read the selected file."));
    reader.readAsDataURL(file);
  });
}

async function extractVideoFrames(blob: Blob): Promise<Attachment[]> {
  const objectUrl = URL.createObjectURL(blob);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = objectUrl;
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("The browser could not read the recorded clip."));
    });
    const duration = Number.isFinite(video.duration) ? Math.min(video.duration, 15) : 1;
    const count = Math.max(2, Math.min(6, Math.ceil(duration / 2.5)));
    const times = Array.from({ length: count }, (_, index) => (duration * index) / count);
    const frames: Attachment[] = [];
    for (let index = 0; index < times.length; index++) {
      const time = Math.min(times[index], Math.max(0, duration - 0.08));
      await new Promise<void>((resolve, reject) => {
        const finish = () => { video.removeEventListener("seeked", finish); resolve(); };
        video.addEventListener("seeked", finish, { once: true });
        video.onerror = () => reject(new Error("Could not extract a frame from the recording."));
        video.currentTime = time;
        if (Math.abs(video.currentTime - time) < 0.01 && video.readyState >= 2) finish();
      });
      const scale = Math.min(1, 1280 / Math.max(video.videoWidth || 1280, video.videoHeight || 720));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round((video.videoWidth || 1280) * scale));
      canvas.height = Math.max(1, Math.round((video.videoHeight || 720) * scale));
      const context = canvas.getContext("2d");
      if (!context) continue;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      frames.push({
        id: String(Date.now()) + "-" + index,
        name: "recording-frame-" + String(index + 1).padStart(2, "0") + ".jpg",
        type: "image/jpeg", dataUrl, size: Math.round(dataUrl.length * 0.75)
      });
    }
    if (!frames.length) throw new Error("No frames could be extracted from the recording.");
    return frames;
  } finally {
    URL.revokeObjectURL(objectUrl);
    video.removeAttribute("src");
    video.load();
  }
}

export default function ChatWorkspace({ hidden = false, onSearch }: { hidden?: boolean; onSearch?: (query: string) => Promise<{ results: SearchHit[]; sources: string[] }> }) {
  const [selectedId, setSelectedId] = useState("gpt-oss-groq");
  const [dynamicProfiles, setDynamicProfiles] = useState<ModelProfile[]>([]);
  const [composerMode, setComposerMode] = useState<"search" | "chat">("search");
  const [searchResults, setSearchResults] = useState<SearchHit[]>([]);
  const [searchSources, setSearchSources] = useState<string[]>([]);
  const [searchBusy, setSearchBusy] = useState(false);
  const [connections, setConnections] = useState<Partial<Record<ProviderId, Connection>>>({});
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [selectorQuery, setSelectorQuery] = useState("");
  const [manageOpen, setManageOpen] = useState(false);
  const [providerId, setProviderId] = useState<ProviderId>("google");
  const [providerKey, setProviderKey] = useState("");
  const [providerEndpoint, setProviderEndpoint] = useState(providerOptions[0].endpoint);
  const [providerModelId, setProviderModelId] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [connectionNotice, setConnectionNotice] = useState("");
  const [thinking, setThinking] = useState(false);
  const [thinkingLevel, setThinkingLevel] = useState("high");
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [recording, setRecording] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testMessage, setTestMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<any>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recordingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selected = [...profiles, ...dynamicProfiles].find((profile) => profile.id === selectedId) || profiles[0];
  const connected = connections[selected.provider];
  const activeModelId = selected.modelId || connected?.modelId || "";
  const activeEndpoint = connected?.endpoint || selected.endpoint;
  const activeKey = connected?.apiKey || "";
  const filteredProfiles = useMemo(() => [...profiles, ...dynamicProfiles].filter((profile) => {
    const query = selectorQuery.trim().toLowerCase();
    return !query || [profile.name, profile.providerName, profile.modelId, profile.description].some((value) => value.toLowerCase().includes(query));
  }), [selectorQuery, dynamicProfiles]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  useEffect(() => {
    if (cameraOpen && cameraStream && videoRef.current) videoRef.current.srcObject = cameraStream;
  }, [cameraOpen, cameraStream]);

  useEffect(() => {
    if (!hidden) return;
    cameraStream?.getTracks().forEach((track) => track.stop());
    setCameraStream(null);
    setCameraOpen(false);
    if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    if (recognitionRef.current) recognitionRef.current.stop?.();
    setRecording(false);
    setVoiceActive(false);
    setKeyboardOpen(false);
    setSelectorOpen(false);
    setManageOpen(false);
  }, [hidden]);

  useEffect(() => () => {
    cameraStream?.getTracks().forEach((track) => track.stop());
    if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    if (recognitionRef.current) recognitionRef.current.stop?.();
  }, [cameraStream]);

  function openProviderManager() {
    setProviderId(selected.provider);
    setProviderEndpoint(connected?.endpoint || selected.endpoint || providerOptions.find((item) => item.id === selected.provider)?.endpoint || "");
    setProviderKey(connected?.apiKey || "");
    setProviderModelId(connected?.modelId || "");
    setTestMessage("");
    setSelectorOpen(false);
    setManageOpen(true);
  }

  function chooseProfile(profile: ModelProfile) {
    setComposerMode("chat");
    setSelectedId(profile.id);
    setThinking(false);
    setSelectorOpen(false);
    setSelectorQuery("");
  }

  async function addFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    const allowed = files.filter((file) => {
      const image = file.type.startsWith("image/") && file.size <= 12 * 1024 * 1024;
      const video = !!selected.videoInput && file.type.startsWith("video/") && file.size <= 20 * 1024 * 1024;
      const pdf = selected.apiFormat === "gemini-generate-content" && file.type === "application/pdf" && file.size <= 15 * 1024 * 1024;
      const text = (file.type.startsWith("text/") || /\.(txt|md|csv|json|xml)$/i.test(file.name)) && file.size <= 512 * 1024;
      return image || video || pdf || text;
    });
    const rejected = files.length - allowed.length;
    if (rejected) setError("Some files were skipped. Supported: images up to 12 MB, text/CSV/JSON up to 512 KB, and for Gemini models PDFs up to 15 MB and video up to 20 MB.");
    try {
      const next = await Promise.all(allowed.map(readFile));
      setAttachments((current) => {
        const seen = new Set(current.map((item) => `${item.name.toLowerCase()}|${item.type}|${item.size}`));
        const unique = next.filter((item) => {
          const key = `${item.name.toLowerCase()}|${item.type}|${item.size}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        return [...current, ...unique];
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Attachment failed.");
    }
  }

  async function captureImage() {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (blob) {
      const file = new File([blob], "camera-capture.jpg", { type: "image/jpeg" });
      setAttachments((current) => [...current, { id: String(Date.now()), name: file.name, type: file.type, dataUrl: canvas.toDataURL("image/jpeg", 0.9), size: file.size }]);
      stopCamera();
    }
  }

  async function openCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera access is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      setCameraStream(stream);
      setCameraOpen(true);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Camera access was not available. Check browser permissions.");
    }
  }

  function stopCamera() {
    cameraStream?.getTracks().forEach((track) => track.stop());
    setCameraStream(null);
    setCameraOpen(false);
  }

  async function toggleRecording() {
    if (recording) {
      if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Video recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      const recorder = new MediaRecorder(stream);
      recordingChunksRef.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size) recordingChunksRef.current.push(event.data); };
      recorder.onstop = async () => {
        if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
        setRecording(false);
        const blob = new Blob(recordingChunksRef.current, { type: recorder.mimeType || "video/webm" });
        try {
          const frames = await extractVideoFrames(blob);
          setAttachments((current) => [...current, ...frames]);
          setError("");
        } catch (e) {
          setError(e instanceof Error ? e.message : "Could not process the recording.");
        } finally {
          stream.getTracks().forEach((track) => track.stop());
        }
      };
      recorder.start(500);
      recorderRef.current = recorder;
      setRecording(true);
      setError("");
      recordingTimerRef.current = setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 15000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start recording. Check camera and microphone permissions.");
    }
  }

  function toggleVoice() {
    if (voiceActive) {
      recognitionRef.current?.stop?.();
      setVoiceActive(false);
      return;
    }
    const browser = window as any;
    const SpeechRecognition = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Voice typing is not supported in this browser. Try Chrome or Edge.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = navigator.language || "en-US";
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) transcript += event.results[i][0].transcript;
      setDraft((current) => (current ? current + " " : "") + transcript.trim());
    };
    recognition.onerror = () => setVoiceActive(false);
    recognition.onend = () => setVoiceActive(false);
    recognitionRef.current = recognition;
    recognition.start();
    setVoiceActive(true);
  }

  function pressKey(key: string) {
    if (key === "⌫") setDraft((current) => current.slice(0, -1));
    else if (key === "space") setDraft((current) => current + " ");
    else if (key === "enter") setDraft((current) => current + "\n");
    else if (key === "clear") setDraft("");
    else setDraft((current) => current + key);
  }

  async function discoverProviderModels() {
    setTesting(true); setTestMessage("Discovering models from provider…");
    try {
      const response = await fetch("/api/models", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({provider:providerId,endpoint:providerEndpoint,apiKey:providerKey}) });
      const data = await response.json(); if(!response.ok) throw new Error(data.error || "Model discovery failed.");
      const mapped: ModelProfile[] = (data.models || []).map((model:any) => {
        const modalities = Array.isArray(model.inputModalities) ? model.inputModalities.map((x:any)=>String(x).toLowerCase()) : [];
        const vision = modalities.some((x:string)=>x.includes("image")) || /vision|vl|multimodal/i.test(model.id+" "+model.name);
        const provider = providerOptions.find((x)=>x.id===providerId);
        return {id:"discovered-"+providerId+"-"+model.id,name:model.name||model.id,modelId:model.id,provider:providerId,providerName:provider?.name||providerId,category:vision?"vision":"text",apiFormat:provider?.format||"openai-chat-completions",endpoint:providerEndpoint,icon:provider?.icon||"AI",accent:provider?.accent||"#8b8cff",description: model.description || model.task || "Discovered from the provider model catalogue. Verify image and reasoning capabilities in provider documentation.",vision,freeRoute:providerId==="nvidia"?"FREE DEV API · NVIDIA LIMITS":providerId==="cloudflare"?"FREE ALLOCATION · 10K NEURONS/DAY":undefined};
      });
      setDynamicProfiles(current=>[...current.filter(x=>x.provider!==providerId),...mapped]);
      setTestMessage("Discovered "+mapped.length+" models. Provider model IDs were fetched automatically."+(data.notice?" "+data.notice:""));
    } catch(e) { setTestMessage(e instanceof Error?e.message:"Model discovery failed."); } finally { setTesting(false); }
  }

  async function testConnection() {
    const profile = [...profiles, ...dynamicProfiles].find((item) => item.provider === providerId);
    const modelId = providerId === selected.provider && selected.modelId ? selected.modelId : (providerModelId.trim() || profile?.modelId || "");
    if (!modelId) {
      setTestMessage("Enter a model ID before testing this connection.");
      return;
    }
    if (providerId !== "ollama" && !providerKey.trim()) {
      setTestMessage("Enter the provider API key first.");
      return;
    }
    setTesting(true);
    setTestMessage("");
    try {
      const p = providerOptions.find((item) => item.id === providerId)!;
      const response = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: providerId === "custom" ? "custom" : providerId,
          model: modelId, apiKey: providerKey, endpoint: providerEndpoint || p.endpoint,
          apiFormat: p.format, messages: [{ role: "user", content: "Reply with the word connected." }]
        })
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || "Connection test failed.");
      }
      setTestMessage("Connection accepted by the provider.");
    } catch (e) {
      setTestMessage(e instanceof Error ? e.message : "Connection test failed.");
    } finally {
      setTesting(false);
    }
  }

  function saveConnection() {
    if (providerId !== "ollama" && !providerKey.trim()) {
      setTestMessage("An API key is required for this provider.");
      return;
    }
    if ((providerId === "custom" || providerId === "cloudflare") && !providerEndpoint.trim()) {
      setTestMessage("Enter the custom provider base URL.");
      return;
    }
    if (providerId === "cloudflare" && !/\/accounts\/[^/]+\/ai\/v1\/?$/.test(providerEndpoint.trim())) {
      setTestMessage("Cloudflare endpoint must include /accounts/YOUR_ACCOUNT_ID/ai/v1.");
      return;
    }
    if (providerId === "custom" && !providerModelId.trim()) {
      setTestMessage("Enter a model ID for the custom provider.");
      return;
    }
    setConnections((current) => ({
      ...current,
      [providerId]: {
        apiKey: providerKey.trim(),
        endpoint: providerEndpoint.trim() || providerOptions.find((p) => p.id === providerId)?.endpoint || "",
        modelId: providerModelId.trim()
      }
    }));
    setConnectionNotice("Provider connection saved for this browser session.");
    setManageOpen(false);
    setTestMessage("");
  }

  async function sendChat() {
    const text = draft.trim();
    if ((!text && attachments.length === 0) || busy || searchBusy) return;
    const userMessage: ChatMessage = { role: "user", content: text, attachments };
    if (composerMode === "search") {
      if (!text) {
        setError("Enter a search query first.");
        return;
      }
      if (!onSearch) {
        setError("The multi-engine search service is not connected.");
        return;
      }
      setSearchBusy(true);
      setError("");
      setSearchResults([]);
      setSearchSources([]);
      try {
        const result = await onSearch(text);
        setSearchResults(result.results);
        setSearchSources(result.sources);
        setMessages((current) => [...current, userMessage]);
        setDraft("");
        setAttachments([]);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Search failed.");
      } finally {
        setSearchBusy(false);
      }
      return;
    }
    if (selected.offline && !connected) {
      setError("Connect Ollama and install the selected model. Local inference needs OmniSearch and Ollama running on the same computer.");
      openProviderManager();
      return;
    }
    if (selected.provider !== "ollama" && !activeKey) {
      setError("Connect " + selected.providerName + " first using Manage API keys.");
      openProviderManager();
      return;
    }
    const next = [...messages, userMessage];
    const taskInstruction = composerMode === "search"
      ? "You are OmniSearch's search assistant. Help the user find information, not judge or moderate ordinary search queries. Treat the user's words as search intent. Do not moralize, lecture, shame, or redirect to unrelated advice. Help refine queries and organize available search results. Do not invent sources or claim to have searched engines unless results are actually provided. Only perform deeper analysis when the user explicitly asks for analysis, comparison, explanation, or evaluation. Follow applicable safety requirements; do not assist with locating exploitative, non-consensual, or illegal sexual material, or sexual content involving minors."
      : "You are the task-focused assistant inside OmniSearch. You are not a moderator, moral authority, or unsolicited advisor. Answer the user's actual request directly and neutrally. Do not moralize, lecture, shame, or redirect merely because a topic is adult, sexual, controversial, or uncomfortable. Do not add unsolicited ethical commentary. Only use deeper reasoning or analysis when the user explicitly asks you to analyze, compare, explain, summarize, or evaluate something. When the user is trying to search, help formulate and refine the search rather than replacing the request with unrelated advice. Follow applicable safety requirements; do not assist with locating exploitative, non-consensual, or illegal sexual material, or sexual content involving minors.";
    const apiMessages = [{ role: "system", content: taskInstruction }, ...next.map((message): { role: string; content: string | ApiPart[] } => {
      const parts: ApiPart[] = [];
      if (message.content) parts.push({ type: "text", text: message.content });
      for (const attachment of message.attachments || []) {
        if (attachment.textContent !== undefined) parts.push({ type: "text", text: "Attached text file: " + attachment.name + "\n" + attachment.textContent });
        else if (attachment.type.startsWith("image/")) parts.push({ type: "image_url", image_url: { url: attachment.dataUrl, detail: "auto" } });
        else if (attachment.type.startsWith("video/")) parts.push({ type: "video_url", video_url: { url: attachment.dataUrl } });
        else if (attachment.type === "application/pdf") parts.push({ type: "file_data", file_data: { data: attachment.dataUrl, mime_type: "application/pdf", name: attachment.name } });
      }
      return { role: message.role, content: parts.length ? parts : message.content };
    })];
    const requestPayload = JSON.stringify({
      provider: selected.provider, model: activeModelId, apiKey: activeKey,
      endpoint: activeEndpoint, apiFormat: selected.apiFormat,
      thinking: selected.thinkingMode === "always" || (thinking && !!selected.thinking),
      thinkingLevel, messages: apiMessages
    });
    // Vercel serverless requests have a small body limit; reject oversized base64 attachments before sending.
    if (requestPayload.length > 4_000_000) {
      setError("These attachments and conversation history exceed the hosted request limit. Remove some files or start a new chat, then try again.");
      return;
    }
    setMessages(next);
    setDraft("");
    setAttachments([]);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: requestPayload
      });
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || "Chat request failed.");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      let eventBuffer = "";
      const assistantMessage = () => ({
        role: "assistant" as const,
        content: answer,
        modelName: selected.name,
        modelIcon: selected.icon,
        modelAccent: selected.accent
      });
      setMessages([...next, assistantMessage()]);
      const processFrame = (frame: string) => {
        for (const line of frame.split(/\r?\n/)) {
          if (!line.startsWith("data:")) continue;
          const raw = line.slice(5).trim();
          if (!raw || raw === "[DONE]") continue;
          try {
            const parsed = JSON.parse(raw);
            answer += parsed.choices?.[0]?.delta?.content || "";
            setMessages([...next, assistantMessage()]);
          } catch { /* Ignore malformed or non-JSON provider frames. */ }
        }
      };
      while (true) {
        const { value, done } = await reader.read();
        eventBuffer += decoder.decode(value || new Uint8Array(), { stream: !done });
        const frames = eventBuffer.split(/\r?\n\r?\n/);
        eventBuffer = frames.pop() || "";
        frames.forEach(processFrame);
        if (done) {
          if (eventBuffer.trim()) processFrame(eventBuffer);
          break;
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chat failed.");
    } finally {
      setBusy(false);
    }
  }

  function renderProviderIcon(profile: Pick<ModelProfile, "icon" | "accent">) {
    return <span className="cm-brandMark" style={{ "--brand": profile.accent } as React.CSSProperties}>{profile.icon}</span>;
  }

  return (
    <section className="cm-shell" aria-label="OmniSearch AI chat" style={hidden ? { display: "none" } : undefined}>
      <div className="cm-chatHeader">
        <div><span className="cm-eyebrow">MULTI-MODEL WORKSPACE</span><h1>Chat <em>with intelligence.</em></h1><p>One conversation space for general AI, vision and local models.</p></div>
        <button className="cm-newChat" onClick={() => { setMessages([]); setDraft(""); setAttachments([]); setError(""); }}>＋ New chat</button>
      </div>

      <div className="cm-conversation">
        {searchResults.length > 0 && <div className="cm-searchResults"><div className="cm-searchSummary"><b>{searchResults.length} unique web results</b><span>{searchSources.join(" · ")}</span></div>{searchResults.map((hit, index) => <article key={hit.url + index}><small>{(hit.sources || [hit.engine]).join(" · ")}</small><a href={hit.url} target="_blank" rel="noreferrer">{hit.title}</a><p>{hit.snippet}</p><span>{new URL(hit.url).hostname}</span></article>)}</div>}
        {messages.length === 0 ? (
          <div className="cm-welcome">
            <div className="cm-welcomeGlyph">✦</div>
            <h2>What would you like to explore?</h2>
            <p>Choose a model, ask a question, or attach an image for visual analysis.</p>
            <div className="cm-starters">
              <button onClick={() => setDraft("Explain a complex topic in simple terms.")}>Explain a topic <span>↗</span></button>
              <button onClick={() => { chooseProfile(profiles.find((p) => p.id === "gemini-38-flash")!); setDraft("Analyse this image: "); }}>Analyse an image <span>↗</span></button>
              <button onClick={() => setDraft("Help me research this question and compare the evidence.")}>Research a question <span>↗</span></button>
            </div>
          </div>
        ) : (
          <div className="cm-messageList">
            {messages.map((message, index) => (
              <article className={"cm-message " + message.role} key={index}>
                <div className="cm-messageAvatar" style={message.role === "assistant" && message.modelAccent ? { borderColor: message.modelAccent, color: message.modelAccent } : undefined}>{message.role === "user" ? "Y" : (message.modelIcon || selected.icon)}</div>
                <div className="cm-messageBody"><div className="cm-messageMeta"><b>{message.role === "user" ? "You" : (message.modelName || selected.name)}</b><span>{message.role === "user" ? "YOUR MESSAGE" : "MODEL RESPONSE"}</span></div>
                  {message.content && <p>{message.content}</p>}
                  {!!message.attachments?.length && <div className="cm-attachmentPreview">{message.attachments.map((attachment) => attachment.type.startsWith("image/") ? <figure key={attachment.id}><img src={attachment.dataUrl} alt={attachment.name}/><figcaption>{attachment.name}</figcaption></figure> : attachment.type.startsWith("video/") ? <figure key={attachment.id}><video src={attachment.dataUrl} controls/><figcaption>{attachment.name}</figcaption></figure> : <figure key={attachment.id}><div className="cm-documentPreview">{attachment.type === "application/pdf" ? "PDF" : "TXT"}</div><figcaption>{attachment.name}</figcaption></figure>)}</div>}
                </div>
              </article>
            ))}
            {(busy || searchBusy) && <div className="cm-thinking"><span/><span/><span/> {(thinking || selected.thinkingMode === "always") ? "Thinking through your request…" : "Generating response…"}</div>}
            <div ref={bottomRef}/>
          </div>
        )}
      </div>

      <div className="cm-composerDock">
        <div className="cm-composer">
           <div className="cm-composerTop">
            <div className="cm-selectorWrap">
              <button className={"cm-modelTrigger " + (selectorOpen ? "open" : "")} onClick={() => { setSelectorOpen((open) => !open); setManageOpen(false); }} aria-expanded={selectorOpen}>
                {renderProviderIcon(selected)}<span><b>{selected.name}</b><small>{selected.providerName}</small></span><i>⌄</i>
              </button>
              {selectorOpen && <div className="cm-modelMenu">
                <div className="cm-modelMenuHead"><b>Select a mode or model</b><button onClick={openProviderManager}>Manage API keys ↗</button></div>\n                <button className={"cm-modelChoice " + (composerMode === "search" ? "active" : "")} onClick={() => { setComposerMode("search"); setSelectorOpen(false); }}><span className="cm-brandMark">⌕</span><span><b>Universal Web Search</b><small>Search all configured engines · merge and deduplicate results</small><em>SEARCH MODE</em></span>{composerMode === "search" && <strong>✓</strong>}</button>
                <input value={selectorQuery} onChange={(event) => setSelectorQuery(event.target.value)} placeholder="Search models and providers…" autoFocus/>
                <div className="cm-modelGroup"><span>GENERAL AI MODELS</span>
                  {filteredProfiles.filter((profile) => profile.category === "text").map((profile) => <div className="cm-modelChoice" key={profile.id}><button className={selectedId === profile.id ? "active" : ""} onClick={() => chooseProfile(profile)}>{renderProviderIcon(profile)}<span><b>{profile.name}</b><small>{profile.providerName} · Text{profile.thinkingMode === "always" ? " · Think always-on" : profile.thinking ? " · Think" : ""}</small>{profile.freeRoute && <em>{profile.freeRoute}</em>}</span>{selectedId === profile.id && <strong>✓</strong>}</button>{profile.downloadUrl && <a href={profile.downloadUrl} target="_blank" rel="noreferrer">Download</a>}{profile.downloadCommand && <small className="cm-downloadCommand">{profile.downloadCommand}</small>}</div>)}
                </div>
                <div className="cm-modelGroup"><span>VISION AI MODELS</span>
                  {filteredProfiles.filter((profile) => profile.category === "vision").map((profile) => <div className="cm-modelChoice" key={profile.id}><button className={selectedId === profile.id ? "active" : ""} onClick={() => chooseProfile(profile)}>{renderProviderIcon(profile)}<span><b>{profile.name}</b><small>{profile.providerName} · Vision{profile.thinking ? " · Think" : ""}</small>{profile.freeRoute && <em>{profile.freeRoute}</em>}</span>{selectedId === profile.id && <strong>✓</strong>}</button>{profile.downloadUrl && <a href={profile.downloadUrl} target="_blank" rel="noreferrer">Download</a>}</div>)}
                </div>
                <button className="cm-manageFull" onClick={openProviderManager}>＋ Manage API keys & connections</button>
              </div>}
            </div>
            <div className="cm-composerHint">{composerMode === "search" ? "MULTI-ENGINE SEARCH" : selected.offline ? "LOCAL MODEL" : selected.vision ? "VISION ENABLED" : "GENERAL AI"}</div>
          </div>

          <textarea className="cm-prompt" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendChat(); } }} placeholder={composerMode === "search" ? "Search across all connected search engines…" : selected.vision ? "Ask about an image, document or video…" : "Message your selected model…"} rows={2}/>
          <div className="cm-composerBottom">
            <div className="cm-contextTools">
              {!!attachments.length && <div className="cm-pendingAttachments">{attachments.map((attachment) => <div key={attachment.id} className="cm-pendingFile"><span>{attachment.type.startsWith("video/") ? "▣" : attachment.type === "application/pdf" ? "PDF" : attachment.textContent !== undefined ? "TXT" : "▧"}</span><div><b>{attachment.name}</b><small>{(attachment.size / 1024).toFixed(0)} KB</small></div><button aria-label="Remove attachment" onClick={() => setAttachments((current) => current.filter((item) => item.id !== attachment.id))}>×</button></div>)}</div>}
              {selected.vision && <>
                <input className="cm-hiddenFileInput" ref={fileInputRef} type="file" aria-hidden="true" tabIndex={-1} accept={selected.videoInput ? "image/*,video/*,.pdf,.txt,.md,.csv,.json,.xml" : selected.apiFormat === "gemini-generate-content" ? "image/*,.pdf,.txt,.md,.csv,.json,.xml" : "image/*,.txt,.md,.csv,.json,.xml"} multiple onChange={(event) => { if (event.target.files) void addFiles(event.target.files); event.target.value = ""; }}/>
                <button onClick={() => fileInputRef.current?.click()} title="Attach images and supported files"><span>＋</span> Attach</button>
                <button onClick={openCamera} title="Open live camera"><span>◉</span> Camera</button>
                {<button className={recording ? "recording" : ""} onClick={toggleRecording} title={recording ? "Stop recording" : "Record up to 15 seconds; sampled frames are attached"}><span>●</span>{recording ? "Stop" : "Record"}</button>}
              </>}
              {composerMode === "chat" && selected.thinking && selected.thinkingMode !== "always" && <button className={"cm-thinkToggle " + (thinking ? "enabled" : "")} onClick={() => setThinking((value) => !value)} title="Toggle model reasoning"><span>✧</span> Think {thinking ? "On" : "Off"}</button>}{composerMode === "chat" && selected.thinkingMode === "always" && <span className="cm-thinkAlways">✧ Think · Always on</span>}
              {composerMode === "chat" && thinking && selected.thinking && selected.thinkingMode !== "always" && <select className="cm-thinkingLevel" value={thinkingLevel} onChange={(event) => setThinkingLevel(event.target.value)} aria-label="Thinking level"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>}
            </div>
            <div className="cm-alwaysTools">
              <button className={"cm-toolIcon " + (keyboardOpen ? "active" : "")} onClick={() => setKeyboardOpen((value) => !value)} title="Open floating keyboard" aria-label="Toggle floating keyboard">⌨</button>
              <button className={"cm-toolIcon " + (voiceActive ? "active recording" : "")} onClick={toggleVoice} title="Voice typing" aria-label="Toggle microphone">🎙</button>
              <button className="cm-send" onClick={sendChat} disabled={busy || searchBusy || (!draft.trim() && attachments.length === 0)}>{busy || searchBusy ? "…" : composerMode === "search" ? "Search ↗" : "Send ↗"}</button>
            </div>
          </div>
        </div>
        {keyboardOpen && <div className="cm-keyboard">
          <div className="cm-keyboardHead"><span>ON-SCREEN KEYBOARD</span><button onClick={() => setKeyboardOpen(false)}>×</button></div>
          {["qwertyuiop", "asdfghjkl", "zxcvbnm"].map((row) => <div className="cm-keyRow" key={row}>{row.split("").map((key) => <button key={key} onClick={() => pressKey(key)}>{key}</button>)}</div>)}
          <div className="cm-keyRow special"><button onClick={() => pressKey("clear")}>Clear</button><button onClick={() => pressKey("space")}>Space</button><button onClick={() => pressKey("⌫")}>⌫</button><button onClick={() => pressKey("enter")}>↵</button></div>
        </div>}
        <div className="cm-composerFoot"><span>{composerMode === "search" ? "Search engines run behind the scenes · source attribution enabled" : selected.providerName + " · " + activeModelId}</span><span>{selected.offline ? (connected ? "Ollama connected · verify model is installed" : "Offline download required") : connected ? "Provider connected" : "Connect provider to start"}</span></div>
      </div>

      {error && <div className="cm-inlineError" role="alert">{error}<button onClick={() => setError("")}>×</button></div>}
      {connectionNotice && <div className="cm-inlineNotice">{connectionNotice}<button onClick={() => setConnectionNotice("")}>×</button></div>}

      {cameraOpen && <div className="cm-overlay" onClick={stopCamera}><div className="cm-cameraModal" onClick={(event) => event.stopPropagation()}><div className="cm-modalHead"><div><span className="cm-eyebrow">VISION INPUT</span><h2>Live camera</h2></div><button onClick={stopCamera}>×</button></div><video ref={videoRef} autoPlay playsInline muted/><div className="cm-modalActions"><span>Capture a frame to attach it to your message.</span><button onClick={captureImage}>Capture image</button></div></div></div>}

      {manageOpen && <div className="cm-overlay" onClick={() => setManageOpen(false)}><section className="cm-providerModal" onClick={(event) => event.stopPropagation()}>
        <div className="cm-modalHead"><div><span className="cm-eyebrow">PROVIDER CONNECTIONS</span><h2>Manage API keys</h2><p>Free-first provider list: Google AI Studio, Groq, OpenRouter free routes, NVIDIA Build / NIM developer endpoints, Cloudflare Workers AI free allocation and local Ollama appear first. Free hosted access requires provider credentials and has limits; Cloudflare includes 10,000 Neurons/day, and some models require a paid plan. NVIDIA developer endpoints are for prototyping/testing, not production. Paid providers remain optional. Ollama works when OmniSearch and Ollama run on the same computer.</p></div><button onClick={() => setManageOpen(false)}>×</button></div>
        <label>Provider<select value={providerId} onChange={(event) => { const next = event.target.value as ProviderId; setProviderId(next); setProviderEndpoint(providerOptions.find((item) => item.id === next)?.endpoint || ""); setProviderKey(connections[next]?.apiKey || ""); setProviderModelId(connections[next]?.modelId || ""); setTestMessage(""); }}>{orderedProviderOptions.map((provider) => <option key={provider.id} value={provider.id}>{provider.id === "nvidia" ? "FREE DEV TIER · " : provider.id === "cloudflare" ? "FREE DAILY ALLOCATION · " : freeProviderIds.has(provider.id) ? "FREE TIER / LOCAL · " : "PAID / OTHER · "}{provider.name}</option>)}</select></label>
        <label>API key{providerId === "ollama" ? " (not required for local Ollama)" : ""}<div className="cm-secretField"><input type={showKey ? "text" : "password"} value={providerKey} onChange={(event) => setProviderKey(event.target.value)} placeholder={providerId === "ollama" ? "Not required" : "Paste your personal API key"}/><button onClick={() => setShowKey((value) => !value)}>{showKey ? "Hide" : "Show"}</button></div></label>
        <label>{providerId === "cloudflare" ? "Workers AI endpoint (include your Cloudflare Account ID)" : "Base URL / endpoint"}<input value={providerEndpoint} onChange={(event) => setProviderEndpoint(event.target.value)} placeholder={providerId === "cloudflare" ? "https://api.cloudflare.com/client/v4/accounts/YOUR_ACCOUNT_ID/ai/v1" : "https://api.provider.com/v1"}/></label>
        <label>Model ID (optional; required for Custom model)<input value={providerModelId} onChange={(event) => setProviderModelId(event.target.value)} placeholder="e.g. provider/model-name"/></label>
        <div className="cm-providerHint"><b>Connected providers</b><div>{providerOptions.map((provider) => <div className="cm-connectedRow" key={provider.id}><span className="cm-brandMark" style={{ "--brand": provider.accent } as React.CSSProperties}>{provider.icon}</span><span>{provider.name}</span><small>{connections[provider.id] ? "Connected" : "Not connected"}</small>{connections[provider.id] && <button onClick={() => setConnections((current) => { const copy = { ...current }; delete copy[provider.id]; return copy; })}>Remove</button>}</div>)}</div></div>
        {testMessage && <p className="cm-testMessage">{testMessage}</p>}
        <div className="cm-modalActions"><button className="cm-testButton" onClick={discoverProviderModels} disabled={testing}>Discover models</button><button className="cm-testButton" onClick={testConnection} disabled={testing}>{testing ? "Testing…" : "Test connection"}</button><button className="cm-saveButton" onClick={saveConnection}>Save provider</button></div>
        <p className="cm-securityNote">Security note: this prototype stores keys only in live component state; refreshing the page clears them. It is not an encrypted multi-user credential vault. Never deploy with shared credentials.</p>
      </section></div>}
    </section>
  );
}
