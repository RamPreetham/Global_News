"use client";

import { useEffect, useMemo, useState } from "react";

type Story = {
  category: string;
  title: string;
  description?: string;
  author?: string;
  publishedAt?: string;
  source?: string;
  region?: string;
  topicTags?: string[];
};

type GeneratedPost = {
  category: string;
  generatedAt: string;
  title: string;
  content: string;
};

const CATEGORIES = [
  { key: "all", label: "World", icon: "🌐" },
  { key: "politics", label: "Politics", icon: "🏛️" },
  { key: "business", label: "Financial", icon: "📈" },
  { key: "technology", label: "Technology", icon: "💻" },
  { key: "sports", label: "Sports", icon: "⚽" },
  { key: "entertainment", label: "Entertainment", icon: "🎬" },
  { key: "trading", label: "Trading", icon: "🔀" },
  { key: "education", label: "Education", icon: "🎓" },
  { key: "country", label: "By Country", icon: "🗺️" }
] as const;

const QUICK_CHIPS = [
  "Summarize today's biggest stories",
  "What's moving markets right now?",
  "Give me AI regulation updates",
  "What's happening in sports?",
  "Which category looks most volatile today?"
];

const FALLBACK_REGIONS = ["Americas", "Europe", "Asia-Pac", "Africa", "Middle East", "Latin America"];
const FALLBACK_TAGS = ["AI Policy", "Climate", "Elections", "Crypto", "Markets", "Space", "Security", "Education"];

function formatTime(date: Date) {
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

function formatDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });
}

