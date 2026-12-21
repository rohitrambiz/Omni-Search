"use client";

import { useMemo, useState } from "react";
import "./experiments.css";

type Engine = "Google" | "Bing" | "DuckDuckGo" | "Yahoo" | "Yandex" | "Baidu" | "Naver" | "Kagi" | "Brave" | "Tavily" | "Exa" | "Custom";
type Provider = "openai" | "groq" | "deepseek" | "openrouter" | "anthropic" | "google" | "ollama" | "cerebras" | "sambanova" | "together" | "fireworks" | "deepinfra" | "novita" | "siliconflow" | "alibaba" | "mistral" | "xai" | "custom";
type ApiFormat = "openai-chat-completions" | "anthropic-messages" | "gemini-generate-content";
type ModelConfig = { id: string; provider: Provider; apiFormat: ApiFormat; model: string; endpoint: string; apiKey: string; label: string };
type Hit = { title: string; url: string; snippet: string; engine: string; position: number };
type EngineResult = { engine: string; status: "ok" | "error"; results: Hit[]; error?: string };
type Run = { id: string; engine: string; model: string; status: "queued" | "running" | "done" | "error"; answer: string; error?: string };

const endpoints: Record<Provider, string> = {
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
const defaults: Record<Provider, string> = {
  openai: "gpt-4.1-mini",
  groq: "llama-3.3-70b-versatile",
  deepseek: "deepseek-chat",
  openrouter: "openai/gpt-4.1-mini",
  anthropic: "claude-sonnet-4-5",
  google: "gemini-2.5-flash",
  ollama: "llama3.2",
  cerebras: "", sambanova: "", together: "", fireworks: "", deepinfra: "", novita: "", siliconflow: "", alibaba: "", mistral: "", xai: "",
  custom: "",
};
const engineNames: Engine[] = ["Google", "Bing", "DuckDuckGo", "Yahoo", "Yandex", "Baidu", "Naver", "Kagi", "Brave", "Tavily", "Exa", "Custom"];
const uid = () => Math.random().toString(36).slice(2, 10);

function readStream(response: Response, onText: (text: string) => void) {
  return (async () => {
    if (!response.body) throw new Error("The model returned no response stream.");
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let answer = "";
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const raw = line.slice(5).trim();
        if (!raw || raw === "[DONE]") continue;
        try {
          answer += JSON.parse(raw).choices?.[0]?.delta?.content || "";
          onText(answer);
        } catch { /* Ignore incomplete or non-content SSE frames. */ }
      }
      if (done) break;
    }
    return answer;
  })();
}

