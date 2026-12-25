import { useEffect } from "react";
import { LEVELS, type Topic } from "./data";

export type SeoView =
  | { kind: "home" }
  | { kind: "topic"; id: string; step: number }
  | { kind: "lifecycle" }
  | { kind: "glossary" }
  | { kind: "quiz" };

const DEFAULT_TITLE =
  "AI Inference Engineering — Interactive LLM Serving & Systems Guide | Veltous";
const DEFAULT_DESCRIPTION =
  "An interactive 29-lesson guide to how LLMs and AI models run in production: tokens, weights, KV cache, quantization, continuous batching, paged attention, speculative decoding, and a 20-point quiz.";

function setMetaDescription(content: string) {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "description";
    document.head.appendChild(meta);
  }
  meta.content = content;
}

export function usePageSeo(view: SeoView, activeTopic?: Topic) {
  useEffect(() => {
    let title = DEFAULT_TITLE;
    let description = DEFAULT_DESCRIPTION;

    if (view.kind === "topic" && activeTopic) {
      const levelName = LEVELS[activeTopic.level]?.name ?? "Lesson";
      title = `${activeTopic.title} (${levelName}) · AI Inference Engineering | Veltous`;
      const summary = activeTopic.explain[0]?.slice(0, 145).trim() ?? "";
      description = `${activeTopic.title}: ${activeTopic.tagline}. ${summary}`;
    } else if (view.kind === "lifecycle") {
      title = "One Prompt's Journey · AI Inference Lifecycle | Veltous";
      description =
        "Follow a single LLM prompt end-to-end from tokenization and queue scheduling through prefill, KV cache, autoregressive decode, and billing.";
    } else if (view.kind === "glossary") {
      title = "AI Inference Glossary · 29 Lessons & Serving Metrics | Veltous";
      description =
        "Searchable glossary of production LLM inference concepts: tokens, TTFT, ITL, throughput, goodput, KV cache, GQA, continuous batching, PagedAttention, and MoE.";
    } else if (view.kind === "quiz") {
      title = "AI Inference 20-Point Quiz · Test Your Serving Knowledge | Veltous";
      description =
        "Score yourself out of 20 across four difficulty levels covering LLM weights, KV cache math, batching, tensor parallelism, and frontier inference.";
    }

    document.title = title;
    setMetaDescription(description);
  }, [view.kind, activeTopic]);
}
