# jaebeenlee.com

Personal technical portfolio and AI systems engineering blog for `jaebeenlee.com`.

Built with Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict), Tailwind CSS v4, local MDX (`gray-matter` + `@mdx-js/mdx` + `rehype-pretty-code` / `shiki`), and Playwright smoke tests.

## Local Development

Node.js is pinned to `26.x` via [`.nvmrc`](.nvmrc) and `package.json` (`engines.node`) to align local development, GitHub Actions CI, and Vercel's runtime.

Install dependencies and the Playwright Chromium binary:

```bash
npm ci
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
npm run test:smoke
npm run test:e2e
```

- `npm run test:smoke` runs the zero-dependency Node 26 production HTTP smoke test (`scripts/smoke.ts`) against an existing `.next` build on `127.0.0.1:3101` (`reuseExistingServer: false`-style isolated server that fails fast if `.next/BUILD_ID` is missing). Override the port with `SMOKE_PORT`:

  ```bash
  SMOKE_PORT=3201 npm run test:smoke
  ```

- `npm run test:e2e` runs local Playwright Chromium E2E tests against an isolated Next.js dev server on port `3100` (`reuseExistingServer: false`) so it does not collide with local services on port `3000`. Override the port if needed:

  ```bash
  PLAYWRIGHT_PORT=3200 npm run test:e2e
  ```

## Continuous Integration (GitHub Actions)

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs a single `CI` job on `pull_request` (`main`), `push` (`main`), and `workflow_dispatch`:

- Uses `ubuntu-latest`, read-only `contents: read` permissions, and concurrency cancellation for stale pull request runs (never cancelling `main`).
- Sets up Node.js 26 from `.nvmrc` with npm caching.
- Runs `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build`, and `npm run test:smoke`.

Playwright browser E2E tests (`npm run test:e2e`) intentionally stay local-only and are not installed or run in GitHub Actions to keep CI fast and lightweight.

## Authoring Content

- Blog posts: `content/posts/<slug>.mdx`
  - Required frontmatter: `title`, `summary`, `publishedAt` (`YYYY-MM-DD`)
  - Optional frontmatter: `category` (string, defaults to `"General"`; used to group posts into wiki-style sections and the top Contents index on `/blog`), `updatedAt`, `tags` (string array), `featured` (boolean)
- Projects: `content/projects/<slug>.mdx`
  - Required frontmatter: `title`, `summary`, `publishedAt`, `role`, `status`
  - Optional frontmatter: `stack` (string array), `featured` (boolean), `repoUrl`, `liveUrl`
- Sloppie (raw AI prompt-and-output provenance logs): `content/sloppie/<slug>.md`
  - Required frontmatter: `title`, `date` (ISO `YYYY-MM-DD`), `model`, `status` (`kept` | `salvaged` | `discarded` | `refuted`), `verdict`
  - Optional frontmatter: `tags` (string array), `setup` (key-value map of run/model settings)
  - Required body sections: `## Prompt` and `## Output`; optional `## Note` (human margin note)
  - Intentionally marked `noindex, follow` and excluded from `/sitemap.xml` and `/rss.xml`

Slugs must match `/^[a-z0-9-]+$/`. Routes are statically generated via `generateStaticParams` with `dynamicParams = false`, and `/sitemap.xml`, `/robots.txt`, and `/rss.xml` update automatically on build (excluding `/sloppie`).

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

Deployments are managed via Vercel's native Git integration — every pull request receives a preview deployment, and merges to `main` deploy to production automatically. Vercel selects Node.js `26.x` from `package.json` (`engines.node`), while local `nvm` and GitHub Actions read `.nvmrc`, with no Vercel CLI deploy step or Vercel tokens stored in GitHub Actions.

`main` is protected by a GitHub branch protection ruleset requiring pull requests (0 required approving reviews for solo-repo / `pr-gate` compatibility), passing `CI` status checks, and blocking force pushes and branch deletion.

1. Import `ejaebeen/jaebeenlee.com` in Vercel (framework preset: **Next.js**, default `npm run build` command, no environment variables required for v1).
2. Verify the preview deployment URL before pointing the apex domain.
3. Add `jaebeenlee.com` (and optionally `www.jaebeenlee.com` redirecting to apex) under **Project Settings → Domains** in Vercel.
4. In Cloudflare DNS, add the `A` / `CNAME` records requested by Vercel with proxy status set to **DNS only (grey cloud)** so Vercel can issue and renew TLS certificates directly.
5. Wait for Vercel to report valid SSL/TLS and verify `https://jaebeenlee.com`, `/sitemap.xml`, `/robots.txt`, and `/rss.xml`.

### Pre-Launch Checklist

- Configure email forwarding for `hello@jaebeenlee.com` (e.g., Cloudflare Email Routing).
- Replace or expand the starter MDX entries under `content/posts/` and `content/projects/`.