export default function ExperimentLab() {
  const [query, setQuery] = useState("");
  const [engineSelection, setEngineSelection] = useState<Engine[]>(["Brave"]);
  const [keys, setKeys] = useState<Record<string, string>>({});
  const [customEngine, setCustomEngine] = useState({ name: "Custom", endpoint: "", queryParam: "q", key: "" });
  const [models, setModels] = useState<ModelConfig[]>([
    { id: uid(), provider: "deepseek", apiFormat: "openai-chat-completions", model: defaults.deepseek, endpoint: endpoints.deepseek, apiKey: "", label: "DeepSeek" },
    { id: uid(), provider: "openai", apiFormat: "openai-chat-completions", model: defaults.openai, endpoint: endpoints.openai, apiKey: "", label: "OpenAI" },
  ]);
  const [mode, setMode] = useState<"shared" | "matrix">("matrix");
  const [maxResults, setMaxResults] = useState(10);
  const [searchResults, setSearchResults] = useState<EngineResult[]>([]);
  const [combined, setCombined] = useState<Hit[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("Ready");
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const selectedCount = engineSelection.length;
  const plannedRuns = mode === "shared" ? models.length : selectedCount * models.length;
  const readyModels = useMemo(() => models.filter(m => m.model.trim() && (m.provider === "ollama" || m.apiKey.trim())), [models]);

  function toggleEngine(engine: Engine) {
    setEngineSelection(current => current.includes(engine) ? current.filter(x => x !== engine) : [...current, engine]);
  }
  function updateModel(id: string, patch: Partial<ModelConfig>) {
    setModels(current => current.map(m => m.id === id ? { ...m, ...patch } : m));
  }
  function addModel() {
    const provider: Provider = "custom";
    setModels(current => [...current, { id: uid(), provider, apiFormat: "openai-chat-completions", model: "", endpoint: "", apiKey: "", label: "Custom model" }]);
  }
  function removeModel(id: string) {
    setModels(current => current.filter(m => m.id !== id));
  }

  async function executeModel(run: Run, config: ModelConfig, evidence: Hit[]) {
    setRuns(current => current.map(x => x.id === run.id ? { ...x, status: "running" } : x));
    const evidenceText = evidence.slice(0, maxResults * Math.max(1, selectedCount)).map((hit, index) =>
      "[" + (index + 1) + "] " + hit.title + " (" + hit.engine + ")\n" + hit.snippet + "\nURL: " + hit.url
    ).join("\n\n");
    const prompt = "You are participating in a controlled research experiment. Answer the query using the supplied evidence. Cite factual claims with the evidence numbers, distinguish facts from inference, identify source conflicts and gaps, and do not invent sources.\n\nQUERY\n" + query + "\n\nEVIDENCE\n" + (evidenceText || "No evidence was returned.");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: config.provider,
          apiFormat: config.apiFormat,
          model: config.model,
          apiKey: config.apiKey,
          endpoint: config.endpoint || endpoints[config.provider],
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Model request failed (" + response.status + ").");
      }
      await readStream(response, answer => setRuns(current => current.map(x => x.id === run.id ? { ...x, answer } : x)));
      setRuns(current => current.map(x => x.id === run.id ? { ...x, status: "done" } : x));
    } catch (err) {
      setRuns(current => current.map(x => x.id === run.id ? { ...x, status: "error", error: err instanceof Error ? err.message : "Model request failed." } : x));
    }
  }

  async function runExperiment() {
    if (!query.trim() || busy) return;
    if (!engineSelection.length) { setError("Select at least one search engine."); return; }
    if (!readyModels.length) { setError("Configure at least one model with a model ID and credentials."); return; }
    setBusy(true); setError(""); setRuns([]); setSearchResults([]); setCombined([]);
    setStage("Retrieving evidence");
    try {
      const engineConfig = {
        serpapi: { key: keys.serpapi || "" },
        kagi: { key: keys.kagi || "" },
        brave: { key: keys.brave || "" },
        tavily: { key: keys.tavily || "" },
        exa: { key: keys.exa || "" },
        custom: customEngine,
      };
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: query.trim(), engines: engineConfig, selectedEngines: engineSelection, maxResults }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Search failed.");
      const engineData: EngineResult[] = data.engines || [];
      const allHits: Hit[] = data.combined || [];
      setSearchResults(engineData); setCombined(allHits);
      const nextRuns: Run[] = mode === "shared"
        ? readyModels.map(model => ({ id: uid(), engine: "Shared evidence (" + engineSelection.join(" + ") + ")", model: (model.label || model.provider) + " · " + model.model, status: "queued", answer: "" }))
        : engineData.filter(e => e.status === "ok").flatMap(engine => readyModels.map(model => ({
            id: uid(), engine: engine.engine, model: (model.label || model.provider) + " · " + model.model, status: "queued" as const, answer: "",
          })));
      if (mode === "shared" && !allHits.length) throw new Error("No search results were returned. Check engine credentials and provider status.");
      if (mode === "matrix" && !nextRuns.length) throw new Error("No selected search engine returned results.");
      setRuns(nextRuns);
      setStage("Running " + nextRuns.length + " model evaluations");
      const tasks = mode === "shared"
        ? nextRuns.map((run, index) => executeModel(run, readyModels[index], allHits))
        : engineData.filter(e => e.status === "ok").flatMap(engine => readyModels.map((model, index) => {
            const run = nextRuns.find(x => x.engine === engine.engine && x.model === ((model.label || model.provider) + " · " + model.model));
            return run ? executeModel(run, model, engine.results) : Promise.resolve();
          }));
      await Promise.all(tasks);
      setStage("Experiment complete");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Experiment failed.");
      setStage("Stopped");
    } finally { setBusy(false); }
  }

  return (
    <main className="lab">
      <header className="labHeader">
        <a className="labBrand" href="/">OMNI<span>/</span>SEARCH</a>
        <div className="labHeaderTitle"><span>RESEARCH SYSTEMS</span><b>Experiment workbench</b></div>
        <a className="labBack" href="/">Workspace ↗</a>
      </header>
      <div className="labBody">
        <section className="labIntro">
          <div><span className="eyebrow">COMBINATION & PERMUTATION TESTING</span><h1>Experiment workbench</h1><p>Compose independent search and model configurations. Run shared-evidence comparisons or a full search-engine × model matrix.</p></div>
          <div className="labStats"><span><b>{selectedCount}</b> search sources</span><span><b>{readyModels.length}</b> configured models</span><span><b>{plannedRuns}</b> planned runs</span></div>
        </section>
        <div className="labGrid">
          <aside className="labConfig">
            <section className="labSection">
              <div className="sectionHeading"><span>01 / RETRIEVAL</span><b>Search engines</b></div>
              <p className="sectionHelp">Choose any combination. Engines execute independently; results retain source attribution.</p>
              <div className="engineChoices">{engineNames.map(engine => <label className={engineSelection.includes(engine) ? "engineChoice active" : "engineChoice"} key={engine}><input type="checkbox" checked={engineSelection.includes(engine)} onChange={() => toggleEngine(engine)}/><span>{engine}</span><small>{["Google","Bing","DuckDuckGo","Yahoo","Yandex","Baidu","Naver","Sogou","360 Search"].includes(engine) ? "SerpApi" : engine === "Custom" ? "HTTP JSON" : "Native API"}</small></label>)}</div>
              <div className="credentialGrid">
                <label>SerpApi key · Google, Bing, DDG, Yahoo, Yandex, Baidu, Naver<input type="password" value={keys.serpapi || ""} onChange={e => setKeys({ ...keys, serpapi: e.target.value })} placeholder="API key"/></label>
                <label>Kagi token<input type="password" value={keys.kagi || ""} onChange={e => setKeys({ ...keys, kagi: e.target.value })} placeholder="Bearer API token"/></label>
                <label>Brave token<input type="password" value={keys.brave || ""} onChange={e => setKeys({ ...keys, brave: e.target.value })} placeholder="Subscription token"/></label>
                <label>Tavily key<input type="password" value={keys.tavily || ""} onChange={e => setKeys({ ...keys, tavily: e.target.value })} placeholder="API key"/></label>
                <label>Exa key<input type="password" value={keys.exa || ""} onChange={e => setKeys({ ...keys, exa: e.target.value })} placeholder="API key"/></label>
              </div>
              {engineSelection.includes("Custom") && <div className="customConfig"><label>Custom engine label<input value={customEngine.name} onChange={e => setCustomEngine({ ...customEngine, name: e.target.value })}/></label><label>HTTPS search endpoint<input value={customEngine.endpoint} onChange={e => setCustomEngine({ ...customEngine, endpoint: e.target.value })} placeholder="https://api.example.com/search"/></label><label>Query parameter<input value={customEngine.queryParam} onChange={e => setCustomEngine({ ...customEngine, queryParam: e.target.value })}/></label><label>Bearer token<input type="password" value={customEngine.key} onChange={e => setCustomEngine({ ...customEngine, key: e.target.value })}/></label></div>}
              <label className="rangeField">Maximum results per engine <b>{maxResults}</b><input type="range" min="5" max="20" step="5" value={maxResults} onChange={e => setMaxResults(Number(e.target.value))}/></label>
            </section>
            <section className="labSection">
              <div className="sectionHeading"><span>02 / INFERENCE</span><b>AI models</b><button onClick={addModel}>＋ Add model</button></div>
              <p className="sectionHelp">Models are independent of retrieval providers. Any OpenAI-compatible endpoint can be added as a custom model.</p>
              <div className="modelList">{models.map((model, index) => <article className="modelConfig" key={model.id}>
                <div className="modelTop"><b>MODEL {String(index + 1).padStart(2, "0")}</b><button onClick={() => removeModel(model.id)} aria-label="Remove model">Remove</button></div>
                <div className="modelFields">
                  <label>Provider / adapter<select value={model.provider} onChange={e => { const provider = e.target.value as Provider; const apiFormat: ApiFormat = provider === "anthropic" ? "anthropic-messages" : provider === "google" ? "gemini-generate-content" : "openai-chat-completions"; updateModel(model.id, { provider, apiFormat, model: defaults[provider], endpoint: endpoints[provider], label: provider === "custom" ? "Custom model" : provider[0].toUpperCase() + provider.slice(1) }); }}>{(["openai", "groq", "deepseek", "openrouter", "anthropic", "google", "ollama", "cerebras", "sambanova", "together", "fireworks", "deepinfra", "novita", "siliconflow", "alibaba", "mistral", "xai", "custom"] as Provider[]).map(p => <option value={p} key={p}>{p === "custom" ? "Custom compatible API" : p[0].toUpperCase() + p.slice(1)}</option>)}</select></label>
                  <label>Model ID<input value={model.model} onChange={e => updateModel(model.id, { model: e.target.value })} placeholder="Exact model identifier"/></label>
                  <label>API format<select value={model.apiFormat} onChange={e => updateModel(model.id, { apiFormat: e.target.value as ApiFormat })}><option value="openai-chat-completions">OpenAI-compatible · Chat Completions</option><option value="anthropic-messages">Anthropic · Messages</option><option value="gemini-generate-content">Google · Generate Content</option></select></label>
                  <label>Endpoint<input value={model.endpoint} onChange={e => updateModel(model.id, { endpoint: e.target.value })} placeholder="https://api.example.com/v1"/></label>
                  <label className="wideField">API key<input type="password" value={model.apiKey} onChange={e => updateModel(model.id, { apiKey: e.target.value })} placeholder={model.provider === "ollama" ? "Not required for local Ollama" : "Personal API key"}/></label>
                </div>
              </article>)}</div>
            </section>
            <section className="labSection">
              <div className="sectionHeading"><span>03 / EXPERIMENT DESIGN</span><b>Execution mode</b></div>
              <div className="modeOptions">
                <label className={mode === "matrix" ? "modeOption active" : "modeOption"}><input type="radio" checked={mode === "matrix"} onChange={() => setMode("matrix")}/><span><b>Full matrix</b><small>Each successful engine is paired with every configured model. N × M runs.</small></span></label>
                <label className={mode === "shared" ? "modeOption active" : "modeOption"}><input type="radio" checked={mode === "shared"} onChange={() => setMode("shared")}/><span><b>Shared evidence</b><small>Merge and deduplicate search results, then send the same evidence to every model.</small></span></label>
              </div>
              <div className="runEstimate"><span>Planned model executions</span><b>{plannedRuns}</b></div>
              <button className="runButton" onClick={runExperiment} disabled={busy || !query.trim()}>{busy ? "Executing experiment…" : "Run experiment  ↗"}</button>
              <p className="sessionNote">Credentials are held in page memory and sent only to OmniSearch API routes for this session. They are cleared when the page is refreshed.</p>
            </section>
          </aside>
          <section className="labResults">
            <div className="queryPanel"><label htmlFor="experiment-query">RESEARCH QUESTION</label><textarea id="experiment-query" value={query} onChange={e => setQuery(e.target.value)} placeholder="Enter a question to test across your selected retrieval and model configurations…"/><div className="queryFooter"><span>{stage}</span><button onClick={runExperiment} disabled={busy || !query.trim()}>Run ↗</button></div></div>
            {error && <div className="labError">{error}</div>}
            {searchResults.length > 0 && <section className="retrievalPanel"><div className="resultsHeading"><span>RETRIEVAL OUTPUT</span><b>{combined.length} unique sources</b></div><div className="engineResultRows">{searchResults.map(result => <div className="engineResultRow" key={result.engine}><b>{result.engine}</b><span className={result.status === "ok" ? "statusOk" : "statusError"}>{result.status === "ok" ? result.results.length + " results" : result.error}</span><span>{result.status === "ok" ? result.results.slice(0, 3).map(hit => hit.title).join(" · ") : "No evidence returned"}</span></div>)}</div></section>}
            <div className="resultsHeading modelResultsHeading"><span>MODEL OUTPUTS</span><b>{runs.filter(r => r.status === "done").length} / {runs.length} complete</b></div>
            {runs.length === 0 ? <div className="emptyResults"><span>NO EXPERIMENT RUNNING</span><p>Configure retrieval sources and model endpoints, enter a research question, then execute a matrix or shared-evidence comparison.</p></div> :
              <div className="runTable">{runs.map((run, index) => <article className="runResult" key={run.id}>
                <button className="runResultHead" onClick={() => setExpanded(expanded === run.id ? null : run.id)}><span className="runNumber">{String(index + 1).padStart(2, "0")}</span><span className="runPair"><b>{run.model}</b><small>{run.engine} → {run.model}</small></span><span className={"runStatus " + run.status}>{run.status}</span><span className="expandMark">{expanded === run.id ? "−" : "+"}</span></button>
                {expanded === run.id && <div className="runAnswer">{run.error ? <p className="answerError">{run.error}</p> : run.answer || <span className="waiting">Waiting for model output…</span>}</div>}
              </article>)}</div>}
          </section>
        </div>
      </div>
    </main>
  );
}
