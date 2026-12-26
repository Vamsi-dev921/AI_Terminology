import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIST = path.join(ROOT, "dist");
const SITE_URL = (process.env.SITE_URL || process.env.VITE_SITE_URL || "https://learn.veltous.com").replace(/\/$/, "");
const TODAY = new Date().toISOString().slice(0, 10);

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function trimDesc(text, max = 158) {
  const clean = String(text).replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

async function loadDataModule() {
  const out = await build({
    entryPoints: [path.join(ROOT, "src/data.ts")],
    bundle: true,
    format: "esm",
    platform: "node",
    write: false,
  });
  const code = out.outputFiles[0].text;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;
  return import(dataUrl);
}

function replaceMeta(html, { title, description, url, jsonLd, noscriptHtml, assetPrefix }) {
  let out = html;

  if (assetPrefix !== "./") {
    out = out.replace(/(["'(])\.\/(assets\/|favicon\.svg|icon-192\.png|icon-512\.png|site\.webmanifest|og-image\.png)/g, `$1${assetPrefix}$2`);
  }

  out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  out = out.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(description)}" />`);
  out = out.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${esc(url)}" />`);
  out = out.replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${esc(url)}" />`);
  out = out.replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${esc(title)}" />`);
  out = out.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${esc(description)}" />`);
  out = out.replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${esc(`${SITE_URL}/og-image.png`)}" />`);
  out = out.replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${esc(title)}" />`);
  out = out.replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${esc(description)}" />`);
  out = out.replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/, `<meta name="twitter:image" content="${esc(`${SITE_URL}/og-image.png`)}" />`);

  if (jsonLd) {
    out = out.replace(
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`,
    );
  }

  if (noscriptHtml) {
    if (out.includes("<noscript>")) {
      out = out.replace(/<noscript>[\s\S]*?<\/noscript>/, `<noscript>${noscriptHtml}</noscript>`);
    } else {
      out = out.replace('<div id="root"></div>', `<div id="root"></div>\n    <noscript>${noscriptHtml}</noscript>`);
    }
  }

  return out;
}

function writePage(relDir, html) {
  const targetDir = path.join(DIST, relDir);
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, "index.html"), html, "utf8");
}

async function main() {
  const templatePath = path.join(DIST, "index.html");
  if (!fs.existsSync(templatePath)) {
    throw new Error("dist/index.html not found — run `vite build` first.");
  }
  const template = fs.readFileSync(templatePath, "utf8");
  const { TOPICS, LEVELS, LIFECYCLE, GLOSSARY_EXTRA } = await loadDataModule();

  // 1. Pre-render every individual lesson at /lessons/<id>/index.html
  for (const t of TOPICS) {
    const url = `${SITE_URL}/lessons/${t.id}/`;
    const desc = trimDesc(`${t.tagline}. ${t.explain[0] ?? ""}`);
    const relatedLinks = t.connects
      .map((cid) => TOPICS.find((x) => x.id === cid))
      .filter(Boolean)
      .map((c) => `<li><a href="../${esc(c.id)}/">${esc(c.title)}</a></li>`)
      .join("");

    const lessonHtml = replaceMeta(template, {
      title: `${t.title} — AI Inference Engineering | Veltous`,
      description: desc,
      url,
      assetPrefix: "../../",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "LearningResource",
        name: `${t.title} — AI Inference Engineering`,
        description: t.tagline,
        url,
        inLanguage: "en",
        isAccessibleForFree: true,
        educationalLevel: LEVELS[t.level]?.name ?? "AI Engineering",
        author: { "@type": "Person", name: "Vamsi Devnath" },
        isPartOf: { "@type": "Course", name: "AI Inference Engineering", url: `${SITE_URL}/` },
      },
      noscriptHtml: `<article style="max-width:760px;margin:2rem auto;padding:0 1rem;font-family:system-ui,sans-serif;line-height:1.65">
        <p><a href="../../">← All 29 lessons</a> · ${esc(LEVELS[t.level]?.name ?? "")}</p>
        <h1>${esc(t.title)}</h1>
        <p><strong>${esc(t.tagline)}</strong></p>
        ${t.explain.map((p) => `<p>${esc(p)}</p>`).join("\n")}
        <h2>Analogy</h2>
        <p>${esc(t.analogy)}</p>
        <h2>Example: ${esc(t.exampleTitle)}</h2>
        <p>${esc(t.example)}</p>
        <h2>Trade-offs</h2>
        <ul>${t.tradeoffs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <h2>Check yourself</h2>
        <p><strong>${esc(t.check.q)}</strong></p>
        <ul>${t.check.options.map((o) => `<li>${esc(o)}</li>`).join("")}</ul>
        <p><em>Answer: ${esc(t.check.options[t.check.answer])} — ${esc(t.check.why)}</em></p>
        ${relatedLinks ? `<h2>Connected lessons</h2><ul>${relatedLinks}</ul>` : ""}
      </article>`,
    });
    writePage(`lessons/${t.id}`, lessonHtml);
  }

  // 2. Pre-render /lifecycle/, /glossary/, /quiz/
  writePage(
    "lifecycle",
    replaceMeta(template, {
      title: "One Prompt's Journey — AI Inference Engineering | Veltous",
      description: "Follow one LLM prompt end to end across 7 stages: gateway, tokenization, batching, prefill, KV cache, decode loop, streaming, and billing.",
      url: `${SITE_URL}/lifecycle/`,
      assetPrefix: "../",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        headline: "One Prompt's Journey — End-to-End LLM Inference Lifecycle",
        url: `${SITE_URL}/lifecycle/`,
        author: { "@type": "Person", name: "Vamsi Devnath" },
      },
      noscriptHtml: `<main style="max-width:760px;margin:2rem auto;padding:0 1rem;font-family:system-ui,sans-serif;line-height:1.6">
        <p><a href="../">← All 29 lessons</a></p>
        <h1>One Prompt's Journey</h1>
        ${LIFECYCLE.map((s) => `<h2>${esc(s.title)}</h2><p>${esc(s.body)}</p>`).join("\n")}
      </main>`,
    }),
  );

  writePage(
    "glossary",
    replaceMeta(template, {
      title: "AI Inference Glossary — AI Inference Engineering | Veltous",
      description: "Searchable glossary of 29 core AI inference concepts plus SLO, VRAM, all-reduce, MoE, NVLink, RadixAttention, and chunked prefill.",
      url: `${SITE_URL}/glossary/`,
      assetPrefix: "../",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "DefinedTermSet",
        name: "AI Inference Engineering Glossary",
        url: `${SITE_URL}/glossary/`,
      },
      noscriptHtml: `<main style="max-width:760px;margin:2rem auto;padding:0 1rem;font-family:system-ui,sans-serif;line-height:1.6">
        <p><a href="../">← All 29 lessons</a></p>
        <h1>AI Inference Glossary</h1>
        <dl>${GLOSSARY_EXTRA.map((g) => `<dt><strong>${esc(g.term)}</strong></dt><dd>${esc(g.def)}</dd>`).join("")}</dl>
      </main>`,
    }),
  );

  writePage(
    "quiz",
    replaceMeta(template, {
      title: "20-Point AI Inference Quiz — AI Inference Engineering | Veltous",
      description: "Test yourself on 20 core AI inference engineering concepts from Easy (Tokens, Latency) to Most Difficult (Speculative Decoding, Goodput).",
      url: `${SITE_URL}/quiz/`,
      assetPrefix: "../",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "Quiz",
        name: "AI Inference Engineering 20-Point Self-Score Quiz",
        url: `${SITE_URL}/quiz/`,
      },
      noscriptHtml: `<main style="max-width:760px;margin:2rem auto;padding:0 1rem;font-family:system-ui,sans-serif;line-height:1.6">
        <p><a href="../">← All 29 lessons</a></p>
        <h1>The 20-Point AI Inference Quiz</h1>
        <p>Enable JavaScript to take the interactive 20-question quiz with per-level scoring.</p>
      </main>`,
    }),
  );

  // 3. Upgrade dist/sitemap.xml from 1 URL → all 33 real URLs
  const urls = [
    { loc: `${SITE_URL}/`, priority: "1.0", freq: "weekly" },
    { loc: `${SITE_URL}/lifecycle/`, priority: "0.9", freq: "monthly" },
    { loc: `${SITE_URL}/glossary/`, priority: "0.8", freq: "monthly" },
    { loc: `${SITE_URL}/quiz/`, priority: "0.8", freq: "monthly" },
    ...TOPICS.map((t) => ({
      loc: `${SITE_URL}/lessons/${t.id}/`,
      priority: t.level <= 4 ? "0.9" : "0.7",
      freq: "monthly",
    })),
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${esc(u.loc)}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${u.freq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>
`;
  fs.writeFileSync(path.join(DIST, "sitemap.xml"), sitemap, "utf8");

  console.log(`SEO prerender complete: ${TOPICS.length} lesson pages + 3 section pages + 33-URL sitemap.xml (${SITE_URL})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
