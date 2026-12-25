// Lesson content for Introduction to AI.
// Core: 20 terms in 4 levels, in order.
// Bonus: 9 extra lessons. All numbers in examples are illustrative
// unless they are plain arithmetic (e.g. params x bytes per weight).

export interface Check {
  q: string;
  options: string[];
  answer: number; // index into options
  why: string;
}

export interface Topic {
  id: string;
  num: number; // position within its section
  level: 1 | 2 | 3 | 4 | 5; // 5 = bonus lessons
  title: string;
  tagline: string;
  mins: number;
  explain: string[];
  analogy: string;
  exampleTitle: string;
  example: string;
  tradeoffs: string[];
  connects: string[]; // topic ids
  check: Check;
}

export const LEVELS: Record<number, { name: string; sub: string; color: string }> = {
  1: { name: "Level 1 · Easy", sub: "The five words every AI conversation starts with", color: "#22d3ee" },
  2: { name: "Level 2 · A Little Bit Difficult", sub: "Where speed and memory start fighting", color: "#a78bfa" },
  3: { name: "Level 3 · Read the Docs", sub: "The serving tricks inside vLLM-style engines", color: "#fbbf24" },
  4: { name: "Level 4 · Most Difficult", sub: "Frontier serving research, in plain English", color: "#fb7185" },
  5: { name: "Bonus Lessons", sub: "Nine extra lessons that tie it all together", color: "#34d399" },
};

