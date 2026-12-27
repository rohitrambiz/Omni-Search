import { NextRequest, NextResponse } from "next/server";

type Hit = { title: string; url: string; snippet: string; engine: string; position: number; sources: string[] };
type EngineResult = { engine: string; status: "ok" | "error"; results: Hit[]; error?: string };
const timeout = () => AbortSignal.timeout(18000);
const str = (v: unknown) => typeof v === "string" ? v : "";

function canonicalUrl(raw: string) {
  try {
    const u = new URL(raw);
    u.hash = "";
    for (const key of [...u.searchParams.keys()]) {
      if (/^(utm_.+|fbclid|gclid|dclid|mc_cid|mc_eid|ref_src|ref_url)$/i.test(key)) u.searchParams.delete(key);
    }
    u.hostname = u.hostname.toLowerCase().replace(/^www\./, "");
    u.pathname = u.pathname.replace(/\/$/, "") || "/";
    u.searchParams.sort();
    return u.toString();
  } catch { return raw.trim(); }
}

const norm = (rows: any[], engine: string): Hit[] => rows.map((x, i) => {
  const url = str(x.url || x.link);
  const sources = Array.isArray(x.engines) ? x.engines.map(str).filter(Boolean) : [];
  const source = str(x.engine) || engine;
  return {
    title: str(x.title || x.name) || url,
    url,
    snippet: str(x.content || x.snippet || x.description || x.text),
    engine: sources[0] || source,
    position: i + 1,
    sources: [...new Set([source, ...sources].filter(Boolean))]
  };
}).filter(x => /^https?:\/\//i.test(x.url));

function mergeHits(groups: Hit[][], max = 100) {
  const merged = new Map<string, Hit>();
  for (const group of groups) for (const hit of group) {
    const key = canonicalUrl(hit.url);
    const prior = merged.get(key);
    if (!prior) merged.set(key, { ...hit, sources: [...new Set(hit.sources)] });
    else merged.set(key, {
      ...prior,
      title: prior.title.length >= hit.title.length ? prior.title : hit.title,
      snippet: prior.snippet.length >= hit.snippet.length ? prior.snippet : hit.snippet,
      sources: [...new Set([...prior.sources, ...hit.sources, prior.engine, hit.engine])]
    });
  }
  return Array.from(merged.values()).slice(0, max).map((hit, index) => ({ ...hit, position: index + 1 }));
}

async function serp(q: string, key: string, engine: string, label: string, limit: number, queryKey = "q") {
  const params = new URLSearchParams({ engine, api_key: key, num: String(limit) });
  params.set(queryKey, q);
  const r = await fetch("https://serpapi.com/search.json?" + params, { signal: timeout() });
  if (!r.ok) throw Error(label + " via SerpApi " + r.status);
  const d = await r.json();
  if (d.error) throw Error(d.error);
  return norm(d.organic_results || [], label);
}
async function brave(q: string, key: string, limit: number) {
  const r = await fetch("https://api.search.brave.com/res/v1/web/search?" + new URLSearchParams({ q, count: String(limit) }), { headers: { "X-Subscription-Token": key, Accept: "application/json" }, signal: timeout() });
  if (!r.ok) throw Error("Brave API " + r.status);
  return norm((await r.json()).web?.results || [], "Brave");
}
async function tavily(q: string, key: string, limit: number) {
  const r = await fetch("https://api.tavily.com/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ api_key: key, query: q, search_depth: "advanced", max_results: limit }), signal: timeout() });
  if (!r.ok) throw Error("Tavily API " + r.status);
  return norm((await r.json()).results || [], "Tavily");
}
async function exa(q: string, key: string, limit: number) {
  const r = await fetch("https://api.exa.ai/search", { method: "POST", headers: { "x-api-key": key, "Content-Type": "application/json" }, body: JSON.stringify({ query: q, type: "auto", numResults: limit, contents: { text: { maxCharacters: 900 } } }), signal: timeout() });
  if (!r.ok) throw Error("Exa API " + r.status);
  return norm((await r.json()).results || [], "Exa");
}
async function kagi(q: string, key: string, limit: number) {
  const r = await fetch("https://kagi.com/api/v1/search", { method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ query: q, limit }), signal: timeout() });
  if (!r.ok) throw Error("Kagi API " + r.status);
  const d = await r.json();
  const rows = Array.isArray(d.data?.search) ? d.data.search : Array.isArray(d.data) ? d.data : Array.isArray(d.results) ? d.results : [];
  return norm(rows.slice(0, limit).map((x: any) => ({ title: x.title || x.name, url: x.url || x.link, snippet: x.snippet || x.description || x.content || x.teaser })), "Kagi");
}
async function custom(q: string, c: any) {
  const u = new URL(str(c.endpoint));
  if (u.protocol !== "https:" || u.username || u.password || ["localhost", "127.0.0.1", "::1"].includes(u.hostname) || u.hostname.endsWith(".local") || /^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(u.hostname)) throw Error("Custom search endpoint must be a public HTTPS URL.");
  u.searchParams.set(str(c.queryParam) || "q", q);
  const h: Record<string, string> = { Accept: "application/json" };
  if (c.key) h.Authorization = "Bearer " + c.key;
  const r = await fetch(u, { headers: h, signal: timeout() });
  if (!r.ok) throw Error("Custom engine API " + r.status);
  const d = await r.json();
  return norm(Array.isArray(d) ? d : d.results || d.items || d.web?.results || d.organic_results || [], str(c.name) || "Custom");
}

