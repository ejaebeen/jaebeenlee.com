<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:repo-rules -->

## Pull request previews (repo rule)

This site deploys through Vercel's native GitHub integration: every pull
request gets a Vercel preview deployment, and merges to `main` deploy to
production at `https://jaebeenlee.com`.

**Every PR in this repo must say where the new version can be viewed.**

When opening or updating a PR:

1. After `gh pr create`, find the Vercel preview URL in the `vercel` bot's
   comment on the PR (`gh pr view <num> --comments`): the **Preview** link in
   the deployment table (format `https://jaebeenlee-com-git-<branch-slug>-jbl23.vercel.app`).
   The `Vercel Preview Comments` check run completes once that comment
   appears; if it is not there yet, re-check shortly before giving up.
2. Add the URL to the PR description under a `## Preview` heading
   (`gh pr edit <num> --body-file <file>`).
3. Include the same URL in the handoff message to the user.

Never describe a PR as ready for review without the preview URL, or an
explicit note that the Vercel deployment is still pending.

<!-- END:repo-rules -->
