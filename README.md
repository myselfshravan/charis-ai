# Charis — an AI stylist that shops a live catalog of 209k products

**Ask for "linen shirts under ₹2,000" and Charis queries a real fashion catalog through MCP, then hands back swipeable product cards — prices, discounts, images, links. Zero hallucinated products. Mobile-first. One process to deploy.**

![CI](https://github.com/myselfshravan/charis-ai/actions/workflows/ci.yml/badge.svg)

## What it does

- **Talks shopping, answers with real data.** Every product answer comes from live tool calls into the `fashion-explore` MCP server — ~209k products, price history, brands, sources.
- **Renders products as cards, everything else as Markdown.** The agent replies with prose plus a typed JSON product block; the UI splits them into a card grid (with discount badges) and rich Markdown (tables, lists, links).
- **Refuses to make things up.** The backend detects fabricated replies — product cards without a catalog tool call, placeholder `example.com` URLs — and retries, or fails loudly instead of showing fake products.
- **Feels like an app on your phone.** `100dvh` layout, safe-area insets, 16px inputs (no iOS zoom), big touch targets, vertical cards that never scroll sideways. Chat history persists per device.
- **Keeps every secret server-side.** The browser only ever talks to `/api/chat`; the Groq key and MCP token never leave the server.

## Why it's cool

Most "AI shopping assistants" are a chatbot glued to a product search box. Charis gives a frontier open-weight model (`openai/gpt-oss-120b` on Groq) **direct, typed SQL tools over a real catalog** via Groq's remote-MCP support — no RAG pipeline, no embeddings, no glue code. The model decides which queries to run, the server polices the output, the UI turns it into a storefront. The whole agent loop is ~230 lines of framework-agnostic JS shared by an Express server *and* a Vercel function.

## How it works

```mermaid
flowchart LR
  U[Phone / browser<br/>React + Tailwind] -- POST /api/chat --> S[chat-core.js<br/>Express or Vercel fn]
  S -- Responses API + MCP tool --> G[Groq<br/>gpt-oss-120b]
  G -- typed SQL tools --> M[(fashion-explore MCP<br/>~209k products)]
  M --> G
  G -- prose + json product block --> S
  S -- fabrication check / retry --> U
  U -- parseReply --> C[Product cards + Markdown]
```

1. `src/lib/api.ts` posts the chat history to `/api/chat` (or a built-in offline stub when `VITE_API_URL` is empty).
2. `server/chat-core.js` calls Groq's Responses API with the `fashion-explore` MCP attached as a remote tool (`require_approval: "never"`).
3. The model runs as many catalog queries as it needs, then answers with one sentence plus a fenced JSON array of products.
4. The server checks for fabrication and retries once on botched tool calls; analytics (PostHog) is prod-only and bounded so it never delays a reply.
5. `src/lib/products.ts` splits the reply into product cards and Markdown.

## Quickstart

**See it in 30 seconds — no keys needed** (offline demo data):

```bash
npm install
npm run dev:web           # http://localhost:5173
```

**Run it for real** against Groq + the MCP:

```bash
cp .env.example .env      # fill in GROQ_API_KEY (and MCP_AUTH_TOKEN if the MCP has auth on)
npm run dev               # web on :5173, API on :8787 (Vite proxies /api)
```

## Where the keys go

All secrets live in `.env` (gitignored, **server-side only**):

| Var | What |
| --- | --- |
| `GROQ_API_KEY` | Your Groq key — https://console.groq.com/keys |
| `GROQ_BASE_URL` | `https://api.groq.com/openai/v1` |
| `GROQ_MODEL` | `openai/gpt-oss-120b` (any tool-use model) |
| `MCP_URL` | `https://fashion-mcp.droidvm.dev/mcp` |
| `MCP_AUTH_TOKEN` | Bearer token for the MCP server |
| `PORT` | Backend port (default `8787`) |

⚠️ Never give these a `VITE_` prefix and never put them in frontend code — `VITE_*` vars are bundled
into the browser. Only `VITE_API_URL` (just the path `/api/chat`) is a frontend var.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Frontend + backend together (HMR + `--watch`) |
| `npm run dev:web` | Frontend only (offline stub if `VITE_API_URL` is empty) |
| `npm run dev:api` | Backend only |
| `npm run build` | Type-check + production build to `dist/` |
| `npm start` | Production server: serves `dist/` + `/api/chat` on one port |
| `npm test` | Unit tests (Vitest): reply parsing, discounts, fabrication detection |
| `npm run lint` | ESLint |

## Deploy to production

The app ships as a **single Node process**: once `dist/` exists, `server/index.js` serves the built
frontend *and* the `/api/chat` endpoint.

```bash
npm ci
npm run build
npm start          # serves on :8787  (set PORT to change)
```

Provide the same env vars (`GROQ_API_KEY`, `MCP_AUTH_TOKEN`, …) via your platform's secret manager —
no `.env` file needed in prod (the server reads `process.env` directly).

### Docker

```bash
docker build -t charis .
docker run -p 8787:8787 \
  -e GROQ_API_KEY=... \
  -e MCP_AUTH_TOKEN=... \
  charis
```

Works as-is on Railway, Render, Fly.io, a VPS, or any container host.

### Vercel (recommended)

The repo is Vercel-ready: the frontend deploys as a static Vite build and `/api/chat` runs as a
serverless function (`api/chat.js`) — both share `server/chat-core.js`. `vercel.json` sets the
build, bakes in `VITE_API_URL=/api/chat`, and raises the function timeout to 60s (Groq + MCP turns
take ~10–20s; Hobby caps at 60s).

1. Import the GitHub repo at [vercel.com/new](https://vercel.com/new) (it auto-detects Vite).
2. In **Project → Settings → Environment Variables**, add the secrets (these are NOT in the repo):

   | Variable | Required | Notes |
   | --- | --- | --- |
   | `GROQ_API_KEY` | ✅ | Your Groq key |
   | `MCP_AUTH_TOKEN` | ➖ | Bearer token for the MCP (if its auth is on) |
   | `GROQ_MODEL` | ➖ | Defaults to `openai/gpt-oss-120b` |
   | `MCP_URL` | ➖ | Defaults to the fashion-explore URL |
   | `POSTHOG_API_KEY` | ➖ | Enables analytics; omit to disable |

3. Deploy. Charis is live, frontend + API on one domain.

> The fashion-explore MCP must be publicly reachable from Vercel's servers (it is, via the
> Cloudflare tunnel) — see the auth/DNS note in the MCP docs if you switch profiles.

### Mobile

The UI is mobile-first: `100dvh` layout, safe-area insets for notches/home-bars, 16px inputs (no iOS
zoom), large touch targets, and the agent returns **vertical product cards** (not wide tables) so
phones never scroll sideways. Add it to a home screen and it behaves like an app.

## Project layout

```
server/chat-core.js   the agent: Groq Responses API + MCP, fabrication guard, analytics (holds secrets)
server/index.js       Express wrapper; also serves dist/ in production
api/chat.js           Vercel serverless wrapper around the same core
src/
  lib/api.ts          frontend client → POST /api/chat (offline stub fallback)
  lib/products.ts     split replies into product cards + Markdown, discounts, ₹ formatting
  lib/storage.ts      chat history in localStorage
  hooks/useSessions.ts  session-aware chat store (new chat, history, abort)
  components/chat/    ChatPanel, MessageList, MessageBubble, ProductCard/Grid, SessionList, ChatInput, Markdown
  components/ui/      shadcn primitives
tests/                Vitest specs
```

To change the agent's behaviour, edit `SYSTEM_PROMPT` in `server/chat-core.js`. To swap the model, set `GROQ_MODEL`.

## Tech stack

**Frontend:** Vite 5 · React 18 · TypeScript · Tailwind CSS · shadcn/ui (Radix) · Framer Motion · react-markdown + GFM
**Backend:** Node 20+ · Express · Vercel Functions · Groq Responses API with remote MCP tools · PostHog (server-side)
**Model:** `openai/gpt-oss-120b` on Groq
**Quality:** Vitest · ESLint · GitHub Actions CI