async function searxng(q: string, limit: number) {
  const base = str(process.env.SEARXNG_URL).trim().replace(/\/$/, "");
  if (!base) throw Error("SEARXNG_URL is not configured.");
  const u = new URL(base + "/search");
  u.searchParams.set("q", q);
  u.searchParams.set("format", "json");
  u.searchParams.set("language", process.env.SEARXNG_LANGUAGE || "all");
  const r = await fetch(u, { headers: { Accept: "application/json" }, signal: timeout() });
  if (!r.ok) throw Error("SearXNG API " + r.status + ". Ensure JSON format is enabled in settings.yml.");
  const data = await r.json();
  if (!Array.isArray(data.results)) throw Error("SearXNG returned an unexpected response.");
  return norm(data.results.slice(0, limit * 4), "SearXNG");
}

export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    const q = str(b.query).trim().slice(0, 1200);
    const c = b.engines || {};
    const limit = Math.min(30, Math.max(5, Number(b.maxResults) || 12));
    const selected = Array.isArray(b.selectedEngines) ? new Set(b.selectedEngines.map(str)) : null;
    const enabled = (name: string) => !selected || selected.has(name);
    if (!q) return NextResponse.json({ error: "Enter a search query." }, { status: 400 });

    const jobs: Promise<EngineResult>[] = [];
    const add = (name: string, key: string, fn: () => Promise<Hit[]>) => {
      if (key?.trim()) jobs.push(fn().then(results => ({ engine: name, status: "ok" as const, results })).catch(e => ({ engine: name, status: "error" as const, results: [], error: e instanceof Error ? e.message : "Provider failed" })));
    };

    // SearXNG is the broad metasearch adapter: it queries every engine enabled on the configured instance.
    if (enabled("SearXNG") && process.env.SEARXNG_URL) {
      jobs.push(searxng(q, limit).then(results => ({ engine: "SearXNG", status: "ok" as const, results })).catch(e => ({ engine: "SearXNG", status: "error" as const, results: [], error: e instanceof Error ? e.message : "SearXNG failed" })));
    }
    if (enabled("Google")) add("Google", str(c.serpapi?.key), () => serp(q, c.serpapi.key, "google", "Google", limit));
    if (enabled("Bing")) add("Bing", str(c.serpapi?.key), () => serp(q, c.serpapi.key, "bing", "Bing", limit));
    if (enabled("DuckDuckGo")) add("DuckDuckGo", str(c.serpapi?.key), () => serp(q, c.serpapi.key, "duckduckgo", "DuckDuckGo", limit));
    if (enabled("Kagi")) add("Kagi", str(c.kagi?.key), () => kagi(q, c.kagi.key, limit));
    if (enabled("Yahoo")) add("Yahoo", str(c.serpapi?.key), () => serp(q, c.serpapi.key, "yahoo", "Yahoo", limit, "p"));
    if (enabled("Yandex")) add("Yandex", str(c.serpapi?.key), () => serp(q, c.serpapi.key, "yandex", "Yandex", limit, "text"));
    if (enabled("Baidu")) add("Baidu", str(c.serpapi?.key), () => serp(q, c.serpapi.key, "baidu", "Baidu", limit));
    if (enabled("Naver")) add("Naver", str(c.serpapi?.key), () => serp(q, c.serpapi.key, "naver", "Naver", limit, "query"));
    if (enabled("Brave")) add("Brave", str(c.brave?.key), () => brave(q, c.brave.key, limit));
    if (enabled("Tavily")) add("Tavily", str(c.tavily?.key), () => tavily(q, c.tavily.key, limit));
    if (enabled("Exa")) add("Exa", str(c.exa?.key), () => exa(q, c.exa.key, limit));
    if (enabled("Custom") && c.custom?.endpoint) add(str(c.custom.name) || "Custom", "custom", () => custom(q, c.custom));

    if (!jobs.length) return NextResponse.json({ error: "Configure SearXNG or connect at least one search API provider in Manage API Keys." }, { status: 400 });
    const engines = await Promise.all(jobs);
    const ok = engines.filter(x => x.status === "ok");
    const combined = mergeHits(ok.map(x => x.results), Math.min(120, limit * Math.max(2, ok.length)));
    return NextResponse.json({ engines, combined, engineCount: ok.length, uniqueCount: combined.length, sourceCount: new Set(combined.flatMap(x => x.sources)).size });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Search failed." }, { status: 500 });
  }
}
