import type { FlowDiagramDef } from "../types";

export const LEVEL4_FLOWS: Record<string, FlowDiagramDef> = {
  "speculative-decoding": {
    width: 940,
    height: 308,
    title: "Draft fast, verify in parallel — mathematically lossless speedup",
    subtitle: "A tiny model guesses 4 tokens ahead; the big model checks ALL 4 in a single forward pass.",
    legend: [
      { label: "Fast draft model", tone: "amber" },
      { label: "Big target verifies", tone: "violet" },
      { label: "Accepted (kept!)", tone: "emerald" },
      { label: "Rejected (fixed)", tone: "rose", kind: "dashed" },
    ],
    groups: [
      { x: 24, y: 24, w: 356, h: 110, label: "1 · Small draft model (cheap & fast)", tone: "amber", style: "warn" },
      { x: 404, y: 24, w: 236, h: 198, label: "2 · Big model (1 pass!)", tone: "violet", style: "zone" },
      { x: 666, y: 24, w: 250, h: 214, label: "3 · Exact output", tone: "emerald", style: "good" },
    ],
    visuals: [
      { type: "text", x: 470, y: 274, text: "Output distribution is 100% IDENTICAL to running the big model alone — verification guarantees lossless quality (~3.4 tok/pass!)", size: 10.2, tone: "emerald", align: "middle", mono: true },
    ],
    nodes: [
      { id: "draft", x: 42, y: 60, w: 118, h: 54, kind: "gpu", label: "Draft model", sub: "small · fast", tone: "amber", explain: "Or extra draft heads (Medusa/EAGLE) on the same model. Must share the big model's tokenizer." },
      { id: "d1", x: 184, y: 68, w: 38, h: 38, kind: "token", label: "t1", tone: "emerald", explain: "Guess #1 — checked in parallel alongside t2, t3, t4." },
      { id: "d2", x: 229, y: 68, w: 38, h: 38, kind: "token", label: "t2", tone: "emerald", explain: "Guess #2 — predictable code/phrases accept almost every time." },
      { id: "d3", x: 274, y: 68, w: 38, h: 38, kind: "token", label: "t3", tone: "rose", dashed: true, explain: "First wrong guess — discarded along with anything after it." },
      { id: "d4", x: 319, y: 68, w: 38, h: 38, kind: "token", label: "t4", tone: "rose", dashed: true, explain: "After t3 disagrees, t4 is thrown away too so quality stays exact." },
      { id: "big", x: 424, y: 64, w: 196, h: 68, kind: "gpu", label: "Big Target Verifier", sub: "checks ALL 4 guesses\nin ONE forward pass", tone: "violet", explain: "Verifying 4 tokens together costs almost the same memory read as generating 1 token!" },
      { id: "ok", x: 460, y: 152, w: 124, h: 56, kind: "decision", label: "Agree?", tone: "cyan", explain: "Accept/reject rule guarantees the output distribution matches the target model mathematically." },
      { id: "keep", x: 686, y: 62, w: 208, h: 54, kind: "end", label: "Keep t1, t2 + fix t3'", sub: "3 tokens from 1 big pass!", tone: "emerald", explain: "Even the rejection step emits the big model's own corrected token t3' for free!" },
      { id: "rej", x: 686, y: 146, w: 208, h: 54, kind: "metric", label: "Discard t3, t4", sub: "resume drafting at t3'", tone: "rose", explain: "Best speedup happens at low batch / latency-sensitive traffic (ITL drops 2–3×)." },
    ],
    edges: [
      { from: "draft", to: "d1", flow: true, tone: "amber" },
      { from: "d4", to: "big", fromSide: "right", toSide: "left", flow: true, tone: "violet", label: "4 guesses" },
      { from: "big", to: "ok", fromSide: "bottom", toSide: "top", flow: true, tone: "cyan" },
      { from: "ok", to: "keep", fromSide: "right", toSide: "left", via: [[648, 180], [648, 89]], flow: true, tone: "emerald", label: "YES + fix", emphasis: "strong" },
      { from: "ok", to: "rej", fromSide: "right", toSide: "left", flow: true, dashed: true, tone: "rose", label: "after 1st miss" },
      { from: "rej", to: "draft", fromSide: "bottom", toSide: "bottom", via: [[790, 236], [101, 236]], dashed: true, flow: true, tone: "amber", label: "draft next 4 tokens" },
    ],
  },

  "disaggregated-serving": {
    width: 940,
    height: 310,
    title: "Disaggregated serving: separate Prefill GPUs from Decode GPUs",
    subtitle: "Because the two phases interfere and want different hardware, split them into independently scaled pools.",
    legend: [
      { label: "Prefill pool (compute)", tone: "amber" },
      { label: "Fast KV transfer", tone: "violet" },
      { label: "Decode pool (bandwidth)", tone: "cyan" },
    ],
    groups: [
      { x: 164, y: 24, w: 226, h: 214, label: "Prefill Pool (e.g. 3×)", sub: "compute-tuned", tone: "amber", style: "warn" },
      { x: 540, y: 24, w: 226, h: 214, label: "Decode Pool (e.g. 1×)", sub: "bandwidth-tuned", tone: "cyan", style: "zone" },
    ],
    visuals: [
      { type: "bracket", x1: 164, x2: 390, y: 256, height: 10, label: "Scale up for long prompts", tone: "amber" },
      { type: "bracket", x1: 540, x2: 766, y: 256, height: 10, label: "Scale up for long replies", tone: "cyan" },
      { type: "text", x: 470, y: 290, text: "No giant prefill ever lands on a decode GPU → smooth TTFT AND smooth ITL tails simultaneously!", size: 10.5, tone: "emerald", align: "middle", mono: true },
    ],
    nodes: [
      { id: "req", x: 24, y: 102, w: 108, h: 62, kind: "user", label: "Requests", sub: "16K prompt\n100 tok out", tone: "rose", explain: "Long prompts would choke monolithic GPUs and stall every streaming user's token rhythm." },
      { id: "pf1", x: 186, y: 62, w: 182, h: 46, kind: "gpu", label: "Prefill GPU A", sub: "compute-bound FLOPs", tone: "amber", explain: "Dedicated solely to parallel prompt reading and building KV caches fast." },
      { id: "pf2", x: 186, y: 120, w: 182, h: 46, kind: "gpu", label: "Prefill GPU B", sub: "zero decode stalls", tone: "amber", explain: "Document-heavy traffic? Simply add more prefill GPUs without overpaying for decode." },
      { id: "pf3", x: 186, y: 178, w: 182, h: 44, kind: "gpu", label: "Prefill GPU C", tone: "amber", explain: "Independent scaling matches the exact ratio of input tokens to output tokens." },
      { id: "pipe", x: 418, y: 84, w: 94, h: 98, kind: "storage", label: "KV\nTransfer", sub: "RDMA /\nNVLink", tag: "CRITICAL", tone: "violet", explain: "Built KV cache ships over ultra-fast fabric. Transfer must be fast enough not to erase the gains!" },
      { id: "d1", x: 562, y: 82, w: 182, h: 52, kind: "gpu", label: "Decode GPU 1", sub: "steady smooth ITL", tone: "cyan", explain: "Never interrupted by a surprise 32K prefill landing mid-stream." },
      { id: "d2", x: 562, y: 152, w: 182, h: 52, kind: "gpu", label: "Decode GPU 2", sub: "high mem bandwidth", tone: "cyan", explain: "Can even run on different hardware optimized for memory bandwidth & capacity." },
      { id: "out", x: 802, y: 102, w: 114, h: 62, kind: "end", label: "Tokens\nstream", sub: "tight SLOs", tone: "emerald", explain: "Price: much higher operational complexity — shines primarily at large scale." },
    ],
    edges: [
      { from: "req", to: "pf1", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "amber" },
      { from: "req", to: "pf2", fromSide: "right", toSide: "left", route: "straight", flow: true, tone: "amber" },
      { from: "req", to: "pf3", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "amber" },
      { from: "pf1", to: "pipe", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "violet" },
      { from: "pf2", to: "pipe", fromSide: "right", toSide: "left", route: "straight", flow: true, tone: "violet", label: "KV" },
      { from: "pf3", to: "pipe", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "violet" },
      { from: "pipe", to: "d1", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "cyan", emphasis: "strong" },
      { from: "pipe", to: "d2", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "cyan" },
      { from: "d1", to: "out", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "emerald" },
      { from: "d2", to: "out", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "emerald" },
    ],
  },

  "kv-aware-routing": {
    width: 940,
    height: 308,
    title: "KV-aware routing: balance cache affinity against queue delay",
    subtitle: "Score every replica by expected latency — cache hit savings MINUS waiting line cost — not blindly chasing hits!",
    legend: [
      { label: "Prefix index lookup", tone: "violet", kind: "cylinder" },
      { label: "Overloaded (hot spot)", tone: "rose" },
      { label: "Winner route", tone: "emerald" },
    ],
    groups: [
      { x: 468, y: 24, w: 448, h: 222, label: "Fleet of GPU replicas (different cache & queue states)", tone: "cyan", style: "zone" },
    ],
    visuals: [
      { type: "text", x: 470, y: 276, text: "Score = Prefill saved by KV hit − Queue wait time  →  if Replica A's queue is 2s, idle Replica B (1.5s prefill) WINS!", size: 10.5, tone: "emerald", align: "middle", mono: true },
    ],
    nodes: [
      { id: "req", x: 24, y: 108, w: 138, h: 62, kind: "user", label: "Request", sub: "10K shared doc\nprefix hash #7f", tone: "cyan", explain: "Incoming request arrives with a conversation history or system prompt prefix." },
      { id: "router", x: 212, y: 94, w: 146, h: 90, kind: "decision", label: "KV-Aware\nRouter", tone: "amber", explain: "Weighs BOTH where the prefix KV cache lives AND how long each replica's queue is right now." },
      { id: "idx", x: 212, y: 204, w: 146, h: 52, kind: "storage", label: "Prefix Index", sub: "what's cached where", tone: "violet", explain: "Shared map tracking prefix locations — must stay fresh because replicas evict old blocks." },
      { id: "a", x: 494, y: 54, w: 204, h: 52, kind: "gpu", label: "Replica A · HIT ✓", sub: "2.0s queue wait!", tone: "rose", explain: "Has the cache, but everyone was routed here → overloaded hot spot (2.0s total)!" },
      { id: "b", x: 494, y: 118, w: 204, h: 52, kind: "gpu", label: "Replica B · MISS ✗", sub: "0s queue · 1.5s prefill", tone: "emerald", tag: "WINNER", explain: "Idle replica beats overloaded A in this example (1.5s < 2.0s) despite missing the cache!" },
      { id: "c", x: 494, y: 182, w: 204, h: 52, kind: "gpu", label: "Replica C · HIT ✓", sub: "if 200ms queue → wins!", tone: "cyan", explain: "Best of both worlds when healthy: cache hit + short queue = ultra-low TTFT." },
      { id: "res", x: 746, y: 108, w: 148, h: 64, kind: "end", label: "Lowest\nexpected TTFT", sub: "smart trade-off", tone: "emerald", explain: "Fleet-wide cache hit rates soar WITHOUT melting a single popular replica." },
    ],
    edges: [
      { from: "req", to: "router", flow: true, tone: "cyan", label: "hash #7f" },
      { from: "router", to: "idx", fromSide: "bottom", toSide: "top", both: true, dashed: true, flow: true, tone: "violet", label: "lookup" },
      { from: "router", to: "a", fromSide: "right", toSide: "left", route: "curve", dashed: true, flow: false, tone: "rose", label: "2.0s" },
      { from: "router", to: "b", fromSide: "right", toSide: "left", route: "straight", flow: true, tone: "emerald", label: "1.5s ✓", emphasis: "strong" },
      { from: "router", to: "c", fromSide: "right", toSide: "left", route: "curve", dashed: true, flow: true, tone: "cyan", label: "if light" },
      { from: "b", to: "res", flow: true, tone: "emerald", emphasis: "strong" },
    ],
  },

  "expert-parallelism": {
    width: 940,
    height: 312,
    title: "Expert parallelism (MoE): route each token to just 2 of 64 specialists",
    subtitle: "Total memory holds ALL 200B parameters across GPUs, while per-token compute acts like a tiny ~10B model.",
    legend: [
      { label: "MoE gating router", tone: "amber", kind: "diamond" },
      { label: "Active chosen expert", tone: "emerald" },
      { label: "Idle skipped expert", tone: "muted", kind: "dashed" },
    ],
    groups: [
      { x: 356, y: 24, w: 344, h: 214, label: "All-to-all dispatch across GPUs (64 experts)", tone: "violet", style: "zone" },
    ],
    visuals: [
      { type: "text", x: 470, y: 274, text: "Risk: hot experts! If everyone picks Expert 3, GPU 0 melts while GPUs 1–3 sit idle — needs capacity limits & load balancing.", size: 10.2, tone: "rose", align: "middle", mono: true },
    ],
    nodes: [
      { id: "tok", x: 24, y: 100, w: 104, h: 60, kind: "token", label: "Token x\n(MoE layer)", tone: "cyan", explain: "Each token enters the sparse Mixture-of-Experts layer independently." },
      { id: "gate", x: 168, y: 88, w: 130, h: 84, kind: "decision", label: "Router\nTop-2", tone: "amber", explain: "Tiny gating network scores all 64 experts and dispatches the token only to the best 2!" },
      { id: "g0", x: 382, y: 54, w: 138, h: 40, kind: "gpu", label: "GPU 0 · E1–E16", tone: "emerald", tag: "CHOSEN", explain: "Token travels over fast interconnect to whichever GPU hosts Expert #3." },
      { id: "g1", x: 382, y: 104, w: 138, h: 40, kind: "gpu", label: "GPU 1 · E17–E32", tone: "muted", dashed: true, explain: "Skipped for this token! Different tokens keep other GPUs busy concurrently." },
      { id: "g2", x: 382, y: 154, w: 138, h: 40, kind: "gpu", label: "GPU 2 · E33–E48", tone: "emerald", tag: "CHOSEN", explain: "Active compute stays tiny (~10B active of 200B+ total parameters)." },
      { id: "g3", x: 542, y: 104, w: 138, h: 40, kind: "gpu", label: "GPU 3 · E49–E64", tone: "muted", dashed: true, explain: "All 64 experts must STILL stay loaded in GPU memory even when skipped." },
      { id: "comb", x: 738, y: 96, w: 176, h: 68, kind: "end", label: "Combine outputs", sub: "weighted sum of\nTop-2 experts", tone: "emerald", explain: "All-to-all sends results back to merge into the token's vector before the next layer." },
    ],
    edges: [
      { from: "tok", to: "gate", flow: true, tone: "cyan" },
      { from: "gate", to: "g0", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "emerald", label: "E3", emphasis: "strong" },
      { from: "gate", to: "g2", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "emerald", label: "E41", emphasis: "strong" },
      { from: "gate", to: "g1", fromSide: "right", toSide: "left", dashed: true, flow: false, tone: "muted" },
      { from: "g0", to: "comb", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "emerald" },
      { from: "g2", to: "comb", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "emerald" },
    ],
  },

  goodput: {
    width: 940,
    height: 306,
    title: "Goodput: raw throughput filtered by your latency deadline (SLO)",
    subtitle: "Answers delivered too late to matter don't count — pushing past saturation collapses goodput!",
    legend: [
      { label: "Raw output", tone: "amber" },
      { label: "On-time (Goodput ✓)", tone: "emerald" },
      { label: "Late / missed SLO", tone: "rose", kind: "dashed" },
    ],
    groups: [
      { x: 24, y: 24, w: 892, h: 178, label: "The honest capacity filter", tone: "cyan", style: "zone" },
    ],
    visuals: [
      { type: "bar", x: 48, y: 240, w: 396, h: 14, pct: 95, tone: "emerald", label: "At 20 req/s (healthy load)", value: "19/20 in SLO → Goodput = 19" },
      { type: "bar", x: 496, y: 240, w: 396, h: 14, pct: 40, tone: "rose", label: "At 40 req/s (overloaded!)", value: "only 8/40 in SLO → Goodput = 8!" },
      { type: "text", x: 470, y: 280, text: "Past saturation, throughput keeps looking high on charts while actual happy users collapse!", size: 10.5, tone: "rose", align: "middle", mono: true },
    ],
    nodes: [
      { id: "load", x: 42, y: 84, w: 122, h: 58, kind: "user", label: "Traffic load", sub: "req/s piling in", tone: "cyan", explain: "Adding more users boosts raw throughput at first — until queues explode." },
      { id: "gpu", x: 204, y: 82, w: 158, h: 62, kind: "gpu", label: "GPU System", sub: "Raw Throughput\n(counts ALL work)", tone: "amber", explain: "A system boasting huge tokens/sec might just be batching aggressively with 10s waits." },
      { id: "gate", x: 410, y: 66, w: 156, h: 94, kind: "decision", label: "TTFT < 500ms\n& ITL < 50ms?", tone: "cyan", explain: "Service-Level Objective (SLO) gate. Only requests meeting BOTH tail promises pass!" },
      { id: "good", x: 632, y: 46, w: 262, h: 56, kind: "end", label: "GOODPUT (counted!)", sub: "delivered fast · happy user", tone: "emerald", explain: "The single honest metric tying latency, throughput, and user experience together." },
      { id: "bad", x: 632, y: 122, w: 262, h: 56, kind: "metric", label: "WASTED (late / timed out)", sub: "cold pizza · user gave up", tone: "rose", dashed: true, explain: "Tokens produced after the user abandoned the tab still cost full GPU money." },
    ],
    edges: [
      { from: "load", to: "gpu", flow: true, tone: "cyan" },
      { from: "gpu", to: "gate", flow: true, tone: "amber", label: "all outputs" },
      { from: "gate", to: "good", fromSide: "right", toSide: "left", via: [[598, 113], [598, 74]], flow: true, tone: "emerald", label: "YES", emphasis: "strong" },
      { from: "gate", to: "bad", fromSide: "right", toSide: "left", via: [[598, 113], [598, 150]], dashed: true, flow: true, tone: "rose", label: "LATE" },
    ],
  },
};
