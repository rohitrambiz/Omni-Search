// Search-engine discovery registry. Only entries with a working adapter are queried;
// directory-only entries remain discoverable and are not falsely presented as API integrations.
export type SearchEngineSource = { name:string; website:string; adapter:"serpapi"|"brave"|"kagi"|"tavily"|"exa"|"searxng"|"specialized"|"directory"; enabledByDefault:boolean; };
export const searchEngineSources: SearchEngineSource[] = [
  {
    "name": "Google",
    "website": "https://www.google.com/",
    "adapter": "serpapi",
    "enabledByDefault": true
  },
  {
    "name": "Bing",
    "website": "https://www.bing.com/",
    "adapter": "serpapi",
    "enabledByDefault": true
  },
  {
    "name": "DuckDuckGo",
    "website": "https://duckduckgo.com/",
    "adapter": "serpapi",
    "enabledByDefault": true
  },
  {
    "name": "DuckDuckGo Lite",
    "website": "https://lite.duckduckgo.com/html/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Yahoo Search",
    "website": "https://search.yahoo.com/",
    "adapter": "serpapi",
    "enabledByDefault": true
  },
  {
    "name": "Yandex",
    "website": "https://yandex.com/",
    "adapter": "serpapi",
    "enabledByDefault": true
  },
  {
    "name": "Baidu",
    "website": "https://www.baidu.com/",
    "adapter": "serpapi",
    "enabledByDefault": true
  },
  {
    "name": "Naver",
    "website": "https://www.naver.com/",
    "adapter": "serpapi",
    "enabledByDefault": true
  },
  {
    "name": "Sogou",
    "website": "https://www.sogou.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "360 Search",
    "website": "https://www.so.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Brave Search",
    "website": "https://search.brave.com/",
    "adapter": "brave",
    "enabledByDefault": true
  },
  {
    "name": "Kagi",
    "website": "https://kagi.com/",
    "adapter": "kagi",
    "enabledByDefault": true
  },
  {
    "name": "Startpage",
    "website": "https://www.startpage.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Ecosia",
    "website": "https://www.ecosia.org/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Qwant",
    "website": "https://www.qwant.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Mojeek",
    "website": "https://www.mojeek.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Swisscows",
    "website": "https://swisscows.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "MetaGer",
    "website": "https://metager.org/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Yep",
    "website": "https://yep.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Presearch",
    "website": "https://presearch.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "OneSearch",
    "website": "https://www.onesearch.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Gigablast",
    "website": "https://gigablast.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Entireweb",
    "website": "https://www.entireweb.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "WebCrawler",
    "website": "https://www.webcrawler.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Dogpile",
    "website": "https://www.dogpile.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Disconnect Search",
    "website": "https://search.disconnect.me/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Ghostery Private Search",
    "website": "https://www.ghostery.com/private-search",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Gibiru",
    "website": "https://gibiru.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Oscobo",
    "website": "https://www.oscobo.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "KARMA Search",
    "website": "https://karmasearch.org/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Privacia",
    "website": "https://privacia.org/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "GoGoPrivate",
    "website": "https://www.gogoprivate.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "iZito",
    "website": "https://www.izito.ws/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Ask",
    "website": "https://www.ask.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "AOL Search",
    "website": "https://search.aol.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Lycos",
    "website": "https://search.lycos.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Excite",
    "website": "https://results.excite.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "LookSmart",
    "website": "https://results.looksmart.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Search.com",
    "website": "https://www.search.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Internet.com",
    "website": "https://internet.com/",
    "adapter": "directory",
    "enabledByDefault": false
  },
  {
    "name": "Refdesk",
    "website": "https://refdesk.com/",
    "adapter": "directory",
    "enabledByDefault": false
  },
  {
    "name": "Fastest Search",
    "website": "https://www.fastestsearch.com/",
    "adapter": "directory",
    "enabledByDefault": false
  },
  {
    "name": "Maxask",
    "website": "https://www.maxask.com/",
    "adapter": "directory",
    "enabledByDefault": false
  },
  {
    "name": "Qmamu",
    "website": "https://qmamu.com/",
    "adapter": "directory",
    "enabledByDefault": false
  },
  {
    "name": "iBharat",
    "website": "https://ibharat.org/index",
    "adapter": "directory",
    "enabledByDefault": false
  },
  {
    "name": "Suasive",
    "website": "https://www.suasive.in/",
    "adapter": "directory",
    "enabledByDefault": false
  },
  {
    "name": "Wikipedia",
    "website": "https://www.wikipedia.org/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Consensus",
    "website": "https://consensus.app/search/",
    "adapter": "specialized",
    "enabledByDefault": false
  },
  {
    "name": "Tavily",
    "website": "https://tavily.com/",
    "adapter": "tavily",
    "enabledByDefault": true
  },
  {
    "name": "Exa",
    "website": "https://exa.ai/",
    "adapter": "exa",
    "enabledByDefault": true
  },
  {
    "name": "SearXNG",
    "website": "https://github.com/searxng/searxng",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "Whoogle",
    "website": "https://github.com/benbusby/whoogle-search",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "YaCy",
    "website": "https://yacy.net/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "MetaSearchX",
    "website": "https://metasearx.com/",
    "adapter": "searxng",
    "enabledByDefault": true
  },
  {
    "name": "AOFIRS Directory",
    "website": "https://aofirs.org/search-engines/",
    "adapter": "directory",
    "enabledByDefault": false
  }
,
  { name: "Yahoo Portal", website: "https://www.yahoo.com/", adapter: "directory", enabledByDefault: false },
  { name: "Google Trends", website: "https://trends.google.com/trending?geo=IN", adapter: "specialized", enabledByDefault: false },
  { name: "Whoogle Search", website: "https://search.garudalinux.org/", adapter: "searxng", enabledByDefault: true },
  { name: "SearXNG instance directory", website: "https://searx.space/", adapter: "directory", enabledByDefault: false },
  { name: "Goodsearch", website: "https://www.goodsearch.com/", adapter: "directory", enabledByDefault: false },
  { name: "Norton Websearch", website: "https://searchsafe.norton.com/", adapter: "directory", enabledByDefault: false },
  { name: "13TABS", website: "https://www.13tabs.com/", adapter: "directory", enabledByDefault: false },
  { name: "Onion Ride", website: "https://www.onionride.com/", adapter: "directory", enabledByDefault: false },
  { name: "Fansearch", website: "https://www.fansearch.net/", adapter: "directory", enabledByDefault: false },
  { name: "Search Encrypt", website: "https://www.searchencrypt.com/home", adapter: "directory", enabledByDefault: false },
  { name: "The Groot Search", website: "https://groot.ssuiteoffice.com/#gsc.tab=0", adapter: "directory", enabledByDefault: false },
  { name: "WWF Panda Search", website: "https://panda-search.org/en/", adapter: "directory", enabledByDefault: false },
  { name: "Lukol", website: "https://www.lukol.com/", adapter: "directory", enabledByDefault: false },
  { name: "Torry", website: "https://www.torry.io/", adapter: "specialized", enabledByDefault: false },
  { name: "Browser.lol", website: "https://browser.lol/", adapter: "specialized", enabledByDefault: false },
  { name: "Browserling", website: "https://www.browserling.com/", adapter: "specialized", enabledByDefault: false },
  { name: "Secure Surf", website: "https://secure-surf.net/", adapter: "directory", enabledByDefault: false },
  { name: "KartOO", website: "http://www.kartoo.com/", adapter: "directory", enabledByDefault: false },
  { name: "Yippy Community", website: "https://yippy.com/", adapter: "directory", enabledByDefault: false },
  { name: "PrivacyWall", website: "https://www.privacywall.org/", adapter: "directory", enabledByDefault: false }
];
