# Mergio snapshot: Huddle

This is a **frozen copy** of [aurorascharff/next16-team-chat](https://github.com/aurorascharff/next16-team-chat)
at commit `c25840f`, used for the Mergio **JavaScript / TypeScript · Chat track, Level 2**.
It is MIT licensed, copyright Aurora Scharff: the original `LICENSE` stays in place.
The first commit here is the original code, unchanged. Its full history is in the original project:
it is left out here because it is a 100 MB download.
Mergio is not affiliated with the original project.

## What Mergio changed

| Change                                                                                                            | Why                                                       |
| ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| SQLite instead of PostgreSQL (`prisma/`, `prisma.config.ts`, `lib/prisma-client.ts`, three queries, `generated/`) | No database to install                                    |
| No outside AI: `lib/moderation.ts` removed, and Huddle Bot gives one fixed answer                                 | Your messages stay on your computer, and no key is needed |
| Sample messages always look recent                                                                                | Search only covers the last 30 days                       |
| npm instead of pnpm; Next.js 16.5.3 instead of a preview version                                                  | The tools you already have, and a finished release        |
| Next.js no longer adds instructions for AI tools (`next.config.ts`, `AGENTS.md`)                                  | Your files stay as they are                               |
| Tests in `tests/screens/` and `tests/app/`, `vitest.config.mts` and `npm test`                                    | Fast tests that need no browser or server                 |
| `.github/workflows/mergio-check.yml` replaces the original workflow                                               | One simple check on every PR                              |
| `.agents/` and `skills-lock.json` removed                                                                         | Instructions for AI tools, not needed here                |

The screens themselves were not changed. Anything odd you find there was in the original.

## Run it

Needs Node.js 22.18 or newer. No accounts, no keys.

```bash
npm ci
npm run db:setup     # makes prisma/dev.db with sample people and messages
npm test             # Starting state: 13 passed
npm run dev          # the app at http://localhost:3000 (the first page takes a while)
```

You are signed in as Aurora. To be someone else, use the arrows next to your name.
Huddle Bot posts by itself about once a minute while the app is open.

Now and then the app shows a red `Hydration failed` message after you reload. The original does
this too: the page repairs itself, so you can close the message and carry on.

To start over with fresh sample data, stop the app and run `npm run db:setup` again.

## Two kinds of tests

- `tests/screens/`: one screen with a **fake server**. The test decides what the server answers.
- `tests/app/`: a screen with the app's **real server code** and an empty database in memory.
  Use it when your change reaches the server. `tests/app/messages.test.tsx` shows how.

Write your own tests in `tests/learner/`.

`npm run test:e2e` runs the original project's own browser tests. You don't need them for Mergio.
