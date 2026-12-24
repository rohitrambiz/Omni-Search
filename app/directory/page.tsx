"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { catalog, type CatalogItem } from "../../data/catalog";

type Access = "Free · no key" | "Free API · key" | "Direct website";
type Entry = CatalogItem & { category: string; access: Access; featured?: boolean };

const noKey = new Set([
  "Google Search","Bing","DuckDuckGo","Brave Search","Yahoo Search","Qmamu","Baidu","360 Search","Sogou","Naver","DuckDuckGo Lite","Yandex","Ecosia","Qwant","Startpage","AOL Search","Ask","Wikipedia","Google Trends","Google Images","Google Lens","Brave Images","Pexels","Pixabay","Unsplash","Kiddle","MetaGer","Swisscows","SearXNG","Disconnect Search","Presearch"
]);
const freeKey = new Set(["Google AI Studio","GroqCloud","OpenRouter","Mistral Le Chat","Cloudflare AI Playground","SambaNova Cloud"]);
const groups: { label: string; key: keyof typeof catalog }[] = [
  { label: "AI models & chat", key: "chatModels" },
  { label: "Model hubs & platforms", key: "moreModels" },
  { label: "Web search & research", key: "webSearch" },
  { label: "Image search", key: "imageSearch" },
  { label: "Image design & editing", key: "imageDesign" },
  { label: "Writing & productivity", key: "writing" },
  { label: "Lyrics & prompt tools", key: "lyrics" },
  { label: "Voice & speech", key: "voice" },
  { label: "Music & audio", key: "music" },
  { label: "Video & animation", key: "video" },
];

const entries: Entry[] = groups.flatMap(group =>
  (catalog[group.key] as readonly CatalogItem[]).map(item => ({
    ...item,
    category: group.label,
    access: (freeKey.has(item.name) ? "Free API · key" : noKey.has(item.name) ? "Free · no key" : "Direct website") as Access,
    featured: ["ChatGPT","Claude","Gemini","Grok","Perplexity","Google Search","Bing","DuckDuckGo","Brave Search","Google AI Studio","GroqCloud","OpenRouter","Ollama","LM Studio"].includes(item.name),
  }))
).filter((item, index, all) => all.findIndex(other => other.url === item.url) === index);

const filters = ["All providers", "Free · no key", "Free API · key", "Direct website"] as const;
const categories = ["All categories", ...groups.map(group => group.label)];

export default function DirectoryPage() {
  const [query, setQuery] = useState("");
  const [access, setAccess] = useState<(typeof filters)[number]>("All providers");
  const [category, setCategory] = useState("All categories");
  const [sort, setSort] = useState("featured");
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter(item =>
      (access === "All providers" || item.access === access) &&
      (category === "All categories" || item.category === category) &&
      (!q || [item.name,item.kind,item.description,item.category].join(" ").toLowerCase().includes(q))
    ).sort((a,b) => sort === "az" ? a.name.localeCompare(b.name) : sort === "category" ? a.category.localeCompare(b.category) || a.name.localeCompare(b.name) : Number(Boolean(b.featured))-Number(Boolean(a.featured)) || a.name.localeCompare(b.name));
  }, [query, access, category, sort]);
  const counts = useMemo(() => ({
    all: entries.length,
    noKey: entries.filter(x=>x.access==="Free · no key").length,
    api: entries.filter(x=>x.access==="Free API · key").length,
    website: entries.filter(x=>x.access==="Direct website").length,
  }), []);

  return <main className="directoryShell">
    <aside className="directoryRail">
      <Link href="/" className="directoryBrand"><span className="brandMark">O</span><span>OMNI<span className="brandMuted">SEARCH</span></span></Link>
      <div className="railCaption">WORKSPACE</div>
      <Link href="/" className="railLink"><span>⌕</span> Search & research</Link>
      <Link href="/directory" className="railLink railActive"><span>▦</span> Provider directory <small>{entries.length}</small></Link>
      <div className="railCaption">DIRECTORY</div>
      {groups.map(group=><button key={group.key} className={"railCategory "+(category===group.label?"railCategoryActive":"")} onClick={()=>setCategory(group.label)}>{group.label}</button>)}
      <div className="railFoot"><span className="statusDot"/> Curated destinations<br/><small>External sites open separately</small></div>
    </aside>
    <section className="directoryMain">
      <header className="directoryHeader"><div><span>OMNISEARCH / DIRECTORY</span><b>Provider library</b></div><Link href="/" className="backWorkspace">← Back to workspace</Link></header>
      <div className="directoryIntro">
        <div className="directoryEyebrow">THE OPEN WEB, ONE WORKSPACE</div>
        <h1>Find the right tool.<br/><em>Go straight to it.</em></h1>
        <p>A searchable index of search engines, AI models, model platforms and creative tools. Open providers directly, or identify services with free access and API-key options.</p>
        <div className="directorySearch"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search providers, models, categories…" aria-label="Search providers"/><kbd>⌘ K</kbd></div>
        <div className="directoryStats"><div><b>{counts.all}</b><span>listed destinations</span></div><div><b>{counts.noKey}</b><span>free · no API key</span></div><div><b>{counts.api}</b><span>free API · key required</span></div><div><b>{counts.website}</b><span>direct websites</span></div></div>
      </div>
      <div className="directoryControls">
        <div className="accessFilters">{filters.map(filter=><button key={filter} className={access===filter?"filterActive":""} onClick={()=>setAccess(filter)}>{filter}</button>)}</div>
        <div className="directorySelects"><select value={category} onChange={e=>setCategory(e.target.value)} aria-label="Category">{categories.map(x=><option key={x}>{x}</option>)}</select><select value={sort} onChange={e=>setSort(e.target.value)} aria-label="Sort"><option value="featured">Featured first</option><option value="az">Name A–Z</option><option value="category">Category</option></select></div>
      </div>
      <div className="directoryResultLine"><span>{visible.length} destinations</span><span>Website access is separate from native API integration</span></div>
      <div className="directoryGrid">
        {visible.map((item,index)=><article className="directoryCard" key={item.url}>
          <div className="directoryCardTop"><span className="providerGlyph">{item.name.slice(0,1).toUpperCase()}</span><span className={"accessTag "+(item.access==="Free · no key"?"tagNoKey":item.access==="Free API · key"?"tagApi":"tagWebsite")}>{item.access}</span></div>
          <div className="directoryCardBody"><span className="providerCategory">{item.category}</span><h2>{item.name}</h2><p>{item.description}</p></div>
          <div className="directoryCardFoot"><span>{item.kind}</span><a href={item.url} target="_blank" rel="noopener noreferrer">Open website <span>↗</span></a></div>
        </article>)}
      </div>
      {visible.length===0&&<div className="directoryEmpty"><b>No matching providers</b><span>Try another search term or clear one of the filters.</span><button onClick={()=>{setQuery("");setAccess("All providers");setCategory("All categories")}}>Clear filters</button></div>}
      <footer className="directoryFooter"><span>OMNISEARCH · PROVIDER DIRECTORY</span><span>Access labels are indicative; free tiers and quotas can change. Confirm terms with each provider.</span></footer>
    </section>
  </main>;
}
