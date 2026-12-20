# Launch post — Charis

## X / Twitter

I gave an open-weight LLM raw SQL tools over a live fashion catalog — 209,000 products — and built a stylist on top of it.

Meet Charis 👗

→ "linen shirts under ₹2k" → real products, real prices, real discounts, as swipeable cards
→ zero hallucinated products: a server-side guard catches fakes and retries
→ gpt-oss-120b on Groq + remote MCP. No RAG, no embeddings, no glue code
→ mobile-first, one process to deploy (or Vercel in one click)

Open source: github.com/myselfshravan/charis-ai

## LinkedIn

**I built an AI stylist that shops a real catalog of 209,000 products — and never makes one up.**

Most "AI shopping assistants" are a chatbot glued to a search box. Charis is different: it hands an open-weight model (gpt-oss-120b on Groq) typed SQL tools over a live fashion catalog through the Model Context Protocol, and lets the model decide what to query.

What you get:
• Ask in plain language — "trending Zara deals", "linen shirts under ₹2,000" — and get real product cards with prices, discounts, images and links.
• A fabrication guard on the server: if the model "answers" without hitting the catalog, or slips in a placeholder link, Charis retries or refuses. No fake products, ever.
• A mobile-first UI that feels like an app: safe-area aware, no iOS zoom, persistent chat history.
• All secrets server-side. One Node process, a Docker image, or a Vercel deploy.

The entire agent loop is ~230 lines of framework-agnostic JavaScript shared by an Express server and a serverless function. That's how small a production-grade AI agent can be when the model gets real tools.

Code: github.com/myselfshravan/charis-ai

#AI #LLM #MCP #Groq #React #OpenSource