export const TOPICS: Topic[] = [
  // ---------------- LEVEL 1 ----------------
  {
    id: "tokens", num: 1, level: 1, title: "Tokens", mins: 3,
    tagline: "The chunks of text a model actually reads and writes",
    explain: [
      "A language model never sees letters or words the way you do. Before anything reaches the model, a tokenizer chops text into tokens — pieces that are often whole common words, sometimes word fragments, punctuation, or parts of rare words and code. Each token maps to an integer ID from the model's vocabulary, and those IDs are what the model processes. When it replies, it generates one token ID at a time, and the tokenizer converts them back into text.",
      "Tokens are the unit of almost everything in inference: pricing is per token, context limits are in tokens, speed is measured in tokens per second. A rough rule for English is that 1 token ≈ 4 characters ≈ ¾ of a word, so 1,000 tokens is about 750 words. Code, numbers, and non-English text usually tokenize less efficiently — more tokens for the same amount of meaning.",
    ],
    analogy: "Think of tokens as the LEGO bricks of language. Common words are big pre-made bricks; rare words get built from smaller standard pieces. The model only ever handles bricks, never the finished sculpture.",
    exampleTitle: "Counting a sentence",
    example: "\"Inference is how a model answers\" might tokenize into about 7 tokens: [Inference] [ is] [ how] [ a] [ model] [ answers] — note the leading spaces baked into tokens. A 500-word essay ≈ 650–700 tokens. If an API charges an illustrative $3 per million input tokens, that essay costs about $0.002 to send.",
    tradeoffs: [
      "Bigger vocabularies = fewer tokens per text, but a larger embedding table eating memory.",
      "Token counts, not characters, decide cost and context limits — verbose prompts cost real money.",
      "The same text can tokenize differently in different models, so token counts don't transfer exactly.",
    ],
    connects: ["context-window", "latency", "throughput", "cost-optimization"],
    check: {
      q: "Roughly how many tokens is a 400-word English email?",
      options: ["About 100", "About 530", "About 4,000", "Exactly 400"],
      answer: 1,
      why: "At ~¾ word per token, 400 words ÷ 0.75 ≈ 530 tokens.",
    },
  },
  {
    id: "model-weights", num: 2, level: 1, title: "Model Weights", mins: 3,
    tagline: "The billions of learned numbers that are the model",
    explain: [
      "During training, a model adjusts billions of numeric parameters called weights (or parameters). Those numbers encode everything the model learned — grammar, facts, reasoning patterns. At inference time the weights are frozen: the model doesn't learn from your prompt, it just runs math with those fixed numbers. When people say \"a 70B model\", they mean 70 billion weights.",
      "Weights dominate memory. Stored in 16-bit precision (2 bytes each), a 70B model needs 70 × 2 = 140 GB just to sit in GPU memory — before any KV cache or activations. That single multiplication (parameters × bytes per weight) is the first calculation in almost every inference decision: which GPU, how many GPUs, whether to quantize.",
    ],
    analogy: "Weights are like a chef's muscle memory after years of training. Cooking a meal (inference) uses the skill but doesn't change it; only more training does.",
    exampleTitle: "Will it fit?",
    example: "An 8B model at 16-bit: 8 × 2 = 16 GB — fits on a 24 GB consumer GPU with room to spare. A 70B model at 16-bit: 140 GB — needs two 80 GB datacenter GPUs or quantization. Same model at 4-bit: 70 × 0.5 = 35 GB, suddenly within reach of one big GPU.",
    tradeoffs: [
      "More parameters generally means more capability — and proportionally more memory and compute per token.",
      "Weights must live in fast GPU memory (VRAM); spilling to system RAM slows generation dramatically.",
      "Precision is a dial: fewer bits per weight saves memory at some quality cost (see Quantization).",
    ],
    connects: ["quantization", "tensor-parallelism", "running-locally", "kv-cache"],
    check: {
      q: "How much memory do the weights of a 13B model take at 16-bit precision?",
      options: ["13 GB", "26 GB", "6.5 GB", "130 GB"],
      answer: 1,
      why: "13 billion × 2 bytes = 26 GB, before cache and overhead.",
    },
  },
  {
    id: "latency", num: 3, level: 1, title: "Latency", mins: 3,
    tagline: "How long one user waits for their answer",
    explain: [
      "Latency is the wall-clock time a single request takes, from sending the prompt to receiving the final token. It has two big parts: the wait for the first token (TTFT — queueing plus reading your prompt) and then the steady drip of tokens that follow (governed by inter-token latency). Total latency ≈ TTFT + (output tokens × time per token).",
      "Latency is the user's experience metric. A chatbot that starts answering in 300 ms and streams smoothly feels alive; one that thinks silently for 8 seconds feels broken, even if the final answer is identical. That's why streaming exists: it doesn't reduce total latency, it hides it by showing progress.",
    ],
    analogy: "Latency is like waiting for your own coffee. You care when your cup arrives, not how many cups the café makes per hour — that's throughput, the café's problem.",
    exampleTitle: "Adding it up (illustrative)",
    example: "TTFT 0.4 s, then 300 output tokens at 50 tokens/sec = 6 s of streaming. Total latency ≈ 6.4 s, but the user started reading at 0.4 s. Halve the output length and total latency nearly halves — output tokens are usually the biggest latency lever you control.",
    tradeoffs: [
      "Lower latency usually means smaller models, less batching, or more expensive hardware per user.",
      "Latency and throughput pull in opposite directions; serving systems constantly balance them.",
      "Long outputs dominate total latency — capping max tokens is a latency feature.",
    ],
    connects: ["ttft", "itl", "throughput", "goodput", "inference-metrics"],
    check: {
      q: "A request has TTFT 0.5 s and generates 200 tokens at 40 tok/s. Total latency ≈ ?",
      options: ["0.5 s", "5 s", "5.5 s", "8 s"],
      answer: 2,
      why: "0.5 + 200/40 = 0.5 + 5 = 5.5 seconds.",
    },
  },
  {
    id: "throughput", num: 4, level: 1, title: "Throughput", mins: 3,
    tagline: "How much total work the system cranks out",
    explain: [
      "Throughput is the total volume a serving system handles per unit time — typically output tokens per second across all users, or requests per second. Where latency is one user's wait, throughput is the whole café's output. GPUs are happiest doing lots of parallel math, so serving many users at once (batching) raises total throughput enormously.",
      "The catch: pushing throughput up usually pushes each user's latency up too, because requests share the GPU. Every production system picks an operating point: enough batching to keep costs sane, not so much that users feel the slowdown. Throughput per dollar is ultimately what makes AI products economically viable.",
    ],
    analogy: "A bus vs a taxi. Taxis (low batching) get each passenger there fast; buses (high batching) move far more people per hour per vehicle — with more waiting and stops.",
    exampleTitle: "One GPU, many users (illustrative)",
    example: "Serving 1 user alone: 60 tok/s total. Serving 32 users batched: each might get 35 tok/s, but total throughput is 32 × 35 = 1,120 tok/s — over 18× more work from the same GPU, at roughly half speed per user. That trade is the heart of inference economics.",
    tradeoffs: [
      "Higher throughput = lower cost per token, but higher per-user latency.",
      "Throughput only counts if answers arrive in time to be useful — see Goodput.",
      "Memory bandwidth, not raw compute, often caps decode throughput.",
    ],
    connects: ["batching", "latency", "goodput", "cost-optimization", "continuous-batching"],
    check: {
      q: "Why does batching raise total throughput so much on a GPU?",
      options: [
        "It makes the model smaller",
        "GPUs do parallel math; one user alone leaves most of the chip idle",
        "It skips tokens",
        "It increases the context window",
      ],
      answer: 1,
      why: "Decode for one user is memory-bound and underuses the GPU; batching shares each weight read across many users.",
    },
  },
  {
    id: "context-window", num: 5, level: 1, title: "Context Window", mins: 3,
    tagline: "How much the model can hold in mind at once",
    explain: [
      "The context window is the maximum number of tokens — prompt plus generated reply combined — a model can consider in one request. Everything inside the window is visible to the model; anything outside effectively doesn't exist. A 128K window can hold a long document; a 4K window holds a few pages.",
      "Bigger isn't free. Attention cost grows with context length, and the KV cache (Level 2) grows linearly with every token in the window, eating GPU memory that could serve other users. Long-context requests are slower to start (more prefill) and pricier. The window is also a hard wall: exceed it and the request errors or older content gets dropped.",
    ],
    analogy: "The context window is the model's desk. Everything on the desk is in view; a bigger desk fits more papers but takes longer to scan, and papers that fall off the edge are gone.",
    exampleTitle: "Fitting a codebase (illustrative)",
    example: "A 128K-token window ≈ 96,000 words ≈ a 300-page book. But filling it means the KV cache for that one request can reach tens of GB on some architectures, and prefill over 128K tokens can take seconds before the first output token appears.",
    tradeoffs: [
      "Longer context enables document QA and agents, but costs memory, latency, and money per request.",
      "Models often use the middle of very long contexts less reliably than the start and end.",
      "Stuffing everything in is usually worse than retrieving just the relevant chunks (RAG).",
    ],
    connects: ["tokens", "kv-cache", "ttft", "prefix-caching", "paged-attention"],
    check: {
      q: "A model's context window limits…",
      options: [
        "Only the prompt length",
        "Only the reply length",
        "Prompt + reply tokens combined",
        "The number of users",
      ],
      answer: 2,
      why: "Input and output tokens share the same window.",
    },
  },

  // ---------------- LEVEL 2 ----------------
  {
    id: "batching", num: 6, level: 2, title: "Batching", mins: 4,
    tagline: "Grouping requests so the GPU stops idling",
    explain: [
      "Batching means processing several requests together in one forward pass instead of one at a time. During decoding, generating a token requires reading all the model weights from GPU memory — for a single user that's a huge amount of data movement for a tiny amount of math. Batch 32 users together and the same weight read serves all 32, so total throughput skyrockets while each user slows only modestly.",
      "Classic (static) batching collects requests, runs them as a group until all finish, then starts the next group. Its weakness: a request generating 500 tokens holds its slot while a 20-token request's slot sits finished-but-blocked. Level 3's continuous batching fixes exactly that.",
    ],
    analogy: "Batching is a shared cab ride: one trip, several passengers. The car (GPU) was making the trip anyway; extra passengers are nearly free until the car fills up.",
    exampleTitle: "The batching curve (illustrative)",
    example: "Batch 1: 60 tok/s total, 60 per user. Batch 8: ~400 tok/s total, 50 per user. Batch 32: ~1,100 tok/s, ~35 per user. Batch 128: ~2,000 tok/s, ~16 per user — now each user feels it. The sweet spot is where total throughput is high but per-user speed stays above reading speed (~15–20 tok/s).",
    tradeoffs: [
      "Bigger batches: better throughput and cost, worse per-user latency.",
      "Waiting to form a batch adds queueing delay to TTFT.",
      "Batch size is capped by KV cache memory — each request in the batch needs its own cache.",
    ],
    connects: ["throughput", "continuous-batching", "kv-cache", "latency"],
    check: {
      q: "The main reason batching helps decode throughput is…",
      options: [
        "Weights are read once and shared across all requests in the batch",
        "It reduces the number of tokens generated",
        "It compresses the weights",
        "It uses CPU instead of GPU",
      ],
      answer: 0,
      why: "Decode is memory-bandwidth-bound; batching amortizes each weight read over many users.",
    },
  },
  {
    id: "kv-cache", num: 7, level: 2, title: "KV Cache", mins: 5,
    tagline: "Remembering past tokens so they aren't recomputed",
    explain: [
      "In a transformer, every token produces Key and Value vectors in every layer, and each new token attends to the keys/values of all previous tokens. Without caching, generating token 500 would recompute keys and values for tokens 1–499 — quadratic waste. The KV cache stores those vectors in GPU memory so each step only computes the new token's K/V and reuses the rest.",
      "The cache is what makes generation fast, and also what makes it memory-hungry. Its size = 2 (K and V) × layers × KV heads × head dimension × sequence length × bytes. For large models with long contexts, one request's KV cache can be several GB — often the real limit on how many users a GPU can serve at once, long before compute runs out.",
    ],
    analogy: "The KV cache is a student's notebook during an exam: instead of re-reading the whole question paper for every line of the answer, they glance at their notes. The notebook takes desk space, though — and every student needs their own.",
    exampleTitle: "Sizing a cache (real arithmetic, example model)",
    example: "Take a 32-layer model, 8 KV heads, head dim 128, 16-bit: per token = 2 × 32 × 8 × 128 × 2 bytes = 131 KB. A 8,000-token conversation → ~1 GB of KV cache for that one user. Forty such users = 40 GB — a whole GPU's spare memory, gone.",
    tradeoffs: [
      "Cache trades memory for speed: no cache = recompute everything, generation crawls.",
      "KV cache size caps batch size and context length in practice.",
      "Architectures like GQA shrink the cache by sharing KV heads (see Cache Optimization bonus).",
    ],
    connects: ["context-window", "batching", "paged-attention", "prefix-caching", "cache-optimization", "kv-aware-routing"],
    check: {
      q: "Without a KV cache, generating each new token would…",
      options: [
        "Be impossible",
        "Recompute keys/values for all previous tokens every step",
        "Use less memory but same speed",
        "Only affect the first token",
      ],
      answer: 1,
      why: "The cache exists precisely to avoid that repeated recomputation.",
    },
  },
  {
    id: "quantization", num: 8, level: 2, title: "Quantization", mins: 4,
    tagline: "Storing weights in fewer bits to save memory and time",
    explain: [
      "Quantization stores model weights at lower numeric precision: instead of 16-bit floats (2 bytes), use 8-bit integers (1 byte) or even 4-bit values (half a byte), with scaling factors to map back to approximate real values. A 70B model shrinks from 140 GB (16-bit) to 70 GB (8-bit) to 35 GB (4-bit). Smaller weights mean the model fits on cheaper hardware and reads faster from memory, which often speeds up decoding too.",
      "The cost is approximation: each weight is rounded to the nearest representable value. Modern methods (GPTQ, AWQ, GGUF k-quants) choose rounding cleverly using calibration data, so 8-bit is usually near-lossless and 4-bit loses a little quality. Go too low (2–3 bit) and quality falls off a cliff. Quantization can also apply to the KV cache and activations, not just weights.",
    ],
    analogy: "Quantization is like saving a photo as a well-compressed JPEG instead of a raw file: a fraction of the size, and at sensible settings you'd struggle to spot the difference.",
    exampleTitle: "Shrinking a 70B model",
    example: "16-bit: 140 GB → needs 2× 80 GB GPUs. 8-bit: 70 GB → fits one 80 GB GPU. 4-bit: 35 GB → fits a 48 GB workstation card, or even system RAM on a beefy desktop. Each halving also roughly halves the weight-read time per token, the decode bottleneck.",
    tradeoffs: [
      "Memory and often speed improve; quality degrades slightly, more at very low bits.",
      "Some hardware has fast paths for specific formats (INT8, FP8, INT4) — format choice matters.",
      "Quantizing needs calibration/tooling; a bad quant can hurt more than the bit-width suggests.",
    ],
    connects: ["model-weights", "running-locally", "throughput", "cost-optimization"],
    check: {
      q: "A 32B model quantized to 4-bit needs roughly how much weight memory?",
      options: ["64 GB", "32 GB", "16 GB", "4 GB"],
      answer: 2,
      why: "32B × 0.5 bytes = 16 GB.",
    },
  },
  {
    id: "ttft", num: 9, level: 2, title: "Time to First Token (TTFT)", mins: 4,
    tagline: "The wait before the answer starts appearing",
    explain: [
      "TTFT is the delay between sending a request and receiving the first generated token. It includes network time, queueing while the server is busy, and prefill — the compute-heavy pass that reads your entire prompt and builds the KV cache. Longer prompts mean longer prefill, so TTFT grows with input length.",
      "TTFT is the metric users feel as \"responsiveness\". In chat, a TTFT under ~500 ms feels snappy; several seconds feels broken, even if tokens then stream fast. Systems fight TTFT with prefix caching (skip re-reading shared prompt parts), chunked prefill, and keeping queues short — sometimes at the expense of throughput.",
    ],
    analogy: "TTFT is the pause after you ask a question before someone starts speaking. A quick \"so…\" tells you they're on it, even if the full answer takes a while.",
    exampleTitle: "Prompt length vs TTFT (illustrative)",
    example: "A short 200-token prompt might prefill in ~50 ms. A 32K-token document prompt on the same system could take 1–3 s of prefill before token one. Same model, same speed per token afterwards — TTFT is mostly about how much you asked it to read.",
    tradeoffs: [
      "Optimizing TTFT (small batches, priority for new requests) can hurt overall throughput.",
      "Long system prompts and documents inflate TTFT unless prefix-cached.",
      "TTFT says nothing about total time — pair it with ITL and output length.",
    ],
    connects: ["latency", "prefill-decode", "prefix-caching", "itl", "inference-metrics"],
    check: {
      q: "Which change most directly increases TTFT?",
      options: [
        "Asking for a longer answer",
        "Sending a much longer prompt",
        "Lowering temperature",
        "Streaming the response",
      ],
      answer: 1,
      why: "Prefill must process every prompt token before the first output token exists.",
    },
  },
  {
    id: "itl", num: 10, level: 2, title: "Inter-Token Latency (ITL)", mins: 4,
    tagline: "The rhythm of tokens once streaming starts",
    explain: [
      "Inter-token latency (also called time per output token, TPOT) is the average gap between consecutive generated tokens during decoding. Its inverse is per-user generation speed: ITL of 20 ms = 50 tokens/sec. Because decode generates strictly one token at a time per request, ITL is set by how fast the system can run one decode step for the whole batch.",
      "For reading comfort, ~15–25 tok/s already outpaces most human reading. Below ~10 tok/s streaming feels laggy; above ~60 tok/s extra speed is barely noticeable in chat (though it matters for agents and code generation, where nobody reads along). ITL worsens as batch size and context length grow, since each step reads more KV cache.",
    ],
    analogy: "If TTFT is how long before the tap turns on, ITL is the water pressure — how fast the bucket fills once it starts.",
    exampleTitle: "From ITL to reading experience",
    example: "ITL 50 ms → 20 tok/s ≈ 900 words/min, faster than comfortable reading. ITL 200 ms → 5 tok/s ≈ 225 words/min, painfully slow. A 300-token answer takes 6 s at 20 ms ITL but 60 s at 200 ms — ITL, multiplied by output length, is most of total latency.",
    tradeoffs: [
      "Lower ITL = smaller batches or faster hardware = higher cost per user.",
      "Beyond reading speed, ITL improvements matter mainly for non-interactive workloads.",
      "ITL degrades under load; the p95/p99 tail matters more than the average.",
    ],
    connects: ["ttft", "latency", "batching", "speculative-decoding", "goodput"],
    check: {
      q: "An ITL of 25 ms means a per-user speed of…",
      options: ["25 tok/s", "40 tok/s", "250 tok/s", "4 tok/s"],
      answer: 1,
      why: "1000 ms ÷ 25 ms = 40 tokens per second.",
    },
  },

  // ---------------- LEVEL 3 ----------------
  {
    id: "continuous-batching", num: 11, level: 3, title: "Continuous Batching", mins: 5,
    tagline: "Swapping requests in and out at every step",
    explain: [
      "Static batching runs a group of requests to completion together: short requests finish early but their slots stay occupied until the longest one ends, wasting GPU capacity. Continuous batching (iteration-level scheduling, popularized by Orca and now standard in vLLM-style engines) re-forms the batch at every single decode step. The moment a request emits its end token, it leaves, and a waiting request takes its slot in the very next step.",
      "The result is dramatically better GPU utilization and lower latency under real traffic, where output lengths vary wildly. New requests also don't wait for a whole batch to drain — they join at the next iteration, which keeps TTFT low even under load. This one scheduling idea is a big reason modern serving stacks are several times more efficient than naive ones.",
    ],
    analogy: "Static batching is a bus that can't pick up anyone until every passenger gets off. Continuous batching is a bus stopping constantly: people hop off and on at every stop, seats rarely empty.",
    exampleTitle: "Wasted slots (illustrative)",
    example: "Batch of 4 requests needing 10, 50, 50, 200 tokens. Static: the batch runs 200 steps; total slot-steps used = 310 of 800 possible (39%). Continuous: finished slots refill immediately, so utilization stays near 100% as long as requests are queued.",
    tradeoffs: [
      "Scheduling every step adds engine complexity — someone has to manage slots, cache blocks, preemption.",
      "A flood of new prefills can stall decoding unless prefill is chunked or prioritized carefully.",
      "Fairness needs thought: long requests shouldn't starve short ones, or vice versa.",
    ],
    connects: ["batching", "throughput", "ttft", "paged-attention", "inference-engine"],
    check: {
      q: "Continuous batching improves utilization mainly because…",
      options: [
        "It uses a smaller model",
        "Finished requests free their slot at the next step instead of waiting for the batch",
        "It generates multiple tokens per step per request",
        "It caches prompts",
      ],
      answer: 1,
      why: "Iteration-level scheduling refills slots immediately, eliminating idle slot-steps.",
    },
  },
  {
    id: "prefill-decode", num: 12, level: 3, title: "Prefill vs Decode", mins: 5,
    tagline: "Two phases with opposite personalities",
    explain: [
      "Every request runs in two phases. Prefill processes the entire prompt in parallel — all prompt tokens at once — building the KV cache and producing the first output token. It's compute-bound: big matrix multiplications that keep the GPU's arithmetic units busy. Decode then generates one token at a time; each step is small math but must read all the weights and the growing KV cache, so it's memory-bandwidth-bound and leaves compute units mostly idle.",
      "This split explains half of inference engineering. TTFT is basically prefill time; ITL is decode step time. Batching helps decode (share weight reads) far more than prefill. And because the phases want different hardware characteristics, advanced systems even split them onto different GPUs — that's Level 4's disaggregated serving.",
    ],
    analogy: "Prefill is reading the whole exam question carefully in one go. Decode is writing the answer word by word — you can't write word 50 before word 49, no matter how fast you think.",
    exampleTitle: "Same request, two clocks (illustrative)",
    example: "Prompt 2,000 tokens, answer 200 tokens. Prefill: 2,000 tokens processed in parallel in ~80 ms. Decode: 200 sequential steps at 20 ms each = 4 s. The phase handling 10× fewer tokens takes 50× longer — that's the decode bottleneck in one line.",
    tradeoffs: [
      "Mixing prefill and decode in one batch: a big prefill can stall everyone's token stream (head-of-line blocking).",
      "Chunked prefill slices long prompts into pieces interleaved with decode to smooth latency.",
      "Optimizations differ per phase: compute kernels for prefill, bandwidth and batching for decode.",
    ],
    connects: ["ttft", "itl", "kv-cache", "disaggregated-serving", "continuous-batching"],
    check: {
      q: "Decode is usually limited by…",
      options: ["Compute (FLOPs)", "Memory bandwidth — reading weights + KV cache each step", "Network speed", "Disk I/O"],
      answer: 1,
      why: "Each decode step does little math per byte read, so bandwidth is the wall.",
    },
  },
  {
    id: "prefix-caching", num: 13, level: 3, title: "Prefix Caching", mins: 4,
    tagline: "Reusing KV cache for shared prompt beginnings",
    explain: [
      "Many requests share identical beginnings: the same system prompt, few-shot examples, tool definitions, or a long document asked about repeatedly. Prefix caching stores the KV cache blocks for those shared prefixes and reuses them across requests, so prefill only processes the part of the prompt that's actually new. A cache hit on a 4,000-token system prompt skips 4,000 tokens of prefill compute.",
      "Engines like vLLM and SGLang (with its RadixAttention tree) match prefixes by hashing token blocks. The catch: reuse only works for exact token-for-token prefixes — change one word early in the prompt and everything after it misses. Prompt design (stable content first, variable content last) becomes a performance feature.",
    ],
    analogy: "It's like a restaurant prepping the same base sauce for every dish. The shared work is done once; each order only adds its unique finishing touches.",
    exampleTitle: "Agent system prompt (illustrative)",
    example: "An agent sends a 6,000-token system prompt + tools with every call, plus 200 new tokens. Without caching, each call prefills 6,200 tokens. With prefix caching, ~6,000 are hits and only ~200 are computed — TTFT and prefill cost drop by roughly 95%+ on the input side.",
    tradeoffs: [
      "Cached blocks consume GPU memory that could hold active requests' KV cache; eviction policy matters.",
      "Only exact prefixes hit — timestamps or user names early in the prompt destroy reuse.",
      "Multi-turn chat benefits naturally: each turn's prefix is the previous conversation.",
    ],
    connects: ["kv-cache", "ttft", "paged-attention", "kv-aware-routing", "cost-optimization"],
    check: {
      q: "Prefix caching speeds up requests by…",
      options: [
        "Skipping generation of repeated answers",
        "Reusing KV cache for identical prompt beginnings, skipping that prefill",
        "Compressing the model",
        "Batching more users",
      ],
      answer: 1,
      why: "Shared prefix → shared KV blocks → only the new suffix needs prefill.",
    },
  },
  {
    id: "paged-attention", num: 14, level: 3, title: "Paged Attention", mins: 5,
    tagline: "Virtual memory, but for the KV cache",
    explain: [
      "Naively, each request's KV cache is allocated as one contiguous chunk sized for the maximum possible length — wasteful, because most requests use far less, and fragmentation strands unusable gaps. PagedAttention (the core idea of vLLM) borrows virtual memory from operating systems: split the KV cache into fixed-size blocks (pages, e.g. 16 tokens each), allocate blocks on demand as the sequence grows, and keep a block table mapping logical positions to physical blocks scattered anywhere in memory.",
      "Waste drops to at most one partially-filled block per request, so far more requests fit concurrently — which means bigger batches and higher throughput. Sharing also becomes cheap: multiple requests with the same prefix can point at the same physical blocks (copy-on-write), which is exactly how prefix caching is implemented.",
    ],
    analogy: "Instead of reserving a whole bookshelf per student 'just in case', the library hands out individual shelves as books arrive, and keeps a catalog of where each student's shelves are.",
    exampleTitle: "Fragmentation math (illustrative)",
    example: "Reserve 4,096 tokens per request × 100 requests = 409,600 token-slots, but average actual use is 800 → 80% wasted. With 16-token blocks allocated on demand, waste per request is under 16 tokens — the same memory can hold roughly 4–5× more concurrent requests.",
    tradeoffs: [
      "Block-table indirection adds kernel complexity; attention kernels must gather scattered blocks.",
      "Block size is a tuning knob: smaller = less waste, more bookkeeping.",
      "When memory runs out mid-generation, requests must be preempted and recomputed or swapped.",
    ],
    connects: ["kv-cache", "prefix-caching", "continuous-batching", "inference-engine", "batching"],
    check: {
      q: "PagedAttention's main win is…",
      options: [
        "Faster attention math per token",
        "Near-zero KV cache waste, so many more requests fit in memory",
        "Smaller model weights",
        "Longer context windows for free",
      ],
      answer: 1,
      why: "On-demand blocks kill internal fragmentation, raising concurrency and throughput.",
    },
  },
  {
    id: "tensor-parallelism", num: 15, level: 3, title: "Tensor Parallelism", mins: 5,
    tagline: "Splitting one model's math across GPUs",
    explain: [
      "When a model doesn't fit on one GPU — or you want it faster — tensor parallelism slices individual weight matrices across multiple GPUs. Each GPU holds a shard of every layer and computes its part of each matrix multiply; after certain layers, GPUs exchange partial results with an all-reduce operation so everyone has the full picture before the next step.",
      "The exchange happens every layer of every token, so tensor parallelism demands very fast GPU-to-GPU links (NVLink inside a server). It shines for fitting huge models and cutting latency, but communication overhead means doubling GPUs never quite doubles speed. Alternatives split differently: pipeline parallelism puts whole layers on different GPUs; expert parallelism (Level 4) splits MoE experts.",
    ],
    analogy: "Four chefs each own one quarter of every recipe step and shout their partial results across the kitchen after each step. Fast — if the shouting is instant. Across town, it would fall apart.",
    exampleTitle: "Fitting a 70B model",
    example: "70B at 16-bit = 140 GB of weights. On 2× 80 GB GPUs with tensor parallelism, each holds ~70 GB of shards — fits, with little room for KV cache. On 4 GPUs, ~35 GB each, leaving generous cache space and faster steps, at 4× the hardware cost per replica.",
    tradeoffs: [
      "Enables models larger than one GPU and reduces per-token latency.",
      "All-reduce traffic every layer: needs NVLink-class interconnect; across nodes it can hurt.",
      "More GPUs per replica = fewer replicas = potentially lower total throughput per dollar.",
    ],
    connects: ["model-weights", "expert-parallelism", "serving-infrastructure", "quantization"],
    check: {
      q: "Tensor parallelism splits…",
      options: [
        "Requests across replicas",
        "Individual weight matrices across GPUs, syncing with all-reduce",
        "The dataset across trainers",
        "Tokens across context windows",
      ],
      answer: 1,
      why: "Each GPU computes a shard of every layer; results are combined constantly.",
    },
  },

  // ---------------- LEVEL 4 ----------------
  {
    id: "speculative-decoding", num: 16, level: 4, title: "Speculative Decoding", mins: 5,
    tagline: "Guess several tokens, verify them in one pass",
    explain: [
      "Decode is slow because the big model runs once per token. Speculative decoding uses a small, fast draft model to guess the next several tokens, then runs the big model once to verify all guesses in parallel. Accepted guesses become real tokens; at the first wrong guess, the big model's own correction is used and drafting resumes. With a good draft model, 3–5 tokens can be confirmed per big-model pass.",
      "Crucially, done correctly this is lossless: the output distribution is mathematically identical to running the big model alone — the verification step guarantees it. Speedup depends on acceptance rate: predictable text (code boilerplate, common phrases) accepts well; surprising text rejects often, wasting the draft work. Variants draft with extra heads on the same model (Medusa, EAGLE) instead of a separate small model.",
    ],
    analogy: "An intern drafts the next five sentences of an email; the senior reads them in one glance, keeps what's right, fixes the first mistake. One review pass instead of writing every word from scratch.",
    exampleTitle: "Expected tokens per pass (illustrative)",
    example: "Draft 4 tokens, acceptance 80% per token: expected accepted ≈ 0.8 + 0.64 + 0.51 + 0.41 ≈ 2.36, plus the bonus correction token ≈ 3.4 tokens per big-model pass instead of 1. Even after draft overhead, ITL can drop 2–3× at low batch sizes.",
    tradeoffs: [
      "Best at low batch / latency-sensitive serving; at high batch the GPU is already busy and gains shrink.",
      "Needs a draft model that agrees with the big model — same tokenizer, similar distribution.",
      "Extra memory for the draft model and more complex serving logic.",
    ],
    connects: ["itl", "prefill-decode", "latency", "model-routing"],
    check: {
      q: "Speculative decoding's output quality vs the big model alone is…",
      options: [
        "Slightly worse",
        "Identical in distribution — verification guarantees it",
        "Better",
        "Random",
      ],
      answer: 1,
      why: "The accept/reject verification is designed to preserve the target model's distribution exactly.",
    },
  },
  {
    id: "disaggregated-serving", num: 17, level: 4, title: "Disaggregated Serving", mins: 5,
    tagline: "Prefill and decode on separate GPU pools",
    explain: [
      "Prefill is compute-bound and bursty; decode is bandwidth-bound and steady. Running both on the same GPUs means they interfere: a long prefill stalls everyone's token stream, and hardware chosen for one phase is wrong for the other. Disaggregated serving splits them: a pool of prefill GPUs processes prompts and builds KV cache, then transfers that cache over fast interconnect to a pool of decode GPUs that streams tokens.",
      "Each pool can then be scaled and even hardware-tuned independently — more prefill capacity for document-heavy traffic, more decode capacity for long generations. The price is complexity: KV cache transfer must be fast enough not to eat the gains, scheduling across pools is harder, and a failure in either pool affects the whole request.",
    ],
    analogy: "A restaurant separating the prep kitchen from the plating line. Prep cooks chop in bulk; plating chefs finish dishes to order. Neither blocks the other — but ingredients must move between stations fast.",
    exampleTitle: "Why split (illustrative)",
    example: "Traffic: long 16K-token prompts, short 100-token answers. Monolith GPUs spend most time on prefill while decode slots starve. Disaggregated: provision prefill:decode at 3:1, each pool saturated doing what it's good at, and decode ITL stays smooth because no giant prefill ever lands on a decode GPU.",
    tradeoffs: [
      "No prefill/decode interference → better TTFT and ITL tails simultaneously.",
      "KV cache transfer bandwidth and latency become critical-path costs.",
      "Operationally complex; benefits appear mainly at large scale.",
    ],
    connects: ["prefill-decode", "ttft", "itl", "serving-infrastructure", "kv-cache"],
    check: {
      q: "Disaggregated serving separates…",
      options: [
        "Training from inference",
        "Prefill GPUs from decode GPUs, transferring KV cache between them",
        "Users by region",
        "Weights from activations",
      ],
      answer: 1,
      why: "The two phases have opposite bottlenecks, so they get separate, independently scaled pools.",
    },
  },
  {
    id: "kv-aware-routing", num: 18, level: 4, title: "KV-Aware Routing", mins: 4,
    tagline: "Sending requests where their cache already lives",
    explain: [
      "With many replicas serving traffic, a load balancer usually picks the least busy one. But if a request's prefix (system prompt, conversation history, document) is already in one replica's KV cache, routing it there skips most of prefill — a huge TTFT and cost win. KV-aware routing makes the router cache-conscious: it tracks which prefixes live on which replicas (often via a shared prefix index or consistent hashing) and weighs cache affinity against current load.",
      "The tension: always routing to the cache holder can overload that replica while others idle, and cached prefixes get evicted, making the index stale. Good routers score replicas by expected total latency — cache hit savings minus queueing cost — rather than blindly chasing hits.",
    ],
    analogy: "Choosing which bank branch to visit: the one that already has your documents on file saves you re-filling forms — unless its queue is out the door.",
    exampleTitle: "A routing decision (illustrative)",
    example: "Request with a 10K-token shared document prefix. Replica A has it cached but a 2 s queue; replica B is idle but must prefill 10K tokens (~1.5 s). B wins despite the miss. If A's queue were 200 ms, A wins easily. KV-aware routing does this arithmetic per request.",
    tradeoffs: [
      "Higher prefix-cache hit rates → lower TTFT and prefill cost fleet-wide.",
      "Affinity can create hot spots; load balancing must counterweight it.",
      "Needs a fresh index of what's cached where — stale data causes misroutes.",
    ],
    connects: ["prefix-caching", "kv-cache", "ttft", "serving-infrastructure", "model-routing"],
    check: {
      q: "KV-aware routing chooses a replica based on…",
      options: [
        "Only current load",
        "Cache affinity for the request's prefix, balanced against load",
        "Geographic distance only",
        "Random choice",
      ],
      answer: 1,
      why: "A cache hit skips prefill; the router trades that saving against queueing delay.",
    },
  },
  {
    id: "expert-parallelism", num: 19, level: 4, title: "Expert Parallelism", mins: 5,
    tagline: "Spreading MoE experts across GPUs",
    explain: [
      "Mixture-of-Experts (MoE) models replace each feed-forward layer with many 'expert' sub-networks and a router that sends each token to only a few experts (top-1 or top-2 of, say, 64). Total parameters are huge, but per-token compute stays modest. Expert parallelism distributes the experts across GPUs: each GPU hosts a subset, and tokens are dispatched (all-to-all communication) to whichever GPU holds their chosen expert, then results are combined back.",
      "The challenge is balance: if the router loves a few experts, their GPUs melt while others idle. Systems use capacity limits, load-balancing losses during training, and token dropping or rerouting at inference. Done well, expert parallelism lets a several-hundred-billion-parameter MoE serve at a per-token cost closer to a much smaller dense model.",
    ],
    analogy: "A hospital with 64 specialists. Each patient (token) sees only the 2 relevant specialists, who sit in different buildings (GPUs) — patients shuttle to them. Total expertise is vast; per-patient cost stays sane, unless everyone needs the same cardiologist.",
    exampleTitle: "MoE arithmetic (illustrative)",
    example: "A model with 64 experts of 1B params each per layer group might total 200B+ parameters, yet each token activates ~10B. Memory must hold all 200B (spread across GPUs via expert parallelism), but compute per token resembles a 10B dense model.",
    tradeoffs: [
      "Huge capacity at modest per-token compute; memory footprint stays enormous.",
      "All-to-all token dispatch needs fast interconnect and careful scheduling.",
      "Router imbalance creates hot experts and straggler GPUs.",
    ],
    connects: ["tensor-parallelism", "model-weights", "serving-infrastructure", "throughput"],
    check: {
      q: "In an MoE model, each token…",
      options: [
        "Passes through every expert",
        "Is routed to a small subset of experts (e.g. top-2 of 64)",
        "Chooses its own GPU",
        "Skips the feed-forward layers",
      ],
      answer: 1,
      why: "Sparse activation is the whole point: big total capacity, small active compute.",
    },
  },
  {
    id: "goodput", num: 20, level: 4, title: "Goodput", mins: 4,
    tagline: "Throughput that actually meets the deadline",
    explain: [
      "Raw throughput counts every token produced, even ones delivered too late to matter. Goodput counts only work completed within its service-level objective (SLO) — e.g. TTFT under 500 ms and ITL under 50 ms. A system can boast enormous throughput by batching aggressively while every user waits 10 seconds for a first token; its goodput would be near zero.",
      "Goodput is the honest capacity metric: 'how many requests per second can we serve while keeping our latency promises?' It forces the latency–throughput trade-off into a single number and exposes overload: past the saturation point, adding load increases throughput slightly but collapses goodput as queues explode.",
    ],
    analogy: "A pizza place claiming 200 pizzas/hour means nothing if they arrive cold after 90 minutes. Goodput counts only pizzas delivered hot within the promised 30 minutes.",
    exampleTitle: "Throughput vs goodput (illustrative)",
    example: "SLO: TTFT < 500 ms. At 20 req/s, 19 meet the SLO → goodput 19. Push to 40 req/s: total throughput doubles, but queues push TTFT to 3 s and only 8 req/s meet the SLO → goodput 8. The 'faster' system serves fewer happy users.",
    tradeoffs: [
      "Goodput depends on the SLO you choose; a lax SLO inflates it.",
      "Optimizing goodput may mean shedding or queueing load early rather than accepting everything.",
      "Tail latencies (p95/p99) decide goodput, not averages.",
    ],
    connects: ["throughput", "latency", "ttft", "itl", "inference-metrics"],
    check: {
      q: "Goodput differs from throughput because it…",
      options: [
        "Counts only output tokens",
        "Counts only requests meeting their latency SLO",
        "Ignores batching",
        "Measures GPU utilization",
      ],
      answer: 1,
      why: "Late work doesn't count, however much of it there is.",
    },
  },

  // ---------------- BONUS LESSONS ----------------
  {
    id: "what-is-inference", num: 1, level: 5, title: "What Is AI Inference?", mins: 4,
    tagline: "Training builds the model; inference uses it",
    explain: [
      "Training is the one-time (well, per-version) process of teaching a model: feeding it vast data, computing errors, and nudging billions of weights via backpropagation on clusters of GPUs for weeks. Inference is everything after: the trained, frozen model answering real requests, one prompt at a time, in milliseconds to seconds.",
      "The economics flip between the two. Training is a huge fixed cost paid once; inference is a per-request cost paid forever — at scale it dominates total spending, which is why this entire guide exists. Training wants maximum compute throughput on huge batches; inference wants low latency for individual users at minimum cost per token. Same math, opposite pressures.",
    ],
    analogy: "Training is writing and printing a textbook over years. Inference is a student answering questions from it, live, thousands of times a day. You optimize the printing press once; the answering happens forever.",
    exampleTitle: "Cost shape (illustrative)",
    example: "Suppose training a model costs $10M once. Serving 100M requests/month at $0.002 each = $200K/month, every month, growing with users. Within a few years inference spend dwarfs training — shaving 20% off per-token cost beats almost any other optimization.",
    tradeoffs: [
      "Inference weights are frozen: the model doesn't learn from your chats (unless retrained later).",
      "Every inference optimization trades among latency, throughput, quality, and cost.",
      "Inference runs everywhere — datacenter GPUs, laptops, phones — with wildly different constraints.",
    ],
    connects: ["model-weights", "inference-engine", "cost-optimization", "running-locally"],
    check: {
      q: "During inference, the model's weights…",
      options: ["Update with each prompt", "Stay frozen; only activations/KV cache change", "Are retrained nightly", "Shrink over time"],
      answer: 1,
      why: "Learning happens in training; inference is pure forward computation.",
    },
  },
  {
    id: "inference-engine", num: 2, level: 5, title: "The Inference Engine", mins: 5,
    tagline: "vLLM, TensorRT-LLM, SGLang — the software that serves models",
    explain: [
      "An inference engine is the runtime that loads weights onto GPUs and serves requests efficiently: scheduling batches, managing KV cache blocks, running optimized kernels, streaming tokens back. Raw frameworks like PyTorch can generate text, but naively — an engine adds continuous batching, paged attention, prefix caching, quantization support, and speculative decoding, often multiplying throughput several-fold on identical hardware.",
      "The big open-source names: vLLM (PagedAttention, broad model/hardware support, the default choice for many), TensorRT-LLM (NVIDIA's stack, heavily optimized kernels for NVIDIA GPUs), and SGLang (RadixAttention prefix reuse, strong for structured/agent workloads). llama.cpp plays the same role on CPUs and consumer hardware. Choosing an engine is choosing which optimizations you get for free.",
    ],
    analogy: "The model is an engine block; the inference engine is the whole car — transmission, cooling, fuel injection. Same block, wildly different performance depending on everything around it.",
    exampleTitle: "Same GPU, different software (illustrative)",
    example: "A naive generation loop might serve ~200 tok/s total on a GPU. The same model under a modern engine with continuous batching and paged KV cache can serve several thousand tok/s at acceptable latency — no new hardware, just scheduling and memory management.",
    tradeoffs: [
      "Engines differ in model support, hardware support, and which optimizations are mature.",
      "Peak benchmarks rarely match your traffic shape; test with realistic prompt/output lengths.",
      "Operational concerns (metrics, scaling, failure handling) matter as much as raw speed.",
    ],
    connects: ["continuous-batching", "paged-attention", "prefix-caching", "serving-infrastructure"],
    check: {
      q: "An inference engine's job is to…",
      options: [
        "Train the model faster",
        "Schedule requests, manage KV cache, and run optimized kernels for serving",
        "Collect training data",
        "Design the model architecture",
      ],
      answer: 1,
      why: "It's the serving runtime that turns weights + GPUs into an efficient API.",
    },
  },
  {
    id: "inference-metrics", num: 3, level: 5, title: "Inference Metrics Overview", mins: 4,
    tagline: "The dashboard: TTFT, ITL, throughput, goodput, cost",
    explain: [
      "Serving health is read from a handful of metrics. Latency side: TTFT (responsiveness), ITL/TPOT (streaming smoothness), end-to-end latency. Capacity side: throughput (tokens/sec, requests/sec), concurrency, GPU utilization, KV cache usage. Quality-of-service side: goodput against SLOs, error/timeout rates, and tail percentiles (p50/p95/p99) — averages hide the users having a terrible time.",
      "The business metric tying them together is cost per million tokens (or per request) at a given latency SLO. Any optimization claim should be checked against the full set: a change that doubles throughput while tripling p99 TTFT may be a regression wearing a costume.",
    ],
    analogy: "Like a car's dashboard: speed (throughput), fuel (cost), engine temperature (GPU/KV utilization), and warning lights (errors, tail latency). Watching only the speedometer ends badly.",
    exampleTitle: "Reading a dashboard (illustrative)",
    example: "TTFT p50 320 ms / p99 2.8 s, ITL 22 ms, throughput 4,500 tok/s, KV cache 92% full, goodput 96% of requests within SLO. Diagnosis: typical users are fine, but cache pressure is causing tail queueing — add capacity or trim context before it gets worse.",
    tradeoffs: [
      "Optimize the metric your users feel (usually TTFT + ITL), not the easiest to inflate (raw throughput).",
      "Percentiles over averages, always, for latency.",
      "Metrics must be sliced by prompt/output length — long requests skew everything.",
    ],
    connects: ["ttft", "itl", "throughput", "goodput", "latency"],
    check: {
      q: "Why report p99 TTFT instead of just average TTFT?",
      options: [
        "It's easier to compute",
        "Averages hide the slowest 1% of users, who may wait many seconds",
        "p99 is always smaller",
        "Averages don't exist for TTFT",
      ],
      answer: 1,
      why: "Tail latency is where user pain and SLO breaches live.",
    },
  },
  {
    id: "cache-optimization", num: 4, level: 5, title: "Cache Optimization & GQA", mins: 5,
    tagline: "Shrinking the KV cache by architecture: MHA → GQA → MQA",
    explain: [
      "The KV cache grows with the number of KV heads. Classic multi-head attention (MHA) gives every query head its own key/value head — maximum expressiveness, maximum cache. Multi-query attention (MQA) shares a single KV head across all query heads — tiny cache, some quality loss. Grouped-query attention (GQA), the modern default in models like Llama 3, splits the difference: query heads are grouped, each group sharing one KV head (e.g. 32 query heads, 8 KV heads = 4× smaller cache than MHA).",
      "Beyond architecture, cache optimization includes quantizing the KV cache itself (FP8/INT8 cache halves its size), sliding-window attention (only cache the last N tokens per layer in some layers), and prefix/paged management from Level 3. Every byte saved is another concurrent user or longer context.",
    ],
    analogy: "MHA: every student gets their own notebook. MQA: the whole class shares one notebook. GQA: each table of four students shares one — nearly as good, a quarter of the desk space.",
    exampleTitle: "GQA cache math (real arithmetic, example model)",
    example: "32 layers, head dim 128, 16-bit, 8K context. MHA with 32 KV heads: 2×32×32×128×2×8000 ≈ 4.2 GB per request. GQA with 8 KV heads: ≈ 1.05 GB. Same context, 4× more users fit — that's why GQA won.",
    tradeoffs: [
      "Fewer KV heads = smaller cache and faster decode reads, slight quality cost (GQA keeps it minimal).",
      "KV cache quantization saves memory but adds dequantization work and small error.",
      "Sliding-window layers cap cache growth but can't attend beyond the window in those layers.",
    ],
    connects: ["kv-cache", "context-window", "quantization", "batching"],
    check: {
      q: "GQA reduces KV cache size by…",
      options: [
        "Deleting old tokens",
        "Sharing one KV head among a group of query heads",
        "Compressing weights",
        "Using smaller tokens",
      ],
      answer: 1,
      why: "Fewer KV heads → proportionally smaller cache, with minimal quality loss.",
    },
  },
  {
    id: "serving-infrastructure", num: 5, level: 5, title: "Serving Infrastructure", mins: 5,
    tagline: "The full stack from API request to GPU and back",
    explain: [
      "Production serving is a stack. At the edge: API gateway (auth, rate limits, billing). Then a router/load balancer choosing a replica (ideally KV-aware). Each replica runs an inference engine on one or more GPUs, with weights in VRAM and KV cache managed in blocks. Around it: autoscaling based on queue depth and KV usage, health checks, metrics/logging, and model rollout machinery.",
      "The GPU itself is chosen for memory capacity and bandwidth first (weights + KV cache must fit; decode is bandwidth-bound), compute second. Interconnect (NVLink within a node, fast networking across nodes) decides which parallelism strategies are viable. Most 'AI infrastructure' cost is simply GPUs sitting reserved — utilization is money.",
    ],
    analogy: "A restaurant group: front desk and reservations (gateway), host seating guests (router), kitchens (GPU replicas), and management watching wait times to open more dining rooms (autoscaling).",
    exampleTitle: "One request's path (illustrative)",
    example: "Request → gateway checks API key and rate limit (5 ms) → router picks replica with the prefix cached → engine queues it, prefills the uncached suffix (TTFT ~300 ms) → tokens stream back through the gateway for 4 s → usage logged for billing. The GPU did the math; everything else made it a product.",
    tradeoffs: [
      "GPU memory capacity/bandwidth usually matter more than headline FLOPs for LLM serving.",
      "Autoscaling GPUs is slow (model loading takes minutes) — capacity planning beats reacting.",
      "Every layer adds latency and failure modes; keep the hot path lean.",
    ],
    connects: ["inference-engine", "kv-aware-routing", "tensor-parallelism", "cost-optimization"],
    check: {
      q: "For LLM decode serving, the GPU property that usually matters most is…",
      options: ["Memory capacity and bandwidth", "Ray-tracing cores", "Display outputs", "Clock speed alone"],
      answer: 0,
      why: "Weights + KV cache must fit, and decode speed tracks how fast memory can be read.",
    },
  },
  {
    id: "model-routing", num: 6, level: 5, title: "Model Routing & Cascading", mins: 4,
    tagline: "Small model first, big model only when needed",
    explain: [
      "Not every request needs the biggest model. Model routing sends each request to the cheapest model likely to handle it: classification, extraction, and simple chat to a small fast model; hard reasoning, code, and ambiguous cases to a large one. A router — rules, a classifier, or a tiny model — judges difficulty up front.",
      "Cascading goes further: try the small model, check confidence or quality (self-consistency, a verifier, format validation), and escalate to the big model only if the answer looks weak. Done well, most traffic is served cheaply and quickly while hard cases still get frontier quality. Done badly, the router misjudges and users get small-model answers to big-model questions.",
    ],
    analogy: "A clinic's triage nurse: most patients see a GP in minutes; only serious cases go to the specialist. Everyone seeing the specialist would be slow, expensive, and mostly unnecessary.",
    exampleTitle: "Cascade economics (illustrative)",
    example: "Small model costs $0.10/M tokens, large $3/M. If 80% of requests succeed on the small model and 20% escalate, blended cost ≈ 0.8×0.10 + 0.2×(0.10+3) ≈ $0.70/M — a ~4.3× saving vs sending everything to the large model, with similar quality on the hard tail.",
    tradeoffs: [
      "Router errors cost quality (too small) or money (too big); thresholds need tuning on real traffic.",
      "Cascading adds latency on escalated requests — they pay for two generations.",
      "Multiple models = multiple deployments to operate and monitor.",
    ],
    connects: ["cost-optimization", "speculative-decoding", "latency", "kv-aware-routing"],
    check: {
      q: "Cascading differs from plain routing because it…",
      options: [
        "Uses only one model",
        "Tries the small model first and escalates based on the answer's quality/confidence",
        "Routes by geography",
        "Splits one request across models token by token",
      ],
      answer: 1,
      why: "The escalation decision uses the small model's actual output, not just the request.",
    },
  },
  {
    id: "cost-optimization", num: 7, level: 5, title: "Cost Optimization", mins: 4,
    tagline: "Every technique in this guide, priced",
    explain: [
      "Inference cost per request ≈ (GPU time consumed) — driven by model size, tokens in/out, batch efficiency, and utilization. The levers, roughly in order of impact: use a smaller or quantized model; route/cascade so big models see only hard requests; cache prefixes so repeated input is nearly free; batch continuously to raise throughput; trim prompts and cap output length; keep GPUs utilized (idle reserved GPUs are pure burn).",
      "The trap is optimizing cost per token while destroying goodput or quality. The honest unit is cost per successful, in-SLO request. Measure that, then apply levers and watch it move.",
    ],
    analogy: "Running a taxi fleet: smaller cars for short trips, shared rides (batching), not driving empty (utilization), and not sending a limousine to deliver a pizza (routing).",
    exampleTitle: "Stacking levers (illustrative)",
    example: "Start: $3.00 per 1M tokens on a large model. Prefix caching cuts effective input cost 40% → ~$2.20 blended. Routing 70% to a small model → ~$0.90. Quantization + better batching → ~$0.65. Same product, ~4.6× cheaper — each lever came from a lesson in this guide.",
    tradeoffs: [
      "Cheapest per token ≠ cheapest per good answer; quality failures retry and churn users.",
      "Utilization vs latency: packing GPUs raises queueing; keep headroom for peaks.",
      "Prompt/output token discipline is free money — verbose system prompts tax every call.",
    ],
    connects: ["model-routing", "quantization", "prefix-caching", "batching", "tokens"],
    check: {
      q: "The most honest cost metric for a serving system is…",
      options: [
        "Cost per GPU-hour",
        "Cost per token at any latency",
        "Cost per successful request meeting its SLO",
        "Total monthly bill alone",
      ],
      answer: 2,
      why: "It prices in quality, latency promises, and failures — not just raw tokens.",
    },
  },
  {
    id: "diffusion-inference", num: 8, level: 5, title: "Diffusion Models Inference", mins: 4,
    tagline: "Images by iterative denoising, not token by token",
    explain: [
      "Diffusion models (Stable Diffusion, Flux, and kin) generate images differently: start from pure random noise and repeatedly denoise it in steps, guided by your text prompt, until a coherent image emerges. Each step is a full forward pass of a large network over the whole image latent — so inference cost scales with step count × image resolution, not output 'length'.",
      "Optimizations mirror LLM serving in spirit: fewer steps via better samplers and distilled/turbo models (50 steps → 4–8), lower precision, batching multiple images, caching intermediate features across steps, and compiling kernels. Latency is dominated by steps; quality rises with steps but with diminishing returns — the classic knob users actually see in image apps.",
    ],
    analogy: "LLM decode writes a sentence word by word. Diffusion is a sculptor starting from a block of static and chiseling the whole statue a little cleaner with each pass.",
    exampleTitle: "Step math (illustrative)",
    example: "At 80 ms per denoising step for a 1024×1024 image: 50 steps = 4 s per image. A distilled 6-step model = ~0.5 s — 8× faster, slightly less detail. Doubling resolution to 2048×2048 roughly quadruples per-step cost.",
    tradeoffs: [
      "More steps = better detail/coherence, linearly more latency and cost.",
      "Distilled few-step models trade some quality and diversity for big speedups.",
      "Memory scales with resolution and batch; high-res video diffusion is extremely GPU-hungry.",
    ],
    connects: ["latency", "batching", "quantization", "what-is-inference"],
    check: {
      q: "Diffusion inference cost scales mainly with…",
      options: ["Output tokens", "Denoising steps × image resolution", "Context window", "Vocabulary size"],
      answer: 1,
      why: "Every step is a full network pass over the image latent.",
    },
  },
  {
    id: "running-locally", num: 9, level: 5, title: "Running Models Locally", mins: 4,
    tagline: "LLMs on your own laptop: RAM is the boss",
    explain: [
      "Running locally means the weights live on your machine — via tools like Ollama or llama.cpp — and inference happens on your CPU/GPU. The governing constraint is memory: weights (after quantization) plus KV cache must fit in VRAM for full GPU speed, or system RAM for slower CPU/hybrid execution. Unified-memory machines (Apple Silicon) blur the line, letting the GPU use most of system RAM.",
      "The payoff: privacy (nothing leaves the machine), zero per-token cost, offline use, and no rate limits. The price: you're limited to models that fit — typically quantized 7–32B models on good consumer hardware — and speeds well below datacenter serving. The sizing math is the same as everywhere in this guide: params × bytes per weight, plus cache headroom.",
    ],
    analogy: "Cooking at home vs a restaurant: total control and no bill per meal, but your kitchen (RAM) decides what you can cook, and a banquet for 200 is not happening.",
    exampleTitle: "Fitting a model at home",
    example: "A 32B model at 4-bit ≈ 16–20 GB with overhead — comfortable on a 32 GB unified-memory laptop, tight on 16 GB. A 70B at 4-bit ≈ 40 GB — needs a 64 GB machine or a big GPU. On a 24 GB VRAM desktop card, a quantized 32B fits fully on GPU and streams fast; a 70B spills to RAM and slows sharply.",
    tradeoffs: [
      "Privacy and zero marginal cost vs model size/quality ceiling set by your RAM.",
      "Quantization is near-mandatory locally; 4-bit is the usual sweet spot.",
      "Long contexts eat KV cache RAM too — budget beyond just the weights.",
    ],
    connects: ["quantization", "model-weights", "kv-cache", "inference-engine"],
    check: {
      q: "The main factor deciding which models you can run locally is…",
      options: ["Internet speed", "Available RAM/VRAM vs quantized weight size + KV cache", "Monitor resolution", "CPU brand"],
      answer: 1,
      why: "Weights plus cache must fit in memory; everything else is secondary.",
    },
  },
];

