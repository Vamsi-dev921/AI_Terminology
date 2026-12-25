import type { V2LessonScript } from "../types";

const TOKENS_SCRIPT: V2LessonScript = {
  id: "tokens",
  objectives: [
    "Explain why LLMs read integer IDs instead of raw words",
    "Estimate token counts quickly from English word count",
    "Trace the autoregressive predict-and-append loop",
  ],
  steps: [
    {
      title: "Your text starts as plain words",
      category: "PROBLEM",
      body: "You type a sentence like \"Inference is how a model answers\". A language model cannot do matrix math on raw letters or variable-length strings — it needs fixed numbers.",
      callout: {
        label: "KEY IDEA",
        tone: "amber",
        text: "Before the AI reads a single character, your prompt must be translated into numeric chunks called tokens.",
      },
      diff: [
        { kind: "+", text: "User prompt enters on the left as raw characters" },
      ],
      metrics: [
        { label: "WORDS", value: "6" },
        { label: "TOKENS", value: "—", state: "default" },
        { label: "TOKEN IDs", value: "—" },
        { label: "EST. COST", value: "—" },
      ],
      entities: [
        { id: "user", kind: "slab", x: 150, y: 235, tone: "sky", label: "Your prompt", sub: '"Inference is fun"', pill: "plain text", isNew: true },
      ],
      links: [],
      legend: [{ label: "Client / text", tone: "sky" }],
    },
    {
      title: "The tokenizer chops text into chunks",
      category: "CONCEPT",
      body: "A tokenizer splits common words whole and breaks long, rare, or code-heavy words into subword fragments. Leading spaces are often baked right inside each token.",
      callout: {
        label: "ANALOGY",
        tone: "sky",
        text: "Tokens are LEGO bricks of language: common words are pre-made bricks; rare words get assembled from smaller pieces.",
      },
      diff: [
        { kind: "+", text: "Added Tokenizer block between you and the model" },
        { kind: "~", text: "6 words split into 7 chunks (1 token ≈ ¾ word)" },
      ],
      metrics: [
        { label: "WORDS", value: "6" },
        { label: "TOKENS", value: "7 tok", state: "changed" },
        { label: "TOKEN IDs", value: "pending" },
        { label: "EST. COST", value: "$0.00002", state: "changed" },
      ],
      entities: [
        { id: "user", kind: "slab", x: 140, y: 235, tone: "sky", label: "Your prompt", sub: '"Inference is fun"' },
        { id: "tok", kind: "router", x: 350, y: 225, tone: "lavender", label: "Tokenizer", sub: "subword split", pill: "vocab 128K", isNew: true },
      ],
      links: [
        { id: "u-t", from: "user", to: "tok", tone: "sky", label: "chars", flow: true },
      ],
      legend: [
        { label: "Client / text", tone: "sky" },
        { label: "Tokenizer", tone: "lavender" },
      ],
    },
    {
      title: "Each chunk maps to an integer ID",
      category: "MECHANISM",
      body: "Every chunk looks up a fixed integer ID in the model's vocabulary table. Those integers are all the model ever sees — never the letters themselves.",
      diff: [
        { kind: "+", text: "Added Vocabulary Lookup cylinder (ID table)" },
        { kind: "~", text: "Text chunks converted into integer IDs [8421, 1194, 374…]" },
      ],
      metrics: [
        { label: "WORDS", value: "6" },
        { label: "TOKENS", value: "7 tok" },
        { label: "TOKEN IDs", value: "8421 · 1194…", state: "changed" },
        { label: "EST. COST", value: "$0.00002" },
      ],
      entities: [
        { id: "user", kind: "slab", x: 120, y: 245, tone: "sky", label: "Your prompt", sub: '"Inference is fun"' },
        { id: "tok", kind: "router", x: 300, y: 230, tone: "lavender", label: "Tokenizer", sub: "subword split" },
        { id: "ids", kind: "db", x: 475, y: 215, tone: "lavender", label: "Token IDs", sub: "numbers only", pill: "[8421, 1194, 374]", isNew: true },
      ],
      links: [
        { id: "u-t", from: "user", to: "tok", tone: "sky", label: "chars", flow: true },
        { id: "t-i", from: "tok", to: "ids", tone: "lavender", label: "lookup", flow: true },
      ],
      legend: [
        { label: "Client / text", tone: "sky" },
        { label: "Tokenizer / IDs", tone: "lavender" },
      ],
    },
    {
      title: "The LLM predicts one next ID",
      category: "MECHANISM",
      body: "The GPU feeds those integer IDs through frozen weights and outputs probabilities for the very next token. It picks one ID, decodes it back to text, and streams it to you.",
      callout: {
        label: "ANCHOR MATH",
        tone: "sage",
        text: "500-word essay ≈ 650–700 tokens. At $3 / 1M input tokens, that entire essay costs roughly $0.002 to send.",
      },
      diff: [
        { kind: "+", text: "Added LLM GPU server + Output stream" },
        { kind: "~", text: "Autoregressive loop repeats until [EOS] stop token" },
      ],
      metrics: [
        { label: "WORDS", value: "6" },
        { label: "TOKENS", value: "7 in → +1", state: "changed" },
        { label: "500 WORDS", value: "~670 tok", state: "good" },
        { label: "API COST", value: "~$0.002", state: "good" },
      ],
      entities: [
        { id: "user", kind: "slab", x: 105, y: 255, tone: "sky", label: "Your prompt", sub: '"Inference is fun"' },
        { id: "tok", kind: "router", x: 265, y: 235, tone: "lavender", label: "Tokenizer", sub: "encode / decode" },
        { id: "gpu", kind: "server", x: 465, y: 215, tone: "amber", label: "LLM on GPU", sub: "predicts next ID", util: 64, pill: "next ID", isNew: true },
        { id: "out", kind: "slab", x: 645, y: 245, tone: "sage", label: "Answer stream", sub: "back to text", pill: "repeat → [EOS]", isNew: true },
      ],
      links: [
        { id: "u-t", from: "user", to: "tok", tone: "sky", flow: true },
        { id: "t-g", from: "tok", to: "gpu", tone: "lavender", label: "IDs", flow: true },
        { id: "g-o", from: "gpu", to: "out", tone: "sage", label: "decode", flow: true, back: true },
        { id: "o-g", from: "out", to: "gpu", tone: "sage", dashed: true, label: "append ID", arc: -92, flow: true },
      ],
      legend: [
        { label: "Input text", tone: "sky" },
        { label: "Token IDs", tone: "lavender" },
        { label: "GPU compute", tone: "amber" },
        { label: "Streamed output", tone: "sage" },
      ],
    },
    {
      title: "Why token counts change everything",
      category: "TRADE-OFF",
      body: "Pricing, speed (tok/s), and context limits are all counted in tokens — never characters or words. Different models use different tokenizers, so exact counts shift between providers.",
      bullets: [
        "Bigger vocabularies mean fewer tokens per text, but a larger embedding table using GPU memory.",
        "Code, numbers, and non-English scripts usually burn more tokens for the same meaning.",
        "Verbose system prompts tax every single API call you ever make.",
      ],
      diff: [
        { kind: "~", text: "Highlighted embedding + cost pressure on Tokenizer" },
      ],
      metrics: [
        { label: "ENGLISH", value: "~0.75 wd/tok" },
        { label: "CODE", value: "more tokens", state: "bad" },
        { label: "BILLING", value: "per token", state: "changed" },
        { label: "LIMITS", value: "in tokens", state: "changed" },
      ],
      entities: [
        { id: "tok", kind: "router", x: 240, y: 220, tone: "lavender", label: "Tokenizer", sub: "bigger vocab = fewer tok", pill: "cost & limit lever" },
        { id: "panel", kind: "panel", x: 520, y: 215, tone: "amber", label: "ROUGH CONVERSION", lines: ["1 token  ≈ 4 chars", "1 token  ≈ ¾ word", "1,000 tok ≈ 750 words", "500 words ≈ 670 tokens"], isNew: true },
      ],
      links: [
        { id: "t-p", from: "tok", to: "panel", tone: "amber", dashed: true, flow: true },
      ],
    },
    {
      title: "Check yourself",
      category: "CHECK",
      body: "Quick sanity check before wrapping up Tokens.",
      isCheck: true,
      diff: [
        { kind: "~", text: "Verify your token estimation intuition" },
      ],
      metrics: [
        { label: "RULE", value: "÷ 0.75" },
        { label: "STEP", value: "6 / 7", state: "changed" },
      ],
      entities: [
        { id: "panel", kind: "panel", x: 380, y: 210, tone: "sky", label: "ESTIMATE IT", lines: ["400-word English email", "≈ ??? tokens", "(Hint: ~¾ word per token)"] },
      ],
      links: [],
    },
    {
      title: "Tokens, compressed",
      category: "RECAP",
      body: "Everything in AI serving — billing, context walls, latency, and throughput — is measured in integer token IDs. Next up: the billions of learned numbers those tokens pass through.",
      isRecap: true,
      diff: [
        { kind: "+", text: "Lesson completed and marked learned" },
      ],
      metrics: [
        { label: "STATUS", value: "MASTERED", state: "good" },
        { label: "RULE", value: "1 tok ≈ ¾ wd" },
      ],
      entities: [
        { id: "user", kind: "slab", x: 130, y: 235, tone: "sky", label: "Text" },
        { id: "tok", kind: "router", x: 300, y: 225, tone: "lavender", label: "Token IDs" },
        { id: "gpu", kind: "server", x: 475, y: 215, tone: "amber", label: "LLM", util: 64 },
        { id: "out", kind: "slab", x: 640, y: 235, tone: "sage", label: "Stream" },
      ],
      links: [
        { id: "a", from: "user", to: "tok", tone: "sky", flow: true },
        { id: "b", from: "tok", to: "gpu", tone: "lavender", flow: true },
        { id: "c", from: "gpu", to: "out", tone: "sage", flow: true },
      ],
    },
  ],
};

