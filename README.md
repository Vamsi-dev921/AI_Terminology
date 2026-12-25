# Introduction to AI 🧠

An interactive guide to how AI models actually work — not just inference, the
whole picture: tokens, weights, latency, memory, serving tricks, and the
frontier research, in plain English.

**29 lessons · 4 levels · 9 bonus lessons · a 20-point self-score quiz**

## What's inside

- **Level 1 · Easy** — Tokens, Model Weights, Latency, Throughput, Context Window
- **Level 2 · A Little Bit Difficult** — Batching, KV Cache, Quantization,
  Time to First Token, Inter-Token Latency
- **Level 3 · Read the Docs** — Continuous Batching, Prefill vs Decode,
  Prefix Caching, Paged Attention, Tensor Parallelism
- **Level 4 · Most Difficult** — Speculative Decoding, Disaggregated Serving,
  KV-Aware Routing, Expert Parallelism, Goodput
- **Bonus Lessons** — 9 extra lessons: what inference is, the inference
  engine, metrics, cache optimization & GQA, serving infrastructure, model
  routing, cost optimization, diffusion models, and running models locally

Every lesson has:

- 🎛️ an **interactive diagram** you can play with (sliders, steppers, live numbers)
- 🔢 a **numeric example** with real arithmetic
- 💡 an analogy, ⚖️ trade-offs, and 🧩 links to connected topics
- 🧠 a **check question** with instant feedback

Plus:

- 🔄 **One prompt's journey** — the end-to-end lifecycle, stage by stage
- 🔍 **Glossary & search** across all lessons and supporting terms
- 🏆 **The 20-point quiz** — one question per core term, Easy first,
  Most Difficult last, with a per-level score breakdown

Progress (learned lessons + best quiz score) is saved in your browser's
`localStorage` — no account, no server.

## Run it locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Build & deploy

```bash
npm run build    # typechecks, then builds to dist/
npm run preview  # serve the production build locally
```

The build uses a relative base path, so `dist/` can be hosted from any
static host or sub-path. A GitHub Actions workflow
(`.github/workflows/deploy.yml`) deploys to **GitHub Pages** on every push
to `main` — enable it once under **Settings → Pages → Build and deployment →
Source: GitHub Actions**.

## Tech

React 19 · TypeScript · Vite · Tailwind CSS v4. No backend; all lesson
content lives in `src/data.ts` and every diagram in `src/diagrams.tsx`.

---

Built by **Vamsi Devnath**.