function timeAgo(iso?: string) {
  if (!iso) return "recent";
  const delta = Date.now() - new Date(iso).getTime();
  const minutes = Math.max(1, Math.floor(delta / 60000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function mapCategoryToNewsApi(key: string) {
  switch (key) {
    case "politics":
      return "general";
    case "business":
      return "business";
    case "technology":
      return "technology";
    case "sports":
      return "sports";
    case "entertainment":
      return "entertainment";
    case "education":
      return "science";
    default:
      return "general";
  }
}

export default function HomePage() {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [activeRegion, setActiveRegion] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [clock, setClock] = useState<Date>(new Date());
  const [question, setQuestion] = useState("");
  const [aiOutput, setAiOutput] = useState("Ask a question above to get an AI-powered briefing based on the latest fetched headlines.");
  const [isAsking, setIsAsking] = useState(false);
  const [headlineMap, setHeadlineMap] = useState<Record<string, Story[]>>({});
  const [generatedPosts, setGeneratedPosts] = useState<GeneratedPost[]>([]);
  const [statusText, setStatusText] = useState("Loading latest news feed...");
  const [weather, setWeather] = useState({ temp: "58°F", city: "Portland, ME", desc: "Partly cloudy · Wind 12 mph" });

  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    async function loadAll() {
      try {
        const categories = ["all", "politics", "business", "technology", "sports", "entertainment", "education"];
        const entries = await Promise.all(
          categories.map(async (key) => {
            const apiCategory = key === "all" ? "general" : mapCategoryToNewsApi(key);
            const res = await fetch(`/api/news?category=${apiCategory}`);
            const data = await res.json();
            return [key, data.articles || []] as const;
          })
        );
        setHeadlineMap(Object.fromEntries(entries));
        setStatusText("Live headlines loaded from NewsAPI.");
      } catch (error) {
        setStatusText("Could not load live headlines. Showing fallback behavior where available.");
      }

      try {
        const res = await fetch("/api/generated-posts", { cache: "no-store" });
        const data = await res.json();
        setGeneratedPosts(data.posts || []);
      } catch {}
    }

    loadAll();
  }, []);

  const allStories = useMemo(() => {
    const combined = Object.values(headlineMap).flat();
    const seen = new Set<string>();
    return combined.filter((story) => {
      const id = `${story.title}-${story.publishedAt}`;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [headlineMap]);

  const currentStories = useMemo(() => {
    const raw = headlineMap[activeCategory] || headlineMap["all"] || [];
    return raw.filter((story) => {
      const regionOk = !activeRegion || story.region === activeRegion;
      const tagOk = !activeTag || (story.topicTags || []).includes(activeTag);
      return regionOk && tagOk;
    });
  }, [headlineMap, activeCategory, activeRegion, activeTag]);

  const hero = currentStories[0];
  const gridStories = currentStories.slice(1, 9);

  const tickerItems = (headlineMap["all"] || []).slice(0, 8).map((s) => s.title);

  const trending = useMemo(() => {
    return allStories.slice(0, 5);
  }, [allStories]);

  const derivedRegions = useMemo(() => {
    const regions = Array.from(new Set(allStories.map((s) => s.region).filter(Boolean))) as string[];
    return regions.length ? regions : FALLBACK_REGIONS;
  }, [allStories]);

  const derivedTags = useMemo(() => {
    const tags = Array.from(new Set(allStories.flatMap((s) => s.topicTags || []))).filter(Boolean) as string[];
    return tags.length ? tags.slice(0, 12) : FALLBACK_TAGS;
  }, [allStories]);

  async function askAI(prompt?: string) {
    const q = (prompt || question).trim();
    if (!q) return;
    setIsAsking(true);
    setAiOutput("Analyzing current headlines...");
    try {
      const res = await fetch("/api/ask-news", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          headlines: allStories.map((s) => `[${s.category}] ${s.title}`)
        })
      });
      const data = await res.json();
      setAiOutput(data.answer || "No response returned.");
      setQuestion(q);
    } catch {
      setAiOutput("AI analysis is temporarily unavailable.");
    } finally {
      setIsAsking(false);
    }
  }

  return (
    <>
      <div className="masthead">
        <div className="page-wrap">
          <div className="masthead-inner">
            <div className="masthead-kicker">World Intelligence Platform</div>
            <div className="masthead-title">THE DAILY GLOBE</div>
            <div className="masthead-meta">
              <span>{formatDate(clock)}</span>
              <span>◆</span>
              <span>All Editions</span>
              <span>◆</span>
              <span>{formatTime(clock)}</span>
            </div>
          </div>
        </div>

        <div className="nav-rail">
          {CATEGORIES.map((item) => (
            <button
              key={item.key}
              className={`nav-btn ${activeCategory === item.key ? "active" : ""}`}
              onClick={() => setActiveCategory(item.key)}
            >
              <span style={{ marginRight: 6 }}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>

        <div className="breaking-bar">
          <div className="breaking-label">Breaking</div>
          <div className="ticker">
            <div className="ticker-track">
              {tickerItems.length
                ? [...tickerItems, ...tickerItems].map((item, idx) => (
                    <span key={`${item}-${idx}`} style={{ marginRight: 30 }}>
                      ◆ {item}
                    </span>
                  ))
                : "◆ Loading top headlines..."}
            </div>
          </div>
        </div>
      </div>

      <div className="page-wrap">
        <div className="app-grid">
          <main>
            <div className="ai-panel">
              <div className="ai-label">⚡ AI News Intelligence — Ask anything about today's news</div>
              <div className="search-row">
                <input
                  className="search-input"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") askAI();
                  }}
                  placeholder='e.g. "Summarize AI policy news this week"'
                />
                <button className="search-btn" onClick={() => askAI()} disabled={isAsking}>
                  {isAsking ? "Analyzing..." : "Ask ↗"}
                </button>
              </div>
              <div className="ai-output">{aiOutput}</div>
              <div className="chips">
                {QUICK_CHIPS.map((chip) => (
                  <button key={chip} className="chip" onClick={() => askAI(chip)}>
                    {chip}
                  </button>
                ))}
              </div>
              <div className="notice">{statusText}</div>
            </div>

            <div className="section-header">
              <div className="section-title">
                {CATEGORIES.find((c) => c.key === activeCategory)?.label || "Top Stories"}
              </div>
              <div className="section-line" />
            </div>

            {hero ? (
              <>
                <article className="hero">
                  <div className="hero-category">{hero.category}</div>
                  <h1 className="hero-headline">{hero.title}</h1>
                  {hero.description ? <div className="hero-deck">{hero.description}</div> : null}
                  <div className="hero-meta">
                    <b>{hero.author || hero.source || "News Desk"}</b> · {timeAgo(hero.publishedAt)}
                  </div>
                </article>

                <div className="grid-stories">
                  {gridStories.map((story, idx) => (
                    <article
                      key={`${story.title}-${idx}`}
                      className={`story-card ${idx % 2 === 0 ? "left" : "right"}`}
                    >
                      <div className="story-category">{story.category}</div>
                      <h3 className="story-headline">{story.title}</h3>
                      <div className="story-meta">
                        {story.author || story.source || "News Desk"} · {timeAgo(story.publishedAt)}
                      </div>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div className="sidebar-card">Loading stories...</div>
            )}
          </main>

          <aside>
            <div className="sidebar-block">
              <div className="section-header">
                <div className="section-title">Trending</div>
                <div className="section-line" />
              </div>
              <div className="sidebar-card">
                {trending.map((item, idx) => (
                  <div key={`${item.title}-${idx}`} className="trending-item">
                    <div className="trending-rank">{idx + 1}</div>
                    <div>
                      <div className="trending-headline">{item.title}</div>
                      <div className="trending-meta">
                        {item.category} · {timeAgo(item.publishedAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="sidebar-block">
              <div className="section-header">
                <div className="section-title">Markets</div>
                <div className="section-line" />
              </div>
              <div className="sidebar-card">
                <div className="market-grid">
                  {[
                    ["S&P", "5,847", "+1.2%", "up"],
                    ["NASDAQ", "18,932", "+1.8%", "up"],
                    ["FTSE", "8,214", "-0.3%", "down"],
                    ["BTC", "$105k", "+4.1%", "up"],
                    ["EUR/USD", "1.092", "-0.2%", "down"],
                    ["Gold", "$2,811", "+0.6%", "up"]
                  ].map(([name, value, change, dir]) => (
                    <div className="market-item" key={name}>
                      <div className="market-name">{name}</div>
                      <div className="market-val">{value}</div>
                      <div className={`market-change ${dir}`}>{dir === "up" ? "▲" : "▼"} {change}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="sidebar-block">
              <div className="section-header">
                <div className="section-title">Weather</div>
                <div className="section-line" />
              </div>
              <div className="weather">
                <div className="weather-temp">{weather.temp}</div>
                <div>
                  <div className="weather-city">{weather.city}</div>
                  <div className="weather-desc">{weather.desc}</div>
                </div>
                <div style={{ fontSize: 30 }}>🌤</div>
              </div>
            </div>

            <div className="sidebar-block">
              <div className="section-header">
                <div className="section-title">By Region</div>
                <div className="section-line" />
              </div>
              <div className="filter-grid">
                {derivedRegions.map((region) => (
                  <button
                    key={region}
                    className={`filter-btn ${activeRegion === region ? "active" : ""}`}
                    onClick={() => setActiveRegion(activeRegion === region ? null : region)}
                  >
                    {region}
                  </button>
                ))}
              </div>
            </div>

            <div className="sidebar-block">
              <div className="section-header">
                <div className="section-title">Topics</div>
                <div className="section-line" />
              </div>
              <div className="tag-wrap">
                {derivedTags.map((tag) => (
                  <button
                    key={tag}
                    className={`tag-btn ${activeTag === tag ? "active" : ""}`}
                    onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="sidebar-block">
              <div className="section-header">
                <div className="section-title">Generated Posts</div>
                <div className="section-line" />
              </div>
              <div className="generated-list">
                {generatedPosts.length ? (
                  generatedPosts.map((post) => (
                    <div className="generated-post" key={`${post.category}-${post.generatedAt}`}>
                      <h4>{post.title}</h4>
                      <small>{post.category} · {new Date(post.generatedAt).toLocaleString()}</small>
                      <p style={{ marginBottom: 0, marginTop: 8, fontSize: 14, lineHeight: 1.6 }}>{post.content}</p>
                    </div>
                  ))
                ) : (
                  <div className="sidebar-card">No generated posts yet. Run the GitHub Actions workflow or local generation script.</div>
                )}
              </div>
            </div>
          </aside>
        </div>

        <div className="footer-strip">
          © 2026 The Daily Globe · Powered by AI · Updated continuously · Scheduled editorial generation enabled
        </div>
      </div>
    </>
  );
}