const KV_CACHE_SCRIPT: V2LessonScript = {
  id: "kv-cache",
  objectives: [
    "See why naive generation wastes O(N²) work recomputing past tokens",
    "Understand what Key and Value vectors are stored inside GPU VRAM",
    "Calculate why KV cache caps concurrent users and context length",
  ],
  steps: [
    {
      title: "Without a cache, every token redoes the past",
      category: "PROBLEM",
      body: "Each new token must attend to all previous tokens. Without saving past work, generating token 500 forces the GPU to recompute Key & Value vectors for tokens 1–499 all over again.",
      callout: {
        label: "WATCH OUT",
        tone: "rose",
        text: "Recomputing the entire history for every single word makes long replies painfully slow — quadratic O(N²) waste.",
      },
      diff: [
        { kind: "+", text: "GPU recomputes tokens 1–499 on every step" },
      ],
      metrics: [
        { label: "RECOMPUTED", value: "499 tok", state: "bad" },
        { label: "KV CACHE", value: "OFF", state: "bad" },
        { label: "SPEED", value: "crawling", state: "bad" },
        { label: "VRAM USED", value: "low" },
      ],
      entities: [
        { id: "hist", kind: "token", x: 165, y: 235, tone: "rose", label: "T1 … T499", sub: "redone every step!", pill: "O(N²) waste", isNew: true },
        { id: "gpu", kind: "server", x: 430, y: 215, tone: "rose", label: "GPU Compute", sub: "repeats old math", util: 98, isNew: true },
      ],
      links: [
        { id: "h-g", from: "hist", to: "gpu", tone: "rose", label: "redo 499×", flow: true },
      ],
      legend: [{ label: "Wasted recompute", tone: "rose" }],
    },
    {
      title: "Save Key & Value vectors in GPU VRAM",
      category: "CONCEPT",
      body: "Once a token passes through the layers, its Key and Value vectors never change. Storing them inside a fast GPU memory cylinder means each new token only computes itself.",
      callout: {
        label: "ANALOGY",
        tone: "sky",
        text: "A student's notebook during an exam: glance at past notes instead of re-reading the whole prompt for every new sentence.",
      },
      diff: [
        { kind: "+", text: "Added KV Cache cylinder in GPU VRAM" },
        { kind: "-", text: "Eliminated repeated recomputation of T1–T499" },
      ],
      metrics: [
        { label: "RECOMPUTED", value: "0 tok", state: "good" },
        { label: "KV CACHE", value: "ON (VRAM)", state: "good" },
        { label: "SPEED", value: "fast!", state: "good" },
        { label: "VRAM USED", value: "growing", state: "changed" },
      ],
      entities: [
        { id: "newtok", kind: "token", x: 145, y: 245, tone: "amber", label: "Token T500", sub: "only new work", pill: "1 token", isNew: true },
        { id: "kv", kind: "db", x: 380, y: 215, tone: "lavender", label: "KV Cache", sub: "K/V for T1–T499", pill: "saved in VRAM", isNew: true },
        { id: "gpu", kind: "server", x: 605, y: 225, tone: "sage", label: "Attend & Emit", sub: "produces T501", util: 42 },
      ],
      links: [
        { id: "n-k", from: "newtok", to: "kv", tone: "amber", label: "append K/V", flow: true },
        { id: "k-g", from: "kv", to: "gpu", tone: "lavender", label: "reuse notes", flow: true },
        { id: "n-g", from: "newtok", to: "gpu", tone: "sky", dashed: true, label: "Query", arc: -90, flow: true },
      ],
      legend: [
        { label: "New token", tone: "amber" },
        { label: "KV memory", tone: "lavender" },
        { label: "Fast decode", tone: "sage" },
      ],
    },
    {
      title: "Size it with real arithmetic",
      category: "NUMBERS",
      body: "KV Cache size = 2 (K and V) × layers × KV heads × head_dim × sequence length × bytes. Every active user needs their own slice of GPU VRAM.",
      callout: {
        label: "ANCHOR MATH",
        tone: "amber",
        text: "32 layers · 8 KV heads · 128 dim · 16-bit = 131 KB per token. An 8K chat takes ~1 GB — 40 users eat 40 GB!",
      },
      diff: [
        { kind: "+", text: "Added sizing formula card for 40 concurrent users" },
        { kind: "~", text: "GPU VRAM jumps to 40 GB for cache alone" },
      ],
      metrics: [
        { label: "PER TOKEN", value: "131 KB" },
        { label: "8K USER", value: "~1.0 GB", state: "changed" },
        { label: "40 USERS", value: "40 GB!", state: "bad" },
        { label: "BOTTLENECK", value: "VRAM", state: "changed" },
      ],
      entities: [
        { id: "kv", kind: "db", x: 185, y: 225, tone: "lavender", label: "KV Cache", sub: "131 KB × 8,000 tok", pill: "~1 GB / user" },
        { id: "crowd", kind: "crowd", x: 420, y: 245, tone: "sky", label: "40 Active Users", sub: "each needs own cache", isNew: true },
        { id: "panel", kind: "panel", x: 605, y: 185, tone: "rose", label: "VRAM BUDGET", lines: ["1 user  =  ~1 GB", "10 users = ~10 GB", "40 users = ~40 GB!", "(caps batch size)"], isNew: true },
      ],
      links: [
        { id: "c-k", from: "crowd", to: "kv", tone: "lavender", label: "× 40", flow: true },
        { id: "k-p", from: "kv", to: "panel", tone: "rose", dashed: true },
      ],
    },
    {
      title: "Memory vs. speed trade-off",
      category: "TRADE-OFF",
      body: "The KV cache is the reason chatbots stream smoothly — and the #1 reason GPUs run out of capacity before compute ever hits 100%.",
      bullets: [
        "No cache = recompute everything; generation crawls.",
        "Bigger context windows multiply KV cache size linearly per user.",
        "Fixes exist: PagedAttention (zero waste), Prefix Caching (share beginnings), and GQA (fewer KV heads).",
      ],
      diff: [
        { kind: "~", text: "Connected KV Cache to optimization stack" },
      ],
      metrics: [
        { label: "SPEED WIN", value: "massive", state: "good" },
        { label: "VRAM COST", value: "high", state: "bad" },
      ],
      entities: [
        { id: "kv", kind: "db", x: 240, y: 220, tone: "lavender", label: "KV Cache", sub: "memory ↔ speed dial" },
        { id: "fix", kind: "panel", x: 520, y: 215, tone: "sage", label: "HOW ENGINES TAME IT", lines: ["1. PagedAttention (vLLM)", "2. Prefix Caching (reuse)", "3. GQA (share KV heads)", "4. FP8 KV quantization"], isNew: true },
      ],
      links: [
        { id: "k-f", from: "kv", to: "fix", tone: "sage", flow: true },
      ],
    },
    {
      title: "Check yourself",
      category: "CHECK",
      body: "Lock in the core idea behind KV caching.",
      isCheck: true,
      diff: [{ kind: "~", text: "Test your understanding of why the cache exists" }],
      metrics: [{ label: "STEP", value: "5 / 6", state: "changed" }],
      entities: [
        { id: "kv", kind: "db", x: 380, y: 225, tone: "lavender", label: "KV Cache", sub: "K & V vectors stored in VRAM" },
      ],
      links: [],
    },
    {
      title: "KV Cache, compressed",
      category: "RECAP",
      body: "Save past tokens' Keys and Values in VRAM so each new token only computes itself. It buys massive speed at the cost of GPU memory — capping how many users fit at once.",
      isRecap: true,
      diff: [{ kind: "+", text: "Lesson completed and marked learned" }],
      metrics: [
        { label: "STATUS", value: "MASTERED", state: "good" },
        { label: "1 USER 8K", value: "~1 GB" },
      ],
      entities: [
        { id: "newtok", kind: "token", x: 155, y: 235, tone: "amber", label: "New Token" },
        { id: "kv", kind: "db", x: 380, y: 215, tone: "lavender", label: "KV Cache" },
        { id: "gpu", kind: "server", x: 605, y: 225, tone: "sage", label: "Fast Decode", util: 45 },
      ],
      links: [
        { id: "a", from: "newtok", to: "kv", tone: "amber", flow: true },
        { id: "b", from: "kv", to: "gpu", tone: "sage", flow: true },
      ],
    },
  ],
};

