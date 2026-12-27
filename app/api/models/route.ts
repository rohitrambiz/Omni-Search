import { NextRequest, NextResponse } from "next/server";

const providerCatalog: Record<string, { endpoint: string; kind: "openai" | "gemini" | "anthropic" | "ollama" | "cloudflare" }> = {
  openai:{endpoint:"https://api.openai.com/v1",kind:"openai"},
  groq:{endpoint:"https://api.groq.com/openai/v1",kind:"openai"},
  deepseek:{endpoint:"https://api.deepseek.com/v1",kind:"openai"},
  openrouter:{endpoint:"https://openrouter.ai/api/v1",kind:"openai"},
  cerebras:{endpoint:"https://api.cerebras.ai/v1",kind:"openai"},
  sambanova:{endpoint:"https://api.sambanova.ai/v1",kind:"openai"},
  together:{endpoint:"https://api.together.xyz/v1",kind:"openai"},
  fireworks:{endpoint:"https://api.fireworks.ai/inference/v1",kind:"openai"},
  deepinfra:{endpoint:"https://api.deepinfra.com/v1/openai",kind:"openai"},
  novita:{endpoint:"https://api.novita.ai/v3/openai",kind:"openai"},
  siliconflow:{endpoint:"https://api.siliconflow.com/v1",kind:"openai"},
  alibaba:{endpoint:"https://dashscope-intl.aliyuncs.com/compatible-mode/v1",kind:"openai"},
  mistral:{endpoint:"https://api.mistral.ai/v1",kind:"openai"},
  xai:{endpoint:"https://api.x.ai/v1",kind:"openai"},
  google:{endpoint:"https://generativelanguage.googleapis.com/v1beta",kind:"gemini"},
  anthropic:{endpoint:"https://api.anthropic.com/v1",kind:"anthropic"},
  ollama:{endpoint:"http://localhost:11434/v1",kind:"ollama"},
  nvidia:{endpoint:"https://integrate.api.nvidia.com/v1",kind:"openai"},
  cloudflare:{endpoint:"",kind:"cloudflare"}
};

function safeBase(raw:string, local:boolean) {
  const u=new URL(raw);
  if(!["http:","https:"].includes(u.protocol)||u.username||u.password) throw new Error("Invalid provider endpoint.");
  const h=u.hostname.toLowerCase();
  if(local) { if(!["localhost","127.0.0.1","::1"].includes(h)) throw new Error("Local model discovery only supports localhost."); }
  else if(u.protocol!=="https:"||["localhost","127.0.0.1","::1"].includes(h)||h.endsWith(".local")||/^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(h)) throw new Error("Provider endpoint must be public HTTPS.");
  return u.toString().replace(/\/$/,"");
}

export async function POST(req:NextRequest) {
  try {
    const b=await req.json(), provider=String(b.provider||""), config=providerCatalog[provider];
    if(!config) return NextResponse.json({error:"Unsupported provider for automatic model discovery."},{status:400});
    const rawEndpoint=String(b.endpoint||config.endpoint);
    if(provider==="cloudflare" && !/\/accounts\/[^/]+\/ai\/v1\/?$/.test(rawEndpoint)) return NextResponse.json({error:"Cloudflare endpoint must include /accounts/YOUR_ACCOUNT_ID/ai/v1."},{status:400});
    const endpoint=safeBase(rawEndpoint,config.kind==="ollama");
    const key=String(b.apiKey||"");
    const headers:Record<string,string>={Accept:"application/json"};
    let url=endpoint+"/models";
    if(config.kind==="cloudflare") {
      const accountMatch=/\/accounts\/([^/]+)\/ai\/v1\/?$/.exec(endpoint);
      if(!accountMatch) return NextResponse.json({error:"Cloudflare Account ID is missing from the endpoint."},{status:400});
      url="https://api.cloudflare.com/client/v4/accounts/"+encodeURIComponent(accountMatch[1])+"/ai/models?per_page=100&page=1";
    }
    if(config.kind==="gemini") { url=endpoint+"/models"+(key?"?key="+encodeURIComponent(key):""); }
    else if(config.kind==="anthropic") { headers["x-api-key"]=key; headers["anthropic-version"]="2023-06-01"; }
    else if(key) headers.Authorization="Bearer "+key;
    const response=await fetch(url,{headers,signal:AbortSignal.timeout(15000)});
    if(!response.ok) return NextResponse.json({error:"Model discovery failed ("+response.status+"): "+(await response.text()).slice(0,400)},{status:response.status});
    const data=await response.json();
    const rows=config.kind==="cloudflare"
      ? (Array.isArray(data.result)?data.result.filter((m:any)=>String(m.model_id||"").startsWith("@cf/")):[])
      : Array.isArray(data.data)?data.data:Array.isArray(data.models)?data.models:[];
    const models=rows.map((m:any)=>({
      id:String(m.model_id||m.id||m.name||"").replace(/^models\//,""),
      name:String(m.name||m.displayName||m.model_id||m.id||"").replace(/^models\//,""),
      ownedBy:String(m.owned_by||m.publisher||m.provider||m.author||""),
      inputModalities:m.input_modalities||m.inputModalities||m.capabilities?.input||[],
      outputModalities:m.output_modalities||m.outputModalities||[],
      description:String(m.description||""),
      task:String(m.task||m.modality||""),
      supportedGenerationMethods:m.supportedGenerationMethods||[]
    })).filter((m:any)=>m.id);
    return NextResponse.json({provider,models,source:config.kind==="cloudflare"?"cloudflare-account-model-catalog":"provider-model-list",count:models.length,notice:config.kind==="cloudflare"?"Workers AI includes a 10,000 Neurons/day free allocation; some catalog models require a paid plan. Check model pricing and availability before use.":provider==="nvidia"?"NVIDIA Developer Program hosted endpoints are free for prototyping and development; production use requires an applicable paid license.":undefined});
  } catch(e) { return NextResponse.json({error:e instanceof Error?e.message:"Model discovery failed."},{status:400}); }
}
