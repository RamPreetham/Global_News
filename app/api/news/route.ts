import { NextRequest, NextResponse } from "next/server";

type NewsApiArticle = {
  title?: string;
  description?: string;
  author?: string;
  publishedAt?: string;
  source?: { name?: string };
};

const REGION_BY_CATEGORY: Record<string, string> = {
  general: "Americas",
  business: "Americas",
  technology: "Europe",
  sports: "Europe",
  entertainment: "Americas",
  science: "Asia-Pac",
  health: "Africa"
};

const TAGS_BY_CATEGORY: Record<string, string[]> = {
  general: ["Elections", "Security"],
  business: ["Markets", "Inflation", "Trade"],
  technology: ["AI Policy", "Semiconductors", "Cybersecurity"],
  sports: ["Sports", "Highlights"],
  entertainment: ["Streaming", "Film", "Music"],
  science: ["Education", "Science", "Space"],
  health: ["Health", "WHO"]
};

const fallbackByCategory: Record<string, any[]> = {
  general: [
    {
      category: "World",
      title: "Global leaders meet for urgent talks as markets and diplomacy react in tandem",
      description: "Governments moved quickly to contain spillover effects while analysts assessed regional and economic risk.",
      author: "Global Desk",
      publishedAt: new Date().toISOString(),
      source: "The Daily Globe",
      region: "Americas",
      topicTags: ["Security", "Elections"]
    }
  ],
  business: [
    {
      category: "Financial",
      title: "Investors digest inflation signals as traders rebalance ahead of central-bank guidance",
      description: "Rate expectations and sector rotation dominated the morning session.",
      author: "Markets Desk",
      publishedAt: new Date().toISOString(),
      source: "The Daily Globe",
      region: "Americas",
      topicTags: ["Markets", "Inflation"]
    }
  ],
  technology: [
    {
      category: "Technology",
      title: "AI compliance moves from pilot phase to operational reality across major enterprises",
      description: "Legal, security, and product teams are reshaping release practices around new requirements.",
      author: "Technology Desk",
      publishedAt: new Date().toISOString(),
      source: "The Daily Globe",
      region: "Europe",
      topicTags: ["AI Policy", "Cybersecurity"]
    }
  ],
  sports: [
    {
      category: "Sports",
      title: "Title races tighten as clubs and contenders head into decisive fixtures",
      description: "A run of close finishes has reshaped expectations across multiple competitions.",
      author: "Sports Desk",
      publishedAt: new Date().toISOString(),
      source: "The Daily Globe",
      region: "Europe",
      topicTags: ["Sports", "Highlights"]
    }
  ],
  entertainment: [
    {
      category: "Entertainment",
      title: "Streaming platforms lean on big-franchise momentum to sustain subscriber growth",
      description: "Executives are doubling down on premium releases and cross-platform audiences.",
      author: "Entertainment Desk",
      publishedAt: new Date().toISOString(),
      source: "The Daily Globe",
      region: "Americas",
      topicTags: ["Streaming", "Film"]
    }
  ],
  science: [
    {
      category: "Education",
      title: "Universities and labs expand digital learning and research alliances",
      description: "Institutions are putting AI fluency, remote access, and interdisciplinary work at the center of new programs.",
      author: "Education Desk",
      publishedAt: new Date().toISOString(),
      source: "The Daily Globe",
      region: "Asia-Pac",
      topicTags: ["Education", "Science"]
    }
  ]
};

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const category = url.searchParams.get("category") || "general";
  const country = process.env.NEXT_PUBLIC_DEFAULT_COUNTRY || "us";

  if (!process.env.NEWS_API_KEY) {
    return NextResponse.json({ articles: fallbackByCategory[category] || fallbackByCategory.general, fallback: true });
  }

  try {
    const endpoint = process.env.NEWS_API_BASE_URL || "https://newsapi.org/v2/top-headlines";
    const apiUrl = `${endpoint}?country=${country}&category=${encodeURIComponent(category)}&pageSize=10`;

    const res = await fetch(apiUrl, {
      headers: {
        "X-Api-Key": process.env.NEWS_API_KEY
      },
      next: { revalidate: 1800 }
    });

    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`NewsAPI failed: ${detail}`);
    }

    const data = await res.json();
    const articles = (data.articles || [])
      .filter((article: NewsApiArticle) => article?.title)
      .map((article: NewsApiArticle) => ({
        category:
          category === "business" ? "Financial" :
          category === "science" ? "Education" :
          category.charAt(0).toUpperCase() + category.slice(1),
        title: article.title,
        description: article.description,
        author: article.author || article.source?.name || "News Desk",
        publishedAt: article.publishedAt,
        source: article.source?.name || "NewsAPI",
        region: REGION_BY_CATEGORY[category] || "Americas",
        topicTags: TAGS_BY_CATEGORY[category] || ["World"]
      }));

    return NextResponse.json({ articles: articles.length ? articles : (fallbackByCategory[category] || fallbackByCategory.general) });
  } catch (error) {
    return NextResponse.json({ articles: fallbackByCategory[category] || fallbackByCategory.general, fallback: true });
  }
}