const PAGED_ATTENTION_SCRIPT: V2LessonScript = {
  id: "paged-attention",
  objectives: [
    "Spot why contiguous KV allocation wastes ~80% of VRAM",
    "Understand virtual-memory block tables mapping logical → physical pages",
    "See how copy-on-write enables zero-copy prefix sharing",
  ],
  steps: [
    {
      title: "Naive reservation wastes 80% of GPU memory",
      category: "PROBLEM",
      body: "When a request arrives, we don't know how long its reply will be. Reserving a contiguous 4,096-token slab per user strands giant empty gaps that nobody else can touch.",
      callout: {
        label: "WATCH OUT",
        tone: "rose",
        text: "Reserve 4,096 × 100 users = 409,600 slots. Average real use is 800 → roughly 80% of expensive VRAM sits empty!",
      },
      diff: [
        { kind: "+", text: "Allocated oversized contiguous slabs per request" },
      ],
      metrics: [
        { label: "RESERVED", value: "4,096 tok" },
        { label: "ACTUALLY USED", value: "800 tok" },
        { label: "WASTED VRAM", value: "~80%!", state: "bad" },
        { label: "USERS FIT", value: "1× baseline" },
      ],
      entities: [
        { id: "a", kind: "token", x: 245, y: 185, w: 1.8, tone: "rose", label: "Req A slab (80% empty!)", sub: "reserved 4,096 · used 600", faded: true, isNew: true },
        { id: "b", kind: "token", x: 245, y: 270, w: 1.8, tone: "rose", label: "Req B slab (75% empty!)", sub: "reserved 4,096 · used 1,000", faded: true, isNew: true },
        { id: "p", kind: "panel", x: 565, y: 220, tone: "rose", label: "FRAGMENTATION", lines: ["409,600 reserved", " 80,000 real use", "≈ 80% stranded!"], isNew: true },
      ],
      links: [],
      legend: [{ label: "Wasted reserved slab", tone: "rose" }],
    },
    {
      title: "Split KV cache into fixed 16-token pages",
      category: "CONCEPT",
      body: "PagedAttention (the breakthrough inside vLLM) borrows virtual memory from operating systems. Each request grabs small 16-token blocks on demand — placed anywhere free in VRAM.",
      callout: {
        label: "ANALOGY",
        tone: "sky",
        text: "Instead of reserving a whole bookshelf per student 'just in case', the library hands out one shelf at a time and tracks locations in a catalog.",
      },
      diff: [
        { kind: "+", text: "Added Block Table mapping logical → physical pages" },
        { kind: "-", text: "Removed oversized contiguous reservation gaps" },
      ],
      metrics: [
        { label: "PAGE SIZE", value: "16 tokens", state: "changed" },
        { label: "WASTED VRAM", value: "< 4%", state: "good" },
        { label: "USERS FIT", value: "4–5× more!", state: "good" },
        { label: "FRAGMENTATION", value: "near zero", state: "good" },
      ],
      entities: [
        { id: "tbl", kind: "router", x: 165, y: 225, tone: "sky", label: "Block Table", sub: "[0]→P2  [1]→P0", pill: "logical map", isNew: true },
        { id: "p0", kind: "token", x: 405, y: 165, tone: "sky", label: "Page P0", sub: "16 tok", isNew: true },
        { id: "p4", kind: "token", x: 555, y: 195, tone: "sky", label: "Page P4", sub: "16 tok", isNew: true },
        { id: "pool", kind: "db", x: 480, y: 285, tone: "sage", label: "VRAM Pool", sub: "packed anywhere", isNew: true },
      ],
      links: [
        { id: "t-p0", from: "tbl", to: "p0", tone: "sky", label: "ptr", flow: true },
        { id: "t-p4", from: "tbl", to: "p4", tone: "sky", dashed: true, flow: true },
      ],
      legend: [
        { label: "Logical table", tone: "sky" },
        { label: "Physical pool", tone: "sage" },
      ],
    },
    {
      title: "Copy-on-write prefix sharing for free",
      category: "MECHANISM",
      body: "Because blocks are tracked by pointers, two users sharing the same system prompt simply point at the exact same physical page (P2). Zero duplicate memory until their text diverges.",
      diff: [
        { kind: "+", text: "Req B joins and shares Page P2 with Req A (CoW)" },
      ],
      metrics: [
        { label: "SHARED PAGE", value: "P2 (CoW)", state: "good" },
        { label: "DUPLICATION", value: "0 bytes", state: "good" },
        { label: "USERS FIT", value: "4–5× more!" },
      ],
      entities: [
        { id: "ta", kind: "slab", x: 135, y: 165, tone: "sky", label: "Req A Table", sub: "[0]→P2, [1]→P0" },
        { id: "tb", kind: "slab", x: 135, y: 275, tone: "lavender", label: "Req B Table", sub: "[0]→P2, [1]→P5", isNew: true },
        { id: "p2", kind: "db", x: 420, y: 220, tone: "sage", label: "P2 · SHARED", sub: "system prompt", pill: "copy-on-write", isNew: true },
        { id: "p0", kind: "token", x: 615, y: 160, tone: "sky", label: "P0 · A only" },
        { id: "p5", kind: "token", x: 615, y: 275, tone: "lavender", label: "P5 · B only", isNew: true },
      ],
      links: [
        { id: "a-2", from: "ta", to: "p2", tone: "sage", label: "shared", flow: true },
        { id: "b-2", from: "tb", to: "p2", tone: "sage", label: "shared", flow: true },
        { id: "a-0", from: "ta", to: "p0", tone: "sky", dashed: true, arc: -28 },
        { id: "b-5", from: "tb", to: "p5", tone: "lavender", dashed: true, arc: 28 },
      ],
    },
    {
      title: "Why it matters · trade-offs",
      category: "TRADE-OFF",
      body: "PagedAttention unlocks huge batch sizes without buying extra GPUs — at the cost of smarter attention kernels and memory bookkeeping.",
      bullets: [
        "Block-table indirection adds kernel complexity; attention must gather scattered blocks.",
        "Smaller blocks = less waste, more table overhead (16 tokens is a popular sweet spot).",
        "If VRAM still fills mid-reply, requests must be preempted and swapped/recomputed.",
      ],
      diff: [{ kind: "~", text: "Surfaced kernel & preemption trade-offs" }],
      metrics: [{ label: "THROUGHPUT", value: "↑↑ huge", state: "good" }, { label: "COMPLEXITY", value: "higher", state: "changed" }],
      entities: [
        { id: "p", kind: "panel", x: 380, y: 215, tone: "sage", label: "PAGEDATTENTION WIN", lines: ["Waste: ~80% → <4%", "Concurrency: 4–5× higher", "Prefix sharing: zero-copy CoW", "Powers: vLLM & modern engines"] },
      ],
      links: [],
    },
    {
      title: "Check yourself",
      category: "CHECK",
      body: "Confirm what PagedAttention actually improves.",
      isCheck: true,
      diff: [{ kind: "~", text: "Answer one quick question" }],
      metrics: [{ label: "STEP", value: "5 / 6", state: "changed" }],
      entities: [
        { id: "p2", kind: "db", x: 380, y: 225, tone: "sage", label: "Paged KV Pool", sub: "16-token blocks on demand" },
      ],
      links: [],
    },
    {
      title: "PagedAttention, compressed",
      category: "RECAP",
      body: "Virtual memory for the KV cache: split memory into 16-token pages, allocate on demand, and share prefixes via pointers. Near-zero waste means 4–5× more users per GPU.",
      isRecap: true,
      diff: [{ kind: "+", text: "Lesson completed and marked learned" }],
      metrics: [{ label: "STATUS", value: "MASTERED", state: "good" }],
      entities: [
        { id: "ta", kind: "router", x: 220, y: 220, tone: "sky", label: "Block Table" },
        { id: "p2", kind: "db", x: 480, y: 215, tone: "sage", label: "Physical Pages", pill: "4–5× capacity" },
      ],
      links: [{ id: "a", from: "ta", to: "p2", tone: "sage", flow: true }],
    },
  ],
};

