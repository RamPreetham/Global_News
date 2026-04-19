import { promises as fs } from "fs";
import path from "path";
import OpenAI from "openai";

const filePath = path.join(process.cwd(), "data", "generated-posts.json");

const categoryConfig = [
  { key: "general", label: "World" },
  { key: "business", label: "Financial" },
  { key: "technology", label: "Technology" },
  { key: "sports", label: "Sports" },
  { key: "entertainment", label: "Entertainment" },
  { key: "science", label: "Education" }
];

async function fetchHeadlines(category: string) {
  const endpoint = process.env.NEWS_API_BASE_URL || "https://newsapi.org/v2/top-headlines";
  const country = process.env.NEXT_PUBLIC_DEFAULT_COUNTRY || "us";

  if (!process.env.NEWS_API_KEY) {
    return [
      `Fallback headline for ${category}: add NEWS_API_KEY to fetch live content.`,
      `The Daily Globe uses scheduled generation to keep category posts fresh.`
    ];
  }

  const res = await fetch(
    `${endpoint}?country=${country}&category=${encodeURIComponent(category)}&pageSize=8`,
    {
      headers: {
        "X-Api-Key": process.env.NEWS_API_KEY
      },
      cache: "no-store"
    }
  );

  if (!res.ok) {
    throw new Error(`News fetch failed for ${category}`);
  }

  const data = await res.json();
  return (data.articles || [])
    .filter((a: any) => a?.title)
    .slice(0, 8)
    .map((a: any) => a.title);
}

async function generatePost(label: string, headlines: string[]) {
  if (!process.env.OPENAI_API_KEY) {
    return {
      title: `${label} Briefing`,
      content: `OpenAI generation is disabled until OPENAI_API_KEY is configured. Top headlines queued: ${headlines.slice(0, 3).join(" | ")}`
    };
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const response = await client.responses.create({
    model: "gpt-4.1-mini",
    input: [
      {
        role: "system",
        content: [
          {
            type: "input_text",
            text:
              "You are an editorial writer for The Daily Globe. Generate one short customized category post. Write a sharp headline and a concise 2-paragraph briefing. Avoid markdown bullets."
          }
        ]
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: `Category: ${label}\nHeadlines:\n${headlines.map((h) => `- ${h}`).join("\n")}`
          }
        ]
      }
    ]
  });

  const text = response.output_text || `${label} update unavailable.`;
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const title = lines[0]?.replace(/^#+\s*/, "") || `${label} Briefing`;
  const content = lines.slice(1).join("\n\n") || text;

  return { title, content };
}

export async function generateAndPersistPosts() {
  const generatedAt = new Date().toISOString();
  const posts = [];

  for (const item of categoryConfig) {
    const headlines = await fetchHeadlines(item.key);
    const generated = await generatePost(item.label, headlines);
    posts.push({
      category: item.label,
      generatedAt,
      title: generated.title,
      content: generated.content
    });
  }

  const payload = { generatedAt, posts };

  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(payload, null, 2), "utf-8");

  return payload;
}
