# jaebeenlee.com

Personal technical portfolio and AI systems engineering blog for `jaebeenlee.com`.

Built with Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict), Tailwind CSS v4, local MDX (`gray-matter` + `@mdx-js/mdx` + `rehype-pretty-code` / `shiki`), and Playwright smoke tests.

## Local Development

Install dependencies and the Playwright Chromium binary:

```bash
npm install
npx playwright install chromium
```

Start the development server on `http://localhost:3000`:

```bash
npm run dev
```

## Verification Commands

```bash
npm run lint
npm run typecheck
npm run build
npm run test:e2e
```

Playwright starts an isolated Next.js dev server on port `3100` by default (`reuseExistingServer: false`) so `npm run test:e2e` does not collide with local services on port `3000`. Override the port if needed:

```bash
PLAYWRIGHT_PORT=3200 npm run test:e2e
```

## Authoring Content

- Blog posts: `content/posts/<slug>.mdx`
  - Required frontmatter: `title`, `summary`, `publishedAt` (`YYYY-MM-DD`)
  - Optional frontmatter: `category` (string, defaults to `"General"`; used to group posts into wiki-style sections and the top Contents index on `/blog`), `updatedAt`, `tags` (string array), `featured` (boolean)
- Projects: `content/projects/<slug>.mdx`
  - Required frontmatter: `title`, `summary`, `publishedAt`, `role`, `status`
  - Optional frontmatter: `stack` (string array), `featured` (boolean), `repoUrl`, `liveUrl`

Slugs must match `/^[a-z0-9-]+$/`. Routes are statically generated via `generateStaticParams` with `dynamicParams = false`, and `/sitemap.xml`, `/robots.txt`, and `/rss.xml` update automatically on build.

## Playwright MCP Configuration (Optional)

> **Note:** For v1, Playwright MCP setup is documented here only; this repository does not modify `~/.gemini/config/mcp_config.json`.

If you want an agent to interactively inspect the local site with `@playwright/mcp@latest`, add a server entry scoped strictly to localhost with isolated browser state:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": [
        "-y",
        "@playwright/mcp@latest",
        "--isolated",
        "--allowed-origins",
        "http://localhost:3000;http://127.0.0.1:3000"
      ]
    }
  }
}
```

## Deployment (Vercel + Cloudflare DNS-only)

1. Import `ejaebeen/jaebeenlee.com` in Vercel (framework preset: **Next.js**, default `npm run build` command, no environment variables required for v1).
2. Verify the preview deployment URL before pointing the apex domain.
3. Add `jaebeenlee.com` (and optionally `www.jaebeenlee.com` redirecting to apex) under **Project Settings → Domains** in Vercel.
4. In Cloudflare DNS, add the `A` / `CNAME` records requested by Vercel with proxy status set to **DNS only (grey cloud)** so Vercel can issue and renew TLS certificates directly.
5. Wait for Vercel to report valid SSL/TLS and verify `https://jaebeenlee.com`, `/sitemap.xml`, `/robots.txt`, and `/rss.xml`.

### Pre-Launch Checklist

- Configure email forwarding for `hello@jaebeenlee.com` (e.g., Cloudflare Email Routing).
- Replace or expand the starter MDX entries under `content/posts/` and `content/projects/`.