const SPECULATIVE_SCRIPT: V2LessonScript = {
  id: "speculative-decoding",
  objectives: [
    "Understand why a fast draft model breaks the 1-token-per-pass wall",
    "See how parallel verification guarantees lossless quality",
    "Know when speculative decoding shines vs. slows down",
  ],
  steps: [
    {
      title: "The big model crawls at 1 token per pass",
      category: "PROBLEM",
      body: "During decode, the giant model must read ALL its weights from VRAM just to emit a single word. Generating 4 tokens normally takes 4 expensive passes.",
      diff: [{ kind: "+", text: "Single giant model generating sequentially" }],
      metrics: [
        { label: "TOK / BIG PASS", value: "1.0" },
        { label: "4 TOKENS", value: "4 passes", state: "bad" },
        { label: "QUALITY", value: "exact" },
      ],
      entities: [
        { id: "big", kind: "server", x: 380, y: 225, w: 1.2, h: 1.15, tone: "lavender", label: "Big Target Model", sub: "1 token per weight read", util: 22, pill: "slow & lonely", isNew: true },
      ],
      links: [],
      legend: [{ label: "Big target model", tone: "lavender" }],
    },
    {
      title: "A tiny draft model guesses 4 tokens ahead",
      category: "CONCEPT",
      body: "A small, blazingly fast draft model (or extra draft heads like Medusa/EAGLE) speculates the next 4 tokens in a blink. It's okay if it gets one wrong later!",
      callout: {
        label: "ANALOGY",
        tone: "sky",
        text: "An intern drafts the next 5 sentences; the senior editor scans all 5 in one glance, keeps the good ones, and fixes the first mistake.",
      },
      diff: [{ kind: "+", text: "Added fast Draft model + 4 guessed tokens" }],
      metrics: [
        { label: "DRAFT GUESS", value: "4 tokens", state: "changed" },
        { label: "DRAFT COST", value: "tiny" },
        { label: "BIG PASSES", value: "still 0!" },
      ],
      entities: [
        { id: "draft", kind: "server", x: 165, y: 230, w: 0.9, h: 0.8, tone: "amber", label: "Draft Model", sub: "fast · cheap", pill: "guesses t1–t4", isNew: true },
        { id: "big", kind: "server", x: 545, y: 225, w: 1.2, h: 1.15, tone: "lavender", label: "Big Target Model", sub: "waiting to verify", util: 22 },
      ],
      links: [
        { id: "d-b", from: "draft", to: "big", tone: "amber", label: "t1, t2, t3, t4", flow: true },
      ],
    },
    {
      title: "Verify ALL 4 in a single parallel pass",
      category: "MECHANISM",
      body: "Checking 4 tokens at once reads the big model's weights only ONCE — almost the same time as emitting 1 token! Accepted guesses stick; the first wrong guess gets replaced with the big model's own correction.",
      callout: {
        label: "KEY IDEA",
        tone: "sage",
        text: "Lossless by math: the accept/reject verification step preserves the big model's exact probability distribution.",
      },
      diff: [
        { kind: "+", text: "Added parallel verification → emits t1, t2 + fix t3'" },
        { kind: "~", text: "3+ tokens produced from just 1 big-model pass!" },
      ],
      metrics: [
        { label: "TOK / BIG PASS", value: "~3.4 tok", state: "good" },
        { label: "ITL SPEEDUP", value: "2–3× faster", state: "good" },
        { label: "QUALITY LOSS", value: "0% (exact!)", state: "good" },
      ],
      entities: [
        { id: "draft", kind: "server", x: 130, y: 235, w: 0.85, h: 0.8, tone: "amber", label: "Draft Model", sub: "4 guesses" },
        { id: "big", kind: "server", x: 380, y: 220, w: 1.15, h: 1.1, tone: "lavender", label: "Verify (1 pass)", sub: "check all 4", util: 72 },
        { id: "ok", kind: "slab", x: 625, y: 225, tone: "sage", label: "Keep t1, t2 + t3'", sub: "discard t4", pill: "exact quality!", isNew: true },
      ],
      links: [
        { id: "d-b", from: "draft", to: "big", tone: "amber", label: "t1..t4", flow: true },
        { id: "b-o", from: "big", to: "ok", tone: "sage", label: "3.4 tok", flow: true },
      ],
      legend: [
        { label: "Draft guesses", tone: "amber" },
        { label: "Target verify", tone: "lavender" },
        { label: "Lossless output", tone: "sage" },
      ],
    },
    {
      title: "When it wins — and when it doesn't",
      category: "TRADE-OFF",
      body: "Acceptance rate decides the speedup. Boilerplate code flies; surprising creative prose rejects often. Gains also shrink at very high batch sizes when the GPU is already saturated.",
      bullets: [
        "Best at low batch / latency-sensitive interactive chat and code generation.",
        "Draft model must share the exact same tokenizer as the target model.",
        "Costs extra VRAM for the draft weights and extra serving scheduler logic.",
      ],
      diff: [{ kind: "~", text: "Highlighted acceptance-rate dependency" }],
      metrics: [{ label: "ACCEPT 80%", value: "≈ 3.4 tok/pass", state: "good" }, { label: "HIGH BATCH", value: "smaller gain", state: "changed" }],
      entities: [
        { id: "p", kind: "panel", x: 380, y: 215, tone: "sage", label: "EXPECTED TOKENS (4 DRAFTS @ 80%)", lines: ["0.8 + 0.64 + 0.51 + 0.41 = 2.36", "+ 1 free correction token", "≈ 3.4 tokens per big pass!"] },
      ],
      links: [],
    },
    {
      title: "Check yourself",
      category: "CHECK",
      body: "Confirm the quality guarantee of speculative decoding.",
      isCheck: true,
      diff: [{ kind: "~", text: "Quick quality check" }],
      metrics: [{ label: "STEP", value: "5 / 6", state: "changed" }],
      entities: [
        { id: "big", kind: "server", x: 380, y: 225, tone: "lavender", label: "Target Verifier", sub: "mathematically exact?" },
      ],
      links: [],
    },
    {
      title: "Speculative Decoding, compressed",
      category: "RECAP",
      body: "Small model drafts several tokens; big model checks them all in one parallel pass. Identical output distribution, 2–3× lower ITL at low batch sizes.",
      isRecap: true,
      diff: [{ kind: "+", text: "Lesson completed and marked learned" }],
      metrics: [{ label: "STATUS", value: "MASTERED", state: "good" }],
      entities: [
        { id: "d", kind: "server", x: 185, y: 230, w: 0.85, tone: "amber", label: "Draft" },
        { id: "b", kind: "server", x: 405, y: 220, tone: "lavender", label: "Verify (1×)" },
        { id: "o", kind: "slab", x: 610, y: 230, tone: "sage", label: "~3.4 tok!" },
      ],
      links: [
        { id: "a", from: "d", to: "b", tone: "amber", flow: true },
        { id: "b", from: "b", to: "o", tone: "sage", flow: true },
      ],
    },
  ],
};

export const FLAGSHIP_SCRIPTS: Record<string, V2LessonScript> = {
  tokens: TOKENS_SCRIPT,
  "kv-cache": KV_CACHE_SCRIPT,
  "paged-attention": PAGED_ATTENTION_SCRIPT,
  "speculative-decoding": SPECULATIVE_SCRIPT,
};
