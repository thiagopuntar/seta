# Project Guide

## Product
- Build a progressive web application for tracking archery athletes.
- All user-facing copy, labels, validation messages, dates, and number formatting must be Brazilian Portuguese (`pt-BR`).
- Source code, identifiers, class names, method names, database objects, and domain model names must be English.
- Use the BrasilArco website as visual inspiration: confident Brazilian sport identity, deep green, warm neutral backgrounds, gold accents, editorial hierarchy, and clear competition/results presentation. Do not copy its logo, text, or proprietary assets.
- Prioritize responsive layouts, accessible controls, and touch-friendly interactions.

## Architecture
- Use Next.js App Router, React, and strict TypeScript.
- Keep route UI in `src/app`; place reusable UI and domain code in dedicated `src/components`, `src/domain`, and `src/lib` modules as they are introduced.
- Keep domain logic independent of React and Supabase. Use English domain terminology.
- Use Supabase only through `src/lib/supabase`; never expose a service role key in browser code. Validate environment variables at integration boundaries.
- Start with server components. Add client components only when interaction or browser APIs require them.
- PWA files belong in `public`; make offline behavior explicit and avoid caching private athlete data.

## Commit shortcut
- When the user sends `cc` as a standalone Codex prompt, treat it as an instruction to review and commit the current repository changes. Inspect `git status` and the diffs for tracked and untracked files, then stage the reviewable changes present in the working tree and commit them.
- Exclude secrets, credentials, and clearly generated or unrelated artifacts. If a file cannot be reviewed or its inclusion is ambiguous, leave it unstaged and explain why.
- Write a concise commit message using the Conventional Commits format (`type(scope): summary` when a scope is useful). Commit without asking for confirmation; report the message and any files left unstaged.

## Quality
- After every implementation, add or update unit and end-to-end tests for the changed behavior. Review the existing relevant tests to confirm they still cover the current behavior; fix tests that have become invalid or are failing because of the implementation.
- Before finishing any task that changes the project, run the full verification suite:
  - `npm run lint`
  - `npm run typecheck`
  - `npm test` (unit suite)
  - `npm run test:e2e` (browser end-to-end suite; required, do not skip)
  - `npm run build`
- Resolve failures caused by the change before finishing. If an environment constraint prevents a check from running, state which check failed to run and why.
- Use Vitest and Testing Library for unit/component tests. Use Playwright for browser end-to-end coverage.
- Both test suites must pass as part of the full verification suite; install Playwright Chromium with `npx playwright install chromium` when it is missing.
- Keep tests deterministic and avoid real Supabase/network calls in unit tests.
- Format user-facing dates and numbers with `pt-BR` locale APIs.
- Do not add dependencies without first explaining why they are needed.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