// ---- End-to-end lifecycle: one prompt's journey ----
export interface Stage {
  title: string;
  body: string;
  topics: string[]; // topic ids involved
}

export const LIFECYCLE: Stage[] = [
  {
    title: "1 · You hit send",
    body: "Your prompt travels to the API gateway, which checks your key and rate limit. A router picks a replica — ideally one already holding your conversation's prefix in its KV cache.",
    topics: ["serving-infrastructure", "kv-aware-routing", "model-routing"],
  },
  {
    title: "2 · Tokenization",
    body: "The text is chopped into tokens and mapped to IDs. This count decides what you pay, how much context you use, and how long prefill will take.",
    topics: ["tokens", "context-window"],
  },
  {
    title: "3 · Queue & scheduling",
    body: "The inference engine slots your request into the running batch. With continuous batching you join at the next decode step instead of waiting for a whole batch to finish.",
    topics: ["inference-engine", "continuous-batching", "batching"],
  },
  {
    title: "4 · Prefill",
    body: "The model reads your entire prompt in parallel, building the KV cache block by block (paged, so no memory is wasted). Shared prefixes are reused, not recomputed. When prefill ends, the first token appears — that's your TTFT.",
    topics: ["prefill-decode", "kv-cache", "paged-attention", "prefix-caching", "ttft"],
  },
  {
    title: "5 · Decode loop",
    body: "One token at a time, each step reading all weights (possibly quantized, possibly sharded across GPUs) and attending over the KV cache. The gap between tokens is ITL; speculative decoding may draft several tokens ahead for verification.",
    topics: ["itl", "model-weights", "quantization", "tensor-parallelism", "speculative-decoding", "expert-parallelism"],
  },
  {
    title: "6 · Streaming back",
    body: "Tokens stream to your screen as they're produced, hiding total latency. Behind the scenes the system watches throughput and goodput: are requests meeting their latency SLOs, or is the fleet saturated?",
    topics: ["latency", "throughput", "goodput", "inference-metrics"],
  },
  {
    title: "7 · Finish & bill",
    body: "The end token frees your batch slot and KV blocks for the next request. Usage is logged — input tokens (minus cache hits), output tokens — and priced. Every optimization you learned shows up in that final number.",
    topics: ["cost-optimization", "disaggregated-serving", "cache-optimization"],
  },
];

