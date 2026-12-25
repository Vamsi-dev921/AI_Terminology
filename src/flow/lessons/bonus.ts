import type { FlowDiagramDef } from "../types";

export const BONUS_FLOWS: Record<string, FlowDiagramDef> = {
  "what-is-inference": {
    width: 940,
    height: 300,
    title: "Training writes the textbook once · Inference answers questions forever",
    subtitle: "Same model math, opposite pressures: training optimizes fixed cluster throughput; inference optimizes live cost & latency.",
    legend: [
      { label: "Training (fixed cost)", tone: "amber" },
      { label: "Frozen checkpoint", tone: "violet", kind: "cylinder" },
      { label: "Inference (forever)", tone: "emerald" },
    ],
    groups: [
      { x: 24, y: 24, w: 344, h: 204, label: "1 · Training (weeks · $10M once)", sub: "weights update", tone: "amber", style: "warn" },
      { x: 400, y: 24, w: 516, h: 204, label: "2 · Inference (ms · paid forever)", sub: "weights frozen", tone: "emerald", style: "good" },
    ],
    visuals: [
      { type: "text", x: 470, y: 266, text: "At scale: 100M req/mo × $0.002 = $200K/mo every month — over years, inference spend dwarfs training!", size: 10.5, tone: "emerald", align: "middle", mono: true },
    ],
    nodes: [
      { id: "data", x: 44, y: 74, w: 112, h: 58, kind: "io", label: "Massive\ndataset", tone: "amber", explain: "Books, web, code — fed through giant batches to maximize GPU utilization." },
      { id: "gpu", x: 188, y: 74, w: 158, h: 58, kind: "gpu", label: "Train cluster", sub: "backprop + errors", tone: "amber", explain: "Computes loss and adjusts billions of numbers iteratively for weeks." },
      { id: "loop", x: 188, y: 158, w: 158, h: 38, kind: "badge", label: "Update weights loop", tone: "amber", explain: "This learning loop stops completely once the model is released." },
      { id: "chk", x: 422, y: 66, w: 132, h: 90, kind: "storage", label: "Frozen Model", sub: "checkpoint\n(read-only)", tag: "FROZEN", tone: "violet", explain: "Your chat does NOT retrain the model; only temporary activations & KV cache change." },
      { id: "req", x: 590, y: 64, w: 120, h: 48, kind: "user", label: "Live prompt", tone: "cyan", explain: "Inference runs on datacenter GPUs, laptops, or phones — one request at a time." },
      { id: "fwd", x: 590, y: 136, w: 120, h: 54, kind: "gpu", label: "Forward pass", sub: "no backprop", tone: "emerald", explain: "Pure forward math with frozen weights: fast, repeatable, and cheaper per pass." },
      { id: "ans", x: 756, y: 92, w: 138, h: 66, kind: "end", label: "Streamed\nanswer", sub: "billed / token", tone: "emerald", explain: "Shaving 20% off inference cost saves millions across a product's lifetime." },
    ],
    edges: [
      { from: "data", to: "gpu", flow: true, tone: "amber" },
      { from: "gpu", to: "loop", fromSide: "bottom", toSide: "top", flow: true, tone: "amber" },
      { from: "loop", to: "gpu", fromSide: "left", toSide: "left", via: [[172, 177], [172, 103]], dashed: true, flow: true, tone: "amber" },
      { from: "gpu", to: "chk", flow: true, tone: "violet", label: "freeze", emphasis: "strong" },
      { from: "chk", to: "fwd", fromSide: "right", toSide: "left", flow: true, tone: "violet" },
      { from: "req", to: "fwd", fromSide: "bottom", toSide: "top", flow: true, tone: "cyan" },
      { from: "fwd", to: "ans", fromSide: "right", toSide: "left", flow: true, tone: "emerald", emphasis: "strong" },
    ],
  },

  "inference-engine": {
    width: 940,
    height: 306,
    title: "Inside the inference engine (vLLM · TensorRT-LLM · SGLang · llama.cpp)",
    subtitle: "The model is the engine block; the inference engine is the whole car multiplying speed on the exact same GPU.",
    legend: [
      { label: "API / stream", tone: "cyan" },
      { label: "Engine tricks", tone: "emerald" },
      { label: "GPU hardware", tone: "amber" },
    ],
    groups: [
      { x: 214, y: 24, w: 468, h: 210, label: "Inference engine runtime (same GPU, 10× smarter!)", tone: "emerald", style: "good" },
    ],
    visuals: [
      { type: "text", x: 470, y: 268, text: "Naive PyTorch loop: ~200 tok/s  →  Modern engine (vLLM / SGLang / TRT-LLM): several thousand tok/s on identical hardware!", size: 10.4, tone: "emerald", align: "middle", mono: true },
    ],
    nodes: [
      { id: "api", x: 24, y: 98, w: 138, h: 64, kind: "user", label: "API Request", sub: "OpenAI-style\nHTTP / SSE", tone: "cyan", explain: "Your app sends prompts without caring how the engine schedules GPUs underneath." },
      { id: "sched", x: 242, y: 60, w: 184, h: 58, kind: "process", label: "Continuous Batching", sub: "iteration-level scheduler", tone: "emerald", explain: "Swaps finished requests out and new requests in at every single decode step." },
      { id: "kv", x: 462, y: 60, w: 194, h: 58, kind: "storage", label: "Paged KV Manager", sub: "Radix prefix tree reuse", tone: "violet", explain: "Manages 16-token KV cache blocks and shares common prefixes across requests." },
      { id: "kern", x: 242, y: 146, w: 184, h: 58, kind: "process", label: "Optimized Kernels", sub: "FlashAttn · FP8/INT4 · spec", tone: "amber", explain: "Custom fused GPU kernels cut memory trips and launch overhead dramatically." },
      { id: "pick", x: 462, y: 146, w: 194, h: 58, kind: "badge", label: "vLLM · SGLang · TRT-LLM", tone: "cyan", explain: "vLLM = broad default; SGLang = Radix prefix reuse; TRT-LLM = NVIDIA tuned; llama.cpp = laptops/CPU." },
      { id: "gpu", x: 734, y: 66, w: 182, h: 128, kind: "gpu", label: "GPU Hardware", sub: "VRAM: weights + KV\nTensor cores busy\nstreaming tokens", tone: "amber", explain: "The engine turns raw GPU memory + compute into a high-throughput production API." },
    ],
    edges: [
      { from: "api", to: "sched", fromSide: "right", toSide: "left", via: [[190, 130], [190, 89]], flow: true, tone: "cyan" },
      { from: "sched", to: "kv", flow: true, tone: "violet", label: "blocks" },
      { from: "sched", to: "kern", fromSide: "bottom", toSide: "top", flow: true, tone: "amber" },
      { from: "kv", to: "gpu", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "emerald" },
      { from: "kern", to: "gpu", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "amber", emphasis: "strong" },
      { from: "gpu", to: "api", fromSide: "bottom", toSide: "bottom", via: [[825, 244], [93, 244]], dashed: true, flow: true, tone: "cyan", label: "SSE token stream back" },
    ],
  },

  "inference-metrics": {
    width: 940,
    height: 308,
    title: "Where each dashboard metric attaches to the live system",
    subtitle: "Watching only raw throughput ends badly — track TTFT, ITL, goodput, KV pressure, and cost together (p50/p95/p99!).",
    legend: [
      { label: "Request path", tone: "cyan" },
      { label: "Metric probe", tone: "violet" },
      { label: "Tail alert (p99)", tone: "rose", kind: "dashed" },
    ],
    groups: [
      { x: 24, y: 24, w: 892, h: 126, label: "Live serving path with attached probes", tone: "cyan", style: "lane" },
      { x: 24, y: 170, w: 892, h: 118, label: "Health dashboard (check percentiles, NOT just averages!)", tone: "violet", style: "zone" },
    ],
    visuals: [
      { type: "text", x: 470, y: 270, text: "Example diagnosis: TTFT p50 320 ms (fine) vs p99 2.8 s (pain!) + KV 92% full → cache pressure is causing tail queues!", size: 10.2, tone: "rose", align: "middle", mono: true },
    ],
    nodes: [
      { id: "s1", x: 46, y: 66, w: 132, h: 54, kind: "start", label: "Send → Queue", tone: "cyan", explain: "Network arrival and queue wait time before prefill begins." },
      { id: "s2", x: 214, y: 66, w: 146, h: 54, kind: "gpu", label: "Prefill", sub: "build KV cache", tone: "amber", explain: "Prompt reading phase — sets your TTFT responsiveness." },
      { id: "s3", x: 400, y: 66, w: 162, h: 54, kind: "gpu", label: "Decode Loop", sub: "emit token by token", tone: "violet", explain: "Sequential token generation — sets ITL smoothness." },
      { id: "s4", x: 602, y: 66, w: 142, h: 54, kind: "decision", label: "Meets\nSLO?", tone: "emerald", explain: "Filters out slow/timed-out requests to compute true Goodput." },
      { id: "s5", x: 780, y: 66, w: 116, h: 54, kind: "end", label: "Billed\noutput", tone: "emerald", explain: "Business metric tying everything together: $/M successful tokens." },
      { id: "m1", x: 184, y: 202, w: 136, h: 50, kind: "metric", label: "TTFT", sub: "p50 / p95 / p99", tone: "amber", explain: "First-token wait. Averages hide the slowest 1% of angry users!" },
      { id: "m2", x: 344, y: 202, w: 136, h: 50, kind: "metric", label: "ITL / TPOT", sub: "tok/s rhythm", tone: "violet", explain: "Streaming gap between tokens; keep < ~50 ms for reading comfort." },
      { id: "m3", x: 504, y: 202, w: 136, h: 50, kind: "metric", label: "KV % Full", sub: "memory pressure", tone: "rose", explain: "Near 100% KV utilization triggers preemption and tail-latency spikes!" },
      { id: "m4", x: 664, y: 202, w: 230, h: 50, kind: "metric", label: "Goodput & $/1M tok", sub: "in-SLO capacity & unit cost", tone: "emerald", explain: "Double-check every speedup against this full set — no regressions in disguise." },
    ],
    edges: [
      { from: "s1", to: "s2", flow: true, tone: "amber" },
      { from: "s2", to: "s3", flow: true, tone: "violet" },
      { from: "s3", to: "s4", flow: true, tone: "emerald" },
      { from: "s4", to: "s5", flow: true, tone: "emerald" },
      { from: "s2", to: "m1", fromSide: "bottom", toSide: "top", dashed: true, flow: true, tone: "amber" },
      { from: "s3", to: "m2", fromSide: "bottom", toSide: "top", dashed: true, flow: true, tone: "violet" },
      { from: "s3", to: "m3", fromSide: "bottom", toSide: "top", dashed: true, flow: true, tone: "rose" },
      { from: "s4", to: "m4", fromSide: "bottom", toSide: "top", dashed: true, flow: true, tone: "emerald" },
    ],
  },

  "cache-optimization": {
    width: 940,
    height: 312,
    title: "Shrinking the KV cache inside the model: MHA → GQA → MQA",
    subtitle: "Fewer KV heads shared across Query heads slash VRAM proportionally — letting 4× more users fit!",
    legend: [
      { label: "Query head (Q)", tone: "cyan" },
      { label: "KV cache head (memory!)", tone: "violet", kind: "cylinder" },
    ],
    groups: [
      { x: 24, y: 24, w: 282, h: 240, label: "MHA · Classic (1:1)", sub: "huge cache", tone: "rose", style: "bad" },
      { x: 328, y: 24, w: 284, h: 240, label: "GQA · Modern default", sub: "Llama 3 ★", tone: "emerald", style: "good" },
      { x: 634, y: 24, w: 282, h: 240, label: "MQA · Extreme share", sub: "tiny cache", tone: "amber", style: "zone" },
    ],
    visuals: [
      { type: "bar", x: 46, y: 230, w: 238, h: 12, pct: 100, tone: "rose", label: "8K ctx · 32 KV heads", value: "4.2 GB / user" },
      { type: "bar", x: 350, y: 230, w: 240, h: 12, pct: 25, tone: "emerald", label: "8K ctx · 8 KV heads (÷4)", value: "1.05 GB / user" },
      { type: "bar", x: 656, y: 230, w: 238, h: 12, pct: 7, tone: "amber", label: "8K ctx · 1 KV head", value: "~0.13 GB / user" },
      { type: "text", x: 470, y: 286, text: "Bonus levers: FP8/INT8 KV cache quantization (halves again) + sliding-window attention (caps older layers)", size: 10.5, tone: "dim", align: "middle", mono: true },
    ],
    nodes: [
      // MHA
      { id: "mq1", x: 54, y: 58, w: 46, h: 30, kind: "token", label: "Q1", tone: "cyan", explain: "In Multi-Head Attention, every Query head owns its own private K/V notebook." },
      { id: "mq2", x: 54, y: 94, w: 46, h: 30, kind: "token", label: "Q2", tone: "cyan", explain: "Maximum expressiveness, maximum VRAM cost per token." },
      { id: "mq3", x: 54, y: 130, w: 46, h: 30, kind: "token", label: "Q3", tone: "cyan", explain: "4× larger KV cache than GQA — quickly fills GPU memory under long contexts." },
      { id: "mq4", x: 54, y: 166, w: 46, h: 30, kind: "token", label: "Q4", tone: "cyan", explain: "Older transformer design before serving memory became the bottleneck." },
      { id: "mk1", x: 196, y: 56, w: 80, h: 32, kind: "storage", label: "KV 1", tone: "rose", explain: "Dedicated Key/Value cache slot for Q1." },
      { id: "mk2", x: 196, y: 93, w: 80, h: 32, kind: "storage", label: "KV 2", tone: "rose", explain: "Dedicated Key/Value cache slot for Q2." },
      { id: "mk3", x: 196, y: 130, w: 80, h: 32, kind: "storage", label: "KV 3", tone: "rose", explain: "Dedicated Key/Value cache slot for Q3." },
      { id: "mk4", x: 196, y: 167, w: 80, h: 32, kind: "storage", label: "KV 4", tone: "rose", explain: "Dedicated Key/Value cache slot for Q4." },

      // GQA
      { id: "gq1", x: 358, y: 58, w: 46, h: 30, kind: "token", label: "Q1", tone: "cyan", explain: "Grouped-Query Attention: Q1 & Q2 share one KV head like a table of students sharing notes." },
      { id: "gq2", x: 358, y: 94, w: 46, h: 30, kind: "token", label: "Q2", tone: "cyan", explain: "Sweet spot: nearly identical quality to MHA at a fraction of the VRAM." },
      { id: "gq3", x: 358, y: 130, w: 46, h: 30, kind: "token", label: "Q3", tone: "cyan", explain: "Modern default in Llama 3, Qwen, Mistral, and frontier LLMs." },
      { id: "gq4", x: 358, y: 166, w: 46, h: 30, kind: "token", label: "Q4", tone: "cyan", explain: "Q3 & Q4 share KV Group 2 — 4× more users fit in the exact same GPU!" },
      { id: "gk1", x: 498, y: 66, w: 86, h: 48, kind: "storage", label: "KV G1", tone: "emerald", explain: "Shared by Query heads in group 1 — cuts memory & decode bandwidth sharply." },
      { id: "gk2", x: 498, y: 140, w: 86, h: 48, kind: "storage", label: "KV G2", tone: "emerald", explain: "Shared by Query heads in group 2." },

      // MQA
      { id: "xq1", x: 664, y: 58, w: 46, h: 30, kind: "token", label: "Q1", tone: "cyan", explain: "Multi-Query Attention: the entire class shares a SINGLE KV notebook." },
      { id: "xq2", x: 664, y: 94, w: 46, h: 30, kind: "token", label: "Q2", tone: "cyan", explain: "Fastest decode memory reads, smallest possible cache." },
      { id: "xq3", x: 664, y: 130, w: 46, h: 30, kind: "token", label: "Q3", tone: "cyan", explain: "Can cause slight quality/expressiveness loss on complex tasks." },
      { id: "xq4", x: 664, y: 166, w: 46, h: 30, kind: "token", label: "Q4", tone: "cyan", explain: "All Query heads point to the same single KV head." },
      { id: "xk1", x: 804, y: 96, w: 86, h: 66, kind: "storage", label: "1 Shared\nKV Head", tone: "amber", explain: "Tiny footprint — 32× smaller than a 32-head MHA layer!" },
    ],
    edges: [
      { from: "mq1", to: "mk1", flow: true, tone: "rose" },
      { from: "mq2", to: "mk2", flow: true, tone: "rose" },
      { from: "mq3", to: "mk3", flow: true, tone: "rose" },
      { from: "mq4", to: "mk4", flow: true, tone: "rose" },
      { from: "gq1", to: "gk1", route: "curve", flow: true, tone: "emerald" },
      { from: "gq2", to: "gk1", route: "curve", flow: true, tone: "emerald" },
      { from: "gq3", to: "gk2", route: "curve", flow: true, tone: "emerald" },
      { from: "gq4", to: "gk2", route: "curve", flow: true, tone: "emerald" },
      { from: "xq1", to: "xk1", route: "curve", flow: true, tone: "amber" },
      { from: "xq2", to: "xk1", route: "curve", flow: true, tone: "amber" },
      { from: "xq3", to: "xk1", route: "curve", flow: true, tone: "amber" },
      { from: "xq4", to: "xk1", route: "curve", flow: true, tone: "amber" },
    ],
  },

  "serving-infrastructure": {
    width: 940,
    height: 310,
    title: "The full production serving stack — from browser to GPU and back",
    subtitle: "The GPU runs the math; the gateway, router, autoscaler, and telemetry make it a reliable product.",
    legend: [
      { label: "Edge & routing", tone: "cyan" },
      { label: "GPU replica fleet", tone: "amber" },
      { label: "Ops / autoscaling loop", tone: "violet", kind: "dashed" },
    ],
    groups: [
      { x: 526, y: 24, w: 390, h: 176, label: "GPU Replica Pool (VRAM + NVLink)", tone: "amber", style: "warn" },
      { x: 186, y: 214, w: 730, h: 74, label: "Control plane (watch queue & KV usage → autoscale slowly)", tone: "violet", style: "zone" },
    ],
    nodes: [
      { id: "client", x: 24, y: 80, w: 120, h: 60, kind: "user", label: "Your App", sub: "API call", tone: "cyan", explain: "Sends prompt over HTTPS and receives streamed Server-Sent Events (SSE)." },
      { id: "gw", x: 186, y: 76, w: 132, h: 68, kind: "process", label: "API Gateway", sub: "auth · rate limit\nbilling (~5 ms)", tone: "cyan", explain: "Checks API key, enforces quotas, logs usage tokens for billing." },
      { id: "lb", x: 356, y: 72, w: 132, h: 76, kind: "decision", label: "KV-Aware\nRouter", tone: "emerald", explain: "Picks the replica with best blend of cached prefix hit + short queue." },
      { id: "r1", x: 550, y: 58, w: 162, h: 52, kind: "gpu", label: "Replica 1 (vLLM)", sub: "TP=2 · NVLink GPUs", tone: "amber", explain: "GPU memory capacity & bandwidth matter more than raw FLOPs for decode!" },
      { id: "r2", x: 550, y: 124, w: 162, h: 52, kind: "gpu", label: "Replica 2 (vLLM)", sub: "weights + KV blocks", tone: "amber", explain: "Each replica manages its own continuous batch & paged KV pool." },
      { id: "stream", x: 752, y: 80, w: 144, h: 64, kind: "end", label: "SSE Token\nStream", sub: "back to user", tone: "emerald", explain: "Every extra hop adds latency — keep the hot serving path lean." },
      { id: "obs", x: 222, y: 236, w: 226, h: 38, kind: "metric", label: "Metrics · Logs · Traces", tone: "violet", explain: "Tracks TTFT, ITL, queue depth, KV cache %, and error rates in real time." },
      { id: "auto", x: 516, y: 236, w: 368, h: 38, kind: "process", label: "Autoscaler (slow: loading 70B takes minutes!)", tone: "violet", explain: "Because spinning up new GPUs is slow, capacity planning beats reactive scaling." },
    ],
    edges: [
      { from: "client", to: "gw", flow: true, tone: "cyan" },
      { from: "gw", to: "lb", flow: true, tone: "emerald" },
      { from: "lb", to: "r1", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "amber", label: "hit" },
      { from: "lb", to: "r2", fromSide: "right", toSide: "left", route: "curve", dashed: true, flow: true, tone: "amber" },
      { from: "r1", to: "stream", fromSide: "right", toSide: "left", route: "curve", flow: true, tone: "emerald" },
      { from: "r2", to: "stream", fromSide: "right", toSide: "left", route: "curve", dashed: true, flow: true, tone: "emerald" },
      { from: "r2", to: "obs", fromSide: "bottom", toSide: "top", via: [[631, 204], [335, 204]], dashed: true, flow: true, tone: "violet" },
      { from: "obs", to: "auto", dashed: true, flow: true, tone: "violet", label: "scale?" },
      { from: "auto", to: "r2", fromSide: "top", toSide: "right", via: [[730, 204], [730, 150]], dashed: true, flow: true, tone: "violet" },
    ],
  },

  "model-routing": {
    width: 940,
    height: 306,
    title: "Model routing & cascading: small model first, big model only when needed",
    subtitle: "80% of traffic finishes cheaply on the small model; only hard/unsure requests escalate — cutting cost ~4.3×!",
    legend: [
      { label: "Cheap fast path (80%)", tone: "emerald" },
      { label: "Escalation path (20%)", tone: "rose", kind: "dashed" },
      { label: "Decision / check", tone: "amber", kind: "diamond" },
    ],
    groups: [
      { x: 24, y: 24, w: 892, h: 204, label: "Cascade triage flow (like a clinic nurse → specialist)", tone: "cyan", style: "zone" },
    ],
    visuals: [
      { type: "bar", x: 48, y: 256, w: 394, h: 12, pct: 100, tone: "rose", label: "Always big model ($3.00 / 1M)", value: "$3.00 / M" },
      { type: "bar", x: 496, y: 256, w: 396, h: 12, pct: 23, tone: "emerald", label: "80% small ($0.10) + 20% escalate ($3.10)", value: "$0.70 / M (4.3× cheaper!)" },
    ],
    nodes: [
      { id: "req", x: 42, y: 94, w: 120, h: 60, kind: "user", label: "Incoming\nrequest", tone: "cyan", explain: "Easy classification & chat sit mixed with hard coding & multi-step reasoning." },
      { id: "small", x: 206, y: 88, w: 158, h: 72, kind: "gpu", label: "Small Fast Model", sub: "$0.10 / M tokens\ninstant reply", tone: "emerald", explain: "Handles easy traffic super cheaply and fast. (Plain routing decides up front; cascading checks the answer.)" },
      { id: "check", x: 408, y: 76, w: 152, h: 96, kind: "decision", label: "Confident\n& valid?", tone: "amber", explain: "Self-consistency, verifier model, or schema check judges whether the small answer is good enough." },
      { id: "ok", x: 632, y: 50, w: 260, h: 56, kind: "end", label: "Return small answer (80%)", sub: "fast · cheap · great!", tone: "emerald", explain: "No specialist needed — user gets an answer instantly for pennies." },
      { id: "big", x: 632, y: 142, w: 162, h: 60, kind: "gpu", label: "Big Frontier Model", sub: "$3.00 / M tokens", tone: "rose", explain: "Reserved only for the hard 20%. Trade-off: escalated calls pay latency for TWO runs." },
      { id: "out2", x: 822, y: 142, w: 72, h: 60, kind: "end", label: "Hard\nanswer", tone: "violet", explain: "Frontier quality preserved on the tough tail while slashing average spend." },
    ],
    edges: [
      { from: "req", to: "small", flow: true, tone: "cyan" },
      { from: "small", to: "check", flow: true, tone: "amber", label: "draft" },
      { from: "check", to: "ok", fromSide: "right", toSide: "left", via: [[592, 124], [592, 78]], flow: true, tone: "emerald", label: "YES 80%", emphasis: "strong" },
      { from: "check", to: "big", fromSide: "right", toSide: "left", via: [[592, 124], [592, 172]], dashed: true, flow: true, tone: "rose", label: "NO 20%" },
      { from: "big", to: "out2", flow: true, tone: "violet" },
    ],
  },

  "cost-optimization": {
    width: 940,
    height: 306,
    title: "Stacking every lever in this guide: $3.00 → $0.65 per million tokens",
    subtitle: "Each optimization multiplies onto the next — while the honest unit stays cost per successful, in-SLO request.",
    legend: [
      { label: "Baseline spend", tone: "rose" },
      { label: "Optimization lever", tone: "emerald" },
      { label: "Final honest cost", tone: "cyan" },
    ],
    groups: [
      { x: 24, y: 24, w: 892, h: 162, label: "Waterfall of cost levers (illustrative)", tone: "emerald", style: "good" },
    ],
    visuals: [
      { type: "bar", x: 48, y: 214, w: 152, h: 18, pct: 100, tone: "rose", label: "Start (big model)", value: "$3.00" },
      { type: "bar", x: 222, y: 214, w: 152, h: 18, pct: 73, tone: "amber", label: "+ Prefix cache", value: "$2.20" },
      { type: "bar", x: 396, y: 214, w: 152, h: 18, pct: 30, tone: "cyan", label: "+ Model routing", value: "$0.90" },
      { type: "bar", x: 570, y: 214, w: 152, h: 18, pct: 22, tone: "emerald", label: "+ Quant + batch", value: "$0.65" },
      { type: "text", x: 822, y: 223, text: "~4.6× CHEAPER!", size: 12.5, weight: 800, tone: "emerald", align: "middle", mono: true },
      { type: "text", x: 470, y: 274, text: "Trap: cheapest per raw token ≠ cheapest per good answer. Bad quality causes retries & churn!", size: 10.5, tone: "rose", align: "middle", mono: true },
    ],
    nodes: [
      { id: "c0", x: 42, y: 74, w: 132, h: 72, kind: "metric", label: "$3.00 / M", sub: "large model\nno tricks", tone: "rose", explain: "Baseline cost when every prompt hits a big uncached 16-bit model." },
      { id: "c1", x: 204, y: 74, w: 144, h: 72, kind: "process", label: "Prefix Caching", sub: "−40% input cost", tone: "amber", explain: "Prompt discipline is free money: keep stable instructions first so cache hits soar." },
      { id: "c2", x: 378, y: 74, w: 154, h: 72, kind: "process", label: "Model Routing", sub: "70% → small model", tone: "cyan", explain: "Don't send a limousine to deliver a pizza — match task difficulty to model size." },
      { id: "c3", x: 562, y: 74, w: 162, h: 72, kind: "process", label: "Quant + Batching", sub: "4/8-bit + continuous", tone: "emerald", explain: "Fewer bytes + packed GPU slots multiply throughput per rented GPU-hour." },
      { id: "c4", x: 754, y: 74, w: 142, h: 72, kind: "end", label: "$0.65 / M", sub: "in-SLO req\n(~4.6× saved!)", tone: "emerald", explain: "Always measure $/successful in-SLO request, keeping headroom for traffic spikes." },
    ],
    edges: [
      { from: "c0", to: "c1", flow: true, tone: "amber" },
      { from: "c1", to: "c2", flow: true, tone: "cyan" },
      { from: "c2", to: "c3", flow: true, tone: "emerald" },
      { from: "c3", to: "c4", flow: true, tone: "emerald", emphasis: "strong" },
    ],
  },

  "diffusion-inference": {
    width: 940,
    height: 306,
    title: "Diffusion inference: chisel an image out of static, step by step",
    subtitle: "Unlike LLMs (word by word), diffusion refines the ENTIRE image every step: Cost = Steps × Resolution.",
    legend: [
      { label: "Text guidance", tone: "cyan" },
      { label: "Iterative denoise", tone: "violet" },
      { label: "Final decoded image", tone: "emerald" },
    ],
    groups: [
      { x: 24, y: 24, w: 892, h: 196, label: "Iterative denoising pipeline (each step = full neural pass over latent)", tone: "violet", style: "zone" },
    ],
    visuals: [
      { type: "noise", x: 184, y: 72, w: 108, h: 86, level: 0.96, seed: 7, tone: "violet" },
      { type: "text", x: 238, y: 174, text: "Pure noise (t=N)", size: 10, tone: "dim", align: "middle", mono: true },

      { type: "noise", x: 344, y: 72, w: 108, h: 86, level: 0.56, seed: 11, tone: "cyan" },
      { type: "text", x: 398, y: 174, text: "Step 15 (shapes)", size: 10, tone: "dim", align: "middle", mono: true },

      { type: "noise", x: 504, y: 72, w: 108, h: 86, level: 0.16, seed: 19, tone: "emerald" },
      { type: "text", x: 558, y: 174, text: "Step 40 (detail)", size: 10, tone: "dim", align: "middle", mono: true },

      { type: "noise", x: 786, y: 72, w: 108, h: 86, level: 0, seed: 23, tone: "emerald" },
      { type: "text", x: 840, y: 174, text: "Final picture!", size: 10, tone: "emerald", align: "middle", mono: true },

      { type: "text", x: 470, y: 252, text: "1024×1024 @ 80 ms/step:  50 steps = 4.0s  vs  Turbo distilled 6 steps = 0.5s (8× faster!)", size: 11, tone: "emerald", align: "middle", mono: true },
      { type: "text", x: 470, y: 278, text: "Doubling resolution (2048×2048) roughly quadruples pixels & per-step compute", size: 10.5, tone: "dim", align: "middle", mono: true },
    ],
    nodes: [
      { id: "prompt", x: 34, y: 84, w: 102, h: 62, kind: "io", label: "Text prompt", sub: '"mountains\nat sunrise"', tone: "cyan", explain: "Encoded text steers every denoising step toward your description." },
      { id: "n0", x: 184, y: 72, w: 108, h: 86, kind: "badge", label: "", tone: "violet", dashed: true, explain: "Starts as 100% random Gaussian static inside a compact latent grid." },
      { id: "n1", x: 344, y: 72, w: 108, h: 86, kind: "badge", label: "", tone: "cyan", dashed: true, explain: "The UNet/DiT predicts what noise to subtract across the entire canvas at once." },
      { id: "n2", x: 504, y: 72, w: 108, h: 86, kind: "badge", label: "", tone: "emerald", dashed: true, explain: "More steps = finer texture, linearly more latency & GPU cost." },
      { id: "vae", x: 656, y: 84, w: 94, h: 62, kind: "process", label: "VAE\nDecoder", tone: "amber", explain: "Upscales the clean compressed latent into full-resolution RGB pixels." },
      { id: "img", x: 786, y: 72, w: 108, h: 86, kind: "badge", label: "", tone: "emerald", dashed: true, explain: "Final output image! Distilled/turbo samplers cut 50 steps down to 4–8." },
    ],
    edges: [
      { from: "prompt", to: "n0", flow: true, tone: "cyan", label: "guide" },
      { from: "n0", to: "n1", flow: true, tone: "violet", label: "denoise" },
      { from: "n1", to: "n2", flow: true, tone: "cyan", label: "repeat" },
      { from: "n2", to: "vae", flow: true, tone: "amber" },
      { from: "vae", to: "img", flow: true, tone: "emerald", emphasis: "strong" },
    ],
  },

  "running-locally": {
    width: 940,
    height: 306,
    title: "Running LLMs on your own laptop: RAM/VRAM is the boss",
    subtitle: "Private, offline, $0 per token — as long as quantized weights + KV cache fit in fast memory!",
    legend: [
      { label: "Fast GPU / Unified RAM", tone: "emerald" },
      { label: "Spillover (slow CPU)", tone: "rose", kind: "dashed" },
      { label: "Quantized model file", tone: "violet", kind: "cylinder" },
    ],
    groups: [
      { x: 546, y: 24, w: 370, h: 204, label: "Where does the model actually run?", tone: "cyan", style: "zone" },
    ],
    visuals: [
      { type: "bar", x: 48, y: 256, w: 260, h: 12, pct: 32, tone: "emerald", label: "8B @ 4-bit (~5 GB)", value: "16 GB laptop ✓" },
      { type: "bar", x: 342, y: 256, w: 260, h: 12, pct: 62, tone: "amber", label: "32B @ 4-bit (~18 GB)", value: "32 GB Mac / 24 GB GPU" },
      { type: "bar", x: 636, y: 256, w: 260, h: 12, pct: 95, tone: "rose", label: "70B @ 4-bit (~40 GB)", value: "64 GB+ needed" },
    ],
    nodes: [
      { id: "file", x: 24, y: 88, w: 148, h: 74, kind: "storage", label: "4-bit GGUF", sub: "quantized weights\n(+ room for KV)", tone: "violet", explain: "4-bit quantization shrinks models ~4× so 7B–32B models fit comfortably at home." },
      { id: "app", x: 214, y: 94, w: 132, h: 62, kind: "process", label: "Local Engine", sub: "Ollama / llama.cpp\nLM Studio", tone: "cyan", explain: "Loads weights straight off SSD into memory with zero cloud calls or API bills." },
      { id: "fit", x: 388, y: 78, w: 128, h: 94, kind: "decision", label: "Weights +\nKV fit?", tone: "amber", explain: "Always budget extra RAM for your context window's KV cache, not just the weights!" },
      { id: "fast", x: 576, y: 52, w: 314, h: 68, kind: "gpu", label: "YES → Fast VRAM / Unified Memory", sub: "streams smoothly · 100% private · offline", tone: "emerald", explain: "Apple Silicon unified memory lets the GPU read most of system RAM directly." },
      { id: "slow", x: 576, y: 140, w: 314, h: 68, kind: "metric", label: "NO → Spills to System RAM / CPU", sub: "bandwidth drops sharply · crawls!", tone: "rose", dashed: true, explain: "Even a small spillover past VRAM slows generation from fluent to painfully sluggish." },
    ],
    edges: [
      { from: "file", to: "app", flow: true, tone: "violet", label: "load" },
      { from: "app", to: "fit", flow: true, tone: "cyan" },
      { from: "fit", to: "fast", fromSide: "right", toSide: "left", via: [[536, 125], [536, 86]], flow: true, tone: "emerald", label: "FITS ✓", emphasis: "strong" },
      { from: "fit", to: "slow", fromSide: "right", toSide: "left", via: [[536, 125], [536, 174]], dashed: true, flow: true, tone: "rose", label: "SPILLS" },
    ],
  },
};
