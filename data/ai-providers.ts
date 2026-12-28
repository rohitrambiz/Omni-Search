// Provider directory. Runtime model IDs must be discovered from provider APIs, never hardcoded as the source of truth.
export type AIProviderSource={name:string;website:string;modelCatalog:string;apiStyle:"openai-compatible"|"gemini"|"anthropic"|"native";accessNote?:string;};
export const aiProviderSources:AIProviderSource[]=[
  {
    "name": "OpenAI",
    "website": "https://platform.openai.com/",
    "modelCatalog": "https://platform.openai.com/docs/api-reference/models",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "Google AI Studio",
    "website": "https://aistudio.google.com/",
    "modelCatalog": "https://ai.google.dev/gemini-api/docs/models",
    "apiStyle": "gemini"
  },
  {
    "name": "Anthropic",
    "website": "https://console.anthropic.com/",
    "modelCatalog": "https://docs.anthropic.com/en/api/models-list",
    "apiStyle": "anthropic"
  },
  {
    "name": "Groq",
    "website": "https://console.groq.com/",
    "modelCatalog": "https://console.groq.com/docs/models",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "OpenRouter",
    "website": "https://openrouter.ai/",
    "modelCatalog": "https://openrouter.ai/docs/api-reference/models/get-models",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "DeepSeek",
    "website": "https://platform.deepseek.com/",
    "modelCatalog": "https://api-docs.deepseek.com/",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "Mistral",
    "website": "https://console.mistral.ai/",
    "modelCatalog": "https://docs.mistral.ai/api/",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "xAI",
    "website": "https://console.x.ai/",
    "modelCatalog": "https://docs.x.ai/",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "Cohere",
    "website": "https://dashboard.cohere.com/",
    "modelCatalog": "https://docs.cohere.com/reference/models-list",
    "apiStyle": "native"
  },
  {
    "name": "Alibaba Model Studio",
    "website": "https://modelstudio.console.alibabacloud.com/",
    "modelCatalog": "https://www.alibabacloud.com/help/en/model-studio/",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "NVIDIA NIM",
    "website": "https://build.nvidia.com/",
    "modelCatalog": "https://docs.api.nvidia.com/nim/reference/llm-apis",
    "apiStyle": "openai-compatible",
    "accessNote": "Free NVIDIA Developer Program hosted API access for prototyping and development; usage limits apply and production requires an applicable license."
  },
  {
    "name": "Cloudflare Workers AI",
    "website": "https://dash.cloudflare.com/",
    "modelCatalog": "https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/",
    "apiStyle": "openai-compatible",
    "accessNote": "Free Workers plan includes 10,000 Neurons per day; some models require a paid plan. Requires Account ID and API token."
  },
  {
    "name": "Cerebras",
    "website": "https://cloud.cerebras.ai/",
    "modelCatalog": "https://inference-docs.cerebras.ai/",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "SambaNova",
    "website": "https://cloud.sambanova.ai/",
    "modelCatalog": "https://docs.sambanova.ai/",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "Together AI",
    "website": "https://www.together.ai/",
    "modelCatalog": "https://docs.together.ai/",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "Fireworks AI",
    "website": "https://fireworks.ai/",
    "modelCatalog": "https://docs.fireworks.ai/",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "DeepInfra",
    "website": "https://deepinfra.com/",
    "modelCatalog": "https://deepinfra.com/docs",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "Novita AI",
    "website": "https://novita.ai/",
    "modelCatalog": "https://novita.ai/docs",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "SiliconFlow",
    "website": "https://siliconflow.com/",
    "modelCatalog": "https://docs.siliconflow.com/",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "Hugging Face",
    "website": "https://huggingface.co/",
    "modelCatalog": "https://huggingface.co/docs/api-inference",
    "apiStyle": "native"
  },
  {
    "name": "ModelScope",
    "website": "https://modelscope.cn/",
    "modelCatalog": "https://www.modelscope.cn/docs",
    "apiStyle": "native"
  },
  {
    "name": "Ollama",
    "website": "https://ollama.com/",
    "modelCatalog": "https://docs.ollama.com/api",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "LM Studio",
    "website": "https://lmstudio.ai/",
    "modelCatalog": "https://lmstudio.ai/docs",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "Perplexity",
    "website": "https://www.perplexity.ai/",
    "modelCatalog": "https://docs.perplexity.ai/",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "Replicate",
    "website": "https://replicate.com/",
    "modelCatalog": "https://replicate.com/docs",
    "apiStyle": "native"
  },
  {
    "name": "Baseten",
    "website": "https://www.baseten.co/",
    "modelCatalog": "https://docs.baseten.co/",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "Modal",
    "website": "https://modal.com/",
    "modelCatalog": "https://modal.com/docs",
    "apiStyle": "native"
  },
  {
    "name": "AIMLAPI",
    "website": "https://aimlapi.com/",
    "modelCatalog": "https://docs.aimlapi.com/",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "Novita",
    "website": "https://novita.ai/",
    "modelCatalog": "https://novita.ai/docs",
    "apiStyle": "openai-compatible"
  },
  {
    "name": "Tencent Cloud Hunyuan",
    "website": "https://cloud.tencent.com/product/hunyuan",
    "modelCatalog": "https://cloud.tencent.com/document/product/1729",
    "apiStyle": "native"
  },
  {
    "name": "Baidu Qianfan",
    "website": "https://qianfan.cloud.baidu.com/",
    "modelCatalog": "https://cloud.baidu.com/doc/WENXINWORKSHOP/",
    "apiStyle": "native"
  }
];
