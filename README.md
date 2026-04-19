# The Daily Globe — GitHub Ready

This project is a Next.js news frontend with:
- dynamic news loading from NewsAPI
- OpenAI-powered ask bar
- scheduled category post generation
- GitHub Actions workflow every 4 hours
- generated content persisted in `data/generated-posts.json`

## 1) Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Then open `http://localhost:3000`.

## 2) Required secrets

For local development, put these in `.env.local`:

```bash
OPENAI_API_KEY=your_openai_api_key_here
NEWS_API_KEY=your_newsapi_key_here
NEWS_API_BASE_URL=https://newsapi.org/v2/top-headlines
NEXT_PUBLIC_DEFAULT_COUNTRY=us
CRON_SECRET=use_a_long_random_string
```

## 3) GitHub repository secrets

In your GitHub repo, add these secrets or environment secrets:

- `OPENAI_API_KEY`
- `NEWS_API_KEY`
- `NEWS_API_BASE_URL`
- `NEXT_PUBLIC_DEFAULT_COUNTRY`

Recommended values:
- `NEWS_API_BASE_URL=https://newsapi.org/v2/top-headlines`
- `NEXT_PUBLIC_DEFAULT_COUNTRY=us`

## 4) Scheduled generation

This repo includes:

`.github/workflows/generate-posts.yml`

It runs:
- every 4 hours with an offset schedule (`17 */4 * * *`)
- manually through `workflow_dispatch`

It also includes:
- concurrency protection
- commit-back of `data/generated-posts.json`

## 5) Manual generation

Run locally:

```bash
npm run generate:posts
```

## 6) Deploying

You can deploy the app to Vercel or another Node-compatible host.

If you deploy on Vercel:
- add the same environment variables in the Vercel project settings
- the app UI will fetch live headlines from `/api/news`
- the AI ask bar will call `/api/ask-news`

## 7) Notes

- `NewsAPI` requires its own key. OpenAI alone cannot fetch live news headlines.
- The GitHub Action is ideal for scheduled post generation.
- The generated posts file is committed back to the repo so the frontend can display recent editorial posts without needing a database.