// Extra glossary terms beyond the 29 lessons.
export const GLOSSARY_EXTRA: { term: string; def: string }[] = [
  { term: "SLO", def: "Service-level objective — a latency/quality promise (e.g. TTFT < 500 ms) that goodput is measured against." },
  { term: "VRAM", def: "GPU memory. Weights + KV cache must fit here for full-speed serving." },
  { term: "All-reduce", def: "Collective operation where GPUs sum partial results so each ends with the total; the heartbeat of tensor parallelism." },
  { term: "All-to-all", def: "Collective where every GPU sends different data to every other; used to dispatch tokens to MoE experts." },
  { term: "Temperature", def: "Sampling knob: low = predictable, high = creative/random token choices. Doesn't change inference cost." },
  { term: "RAG", def: "Retrieval-augmented generation: fetch relevant documents and put only those in context instead of everything." },
  { term: "FP16 / BF16 / FP8", def: "Floating-point precisions: 16-bit is the usual serving default; FP8 halves memory/bandwidth on newer GPUs." },
  { term: "Chunked prefill", def: "Slicing a long prompt's prefill into pieces interleaved with decode so streaming users don't stall." },
  { term: "Preemption", def: "Pausing a running request (and freeing/recomputing its KV cache) when memory runs out." },
  { term: "MoE", def: "Mixture of Experts: many expert sub-networks, only a few active per token. See Expert Parallelism." },
  { term: "NVLink", def: "NVIDIA's high-speed GPU-to-GPU interconnect inside a server; enables tensor/expert parallelism." },
  { term: "RadixAttention", def: "SGLang's prefix-tree KV cache reuse across requests; a form of prefix caching." },
];
