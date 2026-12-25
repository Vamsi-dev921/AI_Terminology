// Interactive diagrams: one playable simulator per lesson.
// All numbers are illustrative models of the real trade-offs, labeled as such in the UI.
import { useEffect, useMemo, useState, type ReactNode } from "react";

/* ---------- shared primitives ---------- */

export function Slider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  color: string;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  const shown = props.format ? props.format(props.value) : `${props.value}${props.unit ?? ""}`;
  return (
    <label className="block">
      <span className="mb-1 flex items-baseline justify-between gap-2 text-[13px]">
        <span className="text-[var(--dim)]">{props.label}</span>
        <span className="font-mono font-semibold text-[var(--text)]">{shown}</span>
      </span>
      <input
        type="range"
        aria-label={props.label}
        className="diag-range w-full"
        style={{ accentColor: props.color }}
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function Seg<T extends string | number>(props: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  color: string;
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <div className="mb-1.5 text-[13px] text-[var(--dim)]">{props.label}</div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={props.label}>
        {props.options.map((o) => {
          const active = o.value === props.value;
          return (
            <button
              key={String(o.value)}
              type="button"
              aria-pressed={active}
              onClick={() => props.onChange(o.value)}
              className="rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors"
              style={
                active
                  ? { background: props.color, color: "#060a14" }
                  : { background: "rgba(148,167,196,0.14)", color: "var(--text)" }
              }
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Bar(props: { label: string; pct: number; color: string; value: string }) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-[13px]">
        <span className="text-[var(--dim)]">{props.label}</span>
        <span className="font-mono font-semibold">{props.value}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${Math.max(1.5, Math.min(100, props.pct))}%`, background: props.color }}
        />
      </div>
    </div>
  );
}

export function Stats({ items }: { items: { label: string; value: string; color?: string }[] }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((s) => (
        <div key={s.label} className="rounded-xl bg-white/[0.04] px-2.5 py-2 text-center">
          <div className="font-mono text-[15px] font-bold leading-tight" style={{ color: s.color ?? "var(--text)" }}>
            {s.value}
          </div>
          <div className="mt-0.5 text-[11px] leading-tight text-[var(--dim)]">{s.label}</div>
        </div>
      ))}
    </div>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="text-[13px] leading-relaxed text-[var(--dim)]">{children}</p>;
}

export function PlayButton(props: { playing: boolean; onToggle: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={props.onToggle}
      className="rounded-full bg-white/10 px-4 py-2 text-[13px] font-semibold text-[var(--text)]"
      aria-label={props.playing ? "Pause animation" : "Play animation"}
    >
      {props.playing ? "⏸ Pause" : `▶ ${props.label ?? "Play"}`}
    </button>
  );
}

export function useTicker(playing: boolean, ms: number, max: number) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setStep((s) => (s >= max ? 0 : s + 1)), ms);
    return () => clearInterval(t);
  }, [playing, ms, max]);
  return [step, setStep] as const;
}

const fmt = (n: number, d = 0) =>
  n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

/* ---------- Level 1 ---------- */

function tokenize(text: string): string[] {
  const parts = text.match(/\s*[\p{L}]+|\s*\d+|\s*[^\s\p{L}\d]/gu) ?? [];
  const out: string[] = [];
  for (const p of parts) {
    const trimmed = p.trim();
    if (trimmed.length > 7 && /^[A-Za-z]+$/.test(trimmed)) {
      // approximate subword splitting for long/rare words
      const lead = p.slice(0, p.length - trimmed.length);
      let rest = trimmed;
      let first = true;
      while (rest.length > 4) {
        out.push((first ? lead : "") + rest.slice(0, 4));
        rest = rest.slice(4);
        first = false;
      }
      out.push(rest);
    } else {
      out.push(p);
    }
  }
  return out.filter((t) => t.length > 0);
}

function TokensDiagram({ color }: { color: string }) {
  const [text, setText] = useState("Inference is how a model answers your question, token by token!");
  const tokens = useMemo(() => tokenize(text), [text]);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-[13px] text-[var(--dim)]">Type anything — watch it become tokens (approximate tokenizer)</span>
        <textarea
          aria-label="Text to tokenize"
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 280))}
          rows={2}
          className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[15px] text-[var(--text)] outline-none focus:border-white/30"
        />
      </label>
      <div className="flex flex-wrap gap-1.5" aria-live="polite">
        {tokens.map((t, i) => (
          <span
            key={i}
            className="rounded-md px-1.5 py-1 font-mono text-[13px]"
            style={{
              background: i % 2 ? `${color}2e` : "rgba(167,139,250,0.22)",
              border: `1px solid ${i % 2 ? color : "#a78bfa"}55`,
              whiteSpace: "pre",
            }}
            title={`token #${i + 1}`}
          >
            {t.replace(/ /g, "␣")}
          </span>
        ))}
        {tokens.length === 0 && <span className="text-sm text-[var(--dim)]">Start typing…</span>}
      </div>
      <Stats
        items={[
          { label: "tokens", value: fmt(tokens.length), color },
          { label: "words", value: fmt(words) },
          { label: "chars / token", value: tokens.length ? (text.length / tokens.length).toFixed(1) : "—" },
        ]}
      />
      <Note>
        ␣ marks a space baked into the token. Long or rare words split into pieces — try “unbelievably” or paste some
        code. At an illustrative $3 per million input tokens, this text costs about $
        {((tokens.length / 1_000_000) * 3).toFixed(6)} to send.
      </Note>
    </div>
  );
}

function WeightsDiagram({ color }: { color: string }) {
  const [params, setParams] = useState(8);
  const [bits, setBits] = useState(16);
  const gb = (params * bits) / 8;
  const gpus = [
    { name: "24 GB consumer GPU", cap: 24 },
    { name: "48 GB workstation GPU", cap: 48 },
    { name: "80 GB datacenter GPU", cap: 80 },
  ];
  return (
    <div className="space-y-4">
      <Slider label="Model size" value={params} min={1} max={140} color={color} onChange={setParams} format={(v) => `${v}B params`} />
      <Seg
        label="Precision"
        color={color}
        value={bits}
        onChange={setBits}
        options={[
          { value: 16, label: "16-bit" },
          { value: 8, label: "8-bit" },
          { value: 4, label: "4-bit" },
        ]}
      />
      <div className="space-y-3">
        {gpus.map((g) => (
          <Bar
            key={g.name}
            label={g.name}
            pct={(gb / g.cap) * 100}
            color={gb <= g.cap ? color : "#fb7185"}
            value={gb <= g.cap ? `${fmt(gb, gb < 10 ? 1 : 0)} GB — fits ✓` : `${fmt(gb, 0)} GB — too big ✗`}
          />
        ))}
      </div>
      <Note>
        Weight memory = parameters × bytes each. {params}B × {bits / 8} bytes = <b className="text-[var(--text)]">{fmt(gb, 1)} GB</b>,
        and you still need room for the KV cache on top. Try 70B at 16-bit, then flip to 4-bit.
      </Note>
    </div>
  );
}

function LatencyDiagram({ color }: { color: string }) {
  const [ttft, setTtft] = useState(400);
  const [out, setOut] = useState(300);
  const [speed, setSpeed] = useState(50);
  const streamS = out / speed;
  const total = ttft / 1000 + streamS;
  const ttftPct = ((ttft / 1000) / total) * 100;
  return (
    <div className="space-y-4">
      <Slider label="Time to first token" value={ttft} min={50} max={3000} step={50} color={color} onChange={setTtft} format={(v) => `${fmt(v)} ms`} />
      <Slider label="Output length" value={out} min={20} max={1500} step={10} color={color} onChange={setOut} format={(v) => `${fmt(v)} tokens`} />
      <Slider label="Generation speed" value={speed} min={5} max={150} color={color} onChange={setSpeed} format={(v) => `${v} tok/s`} />
      <div>
        <div className="mb-1 flex justify-between text-[12px] text-[var(--dim)]">
          <span>send</span>
          <span>first token at {(ttft / 1000).toFixed(2)}s</span>
          <span>done at {total.toFixed(1)}s</span>
        </div>
        <div className="flex h-6 overflow-hidden rounded-lg">
          <div className="flex items-center justify-center text-[11px] font-semibold text-black/80 transition-all duration-300" style={{ width: `${Math.max(6, ttftPct)}%`, background: "#fbbf24" }}>
            wait
          </div>
          <div className="flex flex-1 items-center justify-center text-[11px] font-semibold text-black/80 transition-all duration-300" style={{ background: color }}>
            streaming {streamS.toFixed(1)}s
          </div>
        </div>
      </div>
      <Stats
        items={[
          { label: "total latency", value: `${total.toFixed(1)}s`, color },
          { label: "user starts reading", value: `${(ttft / 1000).toFixed(2)}s` },
          { label: "wait share", value: `${ttftPct.toFixed(0)}%` },
        ]}
      />
      <Note>Streaming doesn't shorten total latency — it moves the “something is happening” moment to the TTFT mark.</Note>
    </div>
  );
}

function ThroughputDiagram({ color }: { color: string }) {
  const [users, setUsers] = useState(32);
  const perUser = (n: number) => 65 / (1 + (n - 1) * 0.045);
  const total = perUser(users) * users;
  return (
    <div className="space-y-4">
      <Slider label="Concurrent users on one GPU" value={users} min={1} max={128} color={color} onChange={setUsers} format={(v) => `${v} users`} />
      <div className="flex h-28 items-end gap-1" aria-hidden="true">
        {[1, 2, 4, 8, 16, 32, 48, 64, 96, 128].map((n) => {
          const t = perUser(n) * n;
          const active = Math.abs(Math.log2(n) - Math.log2(users)) < 0.6;
          return (
            <div key={n} className="flex flex-1 flex-col items-center gap-1">
              <div
                className="w-full rounded-t-md transition-all duration-300"
                style={{ height: `${(t / (perUser(128) * 128)) * 88}px`, background: active ? color : "rgba(148,167,196,0.35)" }}
              />
              <span className="text-[10px] text-[var(--dim)]">{n}</span>
            </div>
          );
        })}
      </div>
      <Stats
        items={[
          { label: "total throughput", value: `${fmt(total)} tok/s`, color },
          { label: "per user", value: `${perUser(users).toFixed(0)} tok/s` },
          { label: "vs 1 user alone", value: `${(total / 65).toFixed(1)}×` },
        ]}
      />
      <Note>
        Illustrative curve: total throughput climbs steeply then flattens, while per-user speed keeps falling. The
        operating point is a business decision, not a physics one.
      </Note>
    </div>
  );
}

function ContextDiagram({ color }: { color: string }) {
  const [windowK, setWindowK] = useState(128);
  const [system, setSystem] = useState(4);
  const [history, setHistory] = useState(18);
  const [docs, setDocs] = useState(60);
  const [reply, setReply] = useState(4);
  const total = system + history + docs + reply;
  const pct = (v: number) => Math.min(100, (v / windowK) * 100);
  const over = total > windowK;
  const segs = [
    { label: "system prompt", v: system, c: "#a78bfa" },
    { label: "chat history", v: history, c: color },
    { label: "documents", v: docs, c: "#fbbf24" },
    { label: "reply space", v: reply, c: "#34d399" },
  ];
  return (
    <div className="space-y-4">
      <Seg
        label="Context window"
        color={color}
        value={windowK}
        onChange={setWindowK}
        options={[
          { value: 8, label: "8K" },
          { value: 32, label: "32K" },
          { value: 128, label: "128K" },
          { value: 1000, label: "1M" },
        ]}
      />
      <Slider label="System prompt" value={system} min={0} max={32} color="#a78bfa" onChange={setSystem} format={(v) => `${v}K`} />
      <Slider label="Chat history" value={history} min={0} max={200} color={color} onChange={setHistory} format={(v) => `${v}K`} />
      <Slider label="Documents pasted in" value={docs} min={0} max={800} step={5} color="#fbbf24" onChange={setDocs} format={(v) => `${v}K`} />
      <Slider label="Space reserved for reply" value={reply} min={1} max={32} color="#34d399" onChange={setReply} format={(v) => `${v}K`} />
      <div className="flex h-7 overflow-hidden rounded-lg bg-white/10">
        {segs.map((s) => (
          <div key={s.label} className="h-full transition-all duration-300" style={{ width: `${pct(s.v)}%`, background: s.c }} title={`${s.label}: ${s.v}K`} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[var(--dim)]">
        {segs.map((s) => (
          <span key={s.label}>
            <span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: s.c }} />
            {s.label} {s.v}K
          </span>
        ))}
      </div>
      <p className="text-[14px] font-semibold" style={{ color: over ? "#fb7185" : color }}>
        {over
          ? `✗ ${fmt(total)}K tokens into a ${windowK}K window — ${(total - windowK).toFixed(0)}K must be dropped or the request fails.`
          : `✓ ${fmt(total)}K of ${windowK}K used (${((total / windowK) * 100).toFixed(0)}%).`}
      </p>
    </div>
  );
}

/* ---------- Level 2 ---------- */

function BatchingDiagram({ color }: { color: string }) {
  const [batch, setBatch] = useState(16);
  const perUser = (n: number) => 65 / (1 + (n - 1) * 0.045);
  const waitMs = batch * 12; // illustrative time to collect the batch
  return (
    <div className="space-y-4">
      <Slider label="Batch size" value={batch} min={1} max={64} color={color} onChange={setBatch} format={(v) => `${v} requests`} />
      <div className="grid grid-cols-8 gap-1" aria-hidden="true">
        {Array.from({ length: 64 }, (_, i) => (
          <div
            key={i}
            className="aspect-square rounded-[4px] transition-all duration-200"
            style={{ background: i < batch ? color : "rgba(148,167,196,0.15)", opacity: i < batch ? 0.45 + (i / 64) * 0.55 : 1 }}
          />
        ))}
      </div>
      <Stats
        items={[
          { label: "total throughput", value: `${fmt(perUser(batch) * batch)} tok/s`, color },
          { label: "per user", value: `${perUser(batch).toFixed(0)} tok/s` },
          { label: "batch wait (illus.)", value: `~${waitMs} ms` },
        ]}
      />
      <Note>
        Each lit square is a request sharing one weight-read. Bigger batches harvest more total work per read — until
        per-user speed drops below comfortable reading (~15 tok/s) or KV cache runs out.
      </Note>
    </div>
  );
}

function KvCacheDiagram({ color }: { color: string }) {
  const [preset, setPreset] = useState("gqa8");
  const [seqK, setSeqK] = useState(8);
  const models: Record<string, { label: string; layers: number; kvHeads: number; dim: number }> = {
    gqa8: { label: "8B · 32 layers · 8 KV heads", layers: 32, kvHeads: 8, dim: 128 },
    big: { label: "70B · 80 layers · 8 KV heads", layers: 80, kvHeads: 8, dim: 128 },
    mha: { label: "32 layers · 32 KV heads (MHA)", layers: 32, kvHeads: 32, dim: 128 },
  };
  const m = models[preset] ?? models.gqa8!;
  const bytesPerToken = 2 * m.layers * m.kvHeads * m.dim * 2;
  const gb = (bytesPerToken * seqK * 1000) / 1e9;
  const fits = Math.floor(40 / gb);
  return (
    <div className="space-y-4">
      <Seg
        label="Model shape (16-bit cache)"
        color={color}
        value={preset}
        onChange={setPreset}
        options={Object.entries(models).map(([value, v]) => ({ value, label: v.label }))}
      />
      <Slider label="Conversation length" value={seqK} min={1} max={128} color={color} onChange={setSeqK} format={(v) => `${v}K tokens`} />
      <Bar label="KV cache for one request" pct={(gb / 40) * 100} color={gb > 40 ? "#fb7185" : color} value={`${gb.toFixed(2)} GB`} />
      <Stats
        items={[
          { label: "per token", value: `${fmt(bytesPerToken / 1024)} KB`, color },
          { label: "cache / request", value: `${gb.toFixed(2)} GB` },
          { label: "users in 40 GB spare", value: gb > 40 ? "0" : fmt(fits) },
        ]}
      />
      <Note>
        Formula: 2 (K+V) × layers × KV heads × head dim × bytes × tokens. This is why long contexts and many users
        fight over the same memory.
      </Note>
    </div>
  );
}

function QuantizationDiagram({ color }: { color: string }) {
  const [params, setParams] = useState(70);
  const [bits, setBits] = useState(4);
  const gb = (params * bits) / 8;
  const quality: Record<number, number> = { 16: 100, 8: 99, 4: 96, 3: 90, 2: 74 };
  const levels = Math.pow(2, bits);
  const original = 0.7319;
  const step = 2 / (levels - 1);
  const rounded = Math.round((original + 1) / step) * step - 1;
  return (
    <div className="space-y-4">
      <Slider label="Model size" value={params} min={1} max={140} color={color} onChange={setParams} format={(v) => `${v}B params`} />
      <Seg
        label="Bits per weight"
        color={color}
        value={bits}
        onChange={setBits}
        options={[16, 8, 4, 3, 2].map((b) => ({ value: b, label: `${b}-bit` }))}
      />
      <Bar label="Weight memory" pct={(gb / 140) * 100} color={color} value={`${fmt(gb, 1)} GB`} />
      <Bar label="Quality retained (illustrative)" pct={quality[bits] ?? 0} color="#34d399" value={`~${quality[bits]}%`} />
      <Note>
        One weight, value <span className="font-mono text-[var(--text)]">0.7319</span>: at {bits}-bit there are{" "}
        {fmt(levels)} possible values, so it rounds to{" "}
        <span className="font-mono text-[var(--text)]">{rounded.toFixed(4)}</span> (error {Math.abs(original - rounded).toFixed(4)}).
        Clever quantizers choose rounding per-group so billions of these tiny errors mostly cancel out.
      </Note>
    </div>
  );
}

function TtftDiagram({ color }: { color: string }) {
  const [promptK, setPromptK] = useState(16);
  const [hit, setHit] = useState(0);
  const [queue, setQueue] = useState(100);
  const prefillRate = 20000; // illustrative tokens/sec prefill
  const computed = promptK * 1000 * (1 - hit / 100);
  const prefillMs = (computed / prefillRate) * 1000;
  const ttft = queue + prefillMs + 30;
  return (
    <div className="space-y-4">
      <Slider label="Prompt length" value={promptK} min={1} max={128} color={color} onChange={setPromptK} format={(v) => `${v}K tokens`} />
      <Slider label="Prefix cache hit" value={hit} min={0} max={99} color="#34d399" onChange={setHit} format={(v) => `${v}%`} />
      <Slider label="Queue wait" value={queue} min={0} max={3000} step={50} color="#fbbf24" onChange={setQueue} format={(v) => `${fmt(v)} ms`} />
      <div className="flex h-7 overflow-hidden rounded-lg text-[11px] font-semibold text-black/80">
        <div className="flex items-center justify-center transition-all duration-300" style={{ width: `${Math.max(4, (queue / ttft) * 100)}%`, background: "#fbbf24" }}>
          queue
        </div>
        <div className="flex items-center justify-center transition-all duration-300" style={{ width: `${Math.max(4, (prefillMs / ttft) * 100)}%`, background: color }}>
          prefill {fmt(computed)} tok
        </div>
        <div className="flex flex-1 items-center justify-center bg-white/20 text-[var(--text)]">net</div>
      </div>
      <Stats
        items={[
          { label: "TTFT", value: ttft >= 1000 ? `${(ttft / 1000).toFixed(2)}s` : `${fmt(ttft)} ms`, color },
          { label: "prefill time", value: `${fmt(prefillMs)} ms` },
          { label: "feel", value: ttft < 500 ? "snappy" : ttft < 1500 ? "noticeable" : "broken-feeling" },
        ]}
      />
      <Note>Prefill rate here is an illustrative 20K tok/s. Slide the cache hit to 90% and watch a huge prompt feel instant.</Note>
    </div>
  );
}

const STREAM_TEXT =
  "Streaming makes the model feel alive because you start reading while it is still thinking about the rest of the sentence, one token at a time.";

function ItlDiagram({ color }: { color: string }) {
  const [speed, setSpeed] = useState(40);
  const [playing, setPlaying] = useState(false);
  const words = STREAM_TEXT.split(" ");
  const [shown, setShown] = useTicker(playing, Math.max(30, 1000 / (speed / 1.33)), words.length);
  return (
    <div className="space-y-4">
      <Slider label="Generation speed" value={speed} min={3} max={120} color={color} onChange={setSpeed} format={(v) => `${v} tok/s`} />
      <div className="min-h-[76px] rounded-xl bg-black/30 p-3 text-[15px] leading-relaxed">
        {words.slice(0, shown).join(" ")}
        <span className="animate-pulse" style={{ color }}>▍</span>
        {shown === 0 && <span className="text-[var(--dim)]">Press play to stream…</span>}
      </div>
      <div className="flex items-center gap-3">
        <PlayButton playing={playing} onToggle={() => { if (shown >= words.length) setShown(0); setPlaying(!playing); }} label="Stream it" />
        <button type="button" className="rounded-full bg-white/10 px-4 py-2 text-[13px] font-semibold" onClick={() => { setShown(0); setPlaying(false); }}>
          Reset
        </button>
      </div>
      <Stats
        items={[
          { label: "inter-token latency", value: `${fmt(1000 / speed)} ms`, color },
          { label: "words / min", value: fmt(speed * 45) },
          { label: "300-token answer", value: `${(300 / speed).toFixed(1)}s` },
        ]}
      />
      <Note>Human reading is ~250 words/min ≈ 6 tok/s. Anything above ~20 tok/s already outruns your eyes in chat.</Note>
    </div>
  );
}

/* ---------- Level 3 ---------- */

const CB_LENGTHS = [14, 4, 9, 20, 6, 12, 5, 16, 8, 11, 3, 18];
const CB_SLOTS = 5;

function simulateContinuous(step: number) {
  // Returns per-slot {req, progress, len} and completed count at a given step.
  const queue = CB_LENGTHS.map((len, i) => ({ req: i, len }));
  let slots: ({ req: number; len: number; done: number } | null)[] = Array(CB_SLOTS).fill(null);
  let completed = 0;
  let busySteps = 0;
  for (let t = 0; t < step; t++) {
    slots = slots.map((s) => {
      if (!s) {
        const next = queue.shift();
        return next ? { ...next, done: 0 } : null;
      }
      return s;
    });
    slots = slots.map((s) => {
      if (!s) return null;
      busySteps++;
      const done = s.done + 1;
      if (done >= s.len) {
        completed++;
        const next = queue.shift();
        return next ? { ...next, done: 0 } : null;
      }
      return { ...s, done };
    });
  }
  // fill empty slots for display at step 0
  const display = slots.map((s, i) => s ?? (queue[i] ? { ...queue[i]!, done: 0 } : null));
  return { slots: display, completed, busySteps };
}

function simulateStatic(step: number) {
  const batches: number[][] = [];
  for (let i = 0; i < CB_LENGTHS.length; i += CB_SLOTS) batches.push(CB_LENGTHS.slice(i, i + CB_SLOTS));
  let t = 0;
  let completed = 0;
  let busySteps = 0;
  for (const batch of batches) {
    const dur = Math.max(...batch);
    if (step <= t + dur) {
      const local = Math.max(0, step - t);
      const slots = batch.map((len, i) => ({
        req: batches.indexOf(batch) * CB_SLOTS + i,
        len,
        done: Math.min(local, len),
      }));
      completed += batch.filter((len) => len <= local).length;
      busySteps += batch.reduce((a, len) => a + Math.min(local, len), 0);
      while (slots.length < CB_SLOTS) slots.push({ req: -1, len: 0, done: 0 });
      return { slots, completed, busySteps };
    }
    t += dur;
    completed += batch.length;
    busySteps += batch.reduce((a, b) => a + b, 0);
  }
  return {
    slots: Array.from({ length: CB_SLOTS }, () => ({ req: -1, len: 0, done: 0 })),
    completed,
    busySteps,
  };
}

function ContinuousBatchingDiagram({ color }: { color: string }) {
  const [mode, setMode] = useState("continuous");
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useTicker(playing, 450, 30);
  const sim = mode === "continuous" ? simulateContinuous(step) : simulateStatic(step);
  const util = step === 0 ? 100 : Math.round((sim.busySteps / (CB_SLOTS * step)) * 100);
  return (
    <div className="space-y-4">
      <Seg
        label="Scheduling mode"
        color={color}
        value={mode}
        onChange={(v) => { setMode(v); setStep(0); }}
        options={[
          { value: "static", label: "Static batching" },
          { value: "continuous", label: "Continuous batching" },
        ]}
      />
      <div className="space-y-1.5">
        {sim.slots.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-14 shrink-0 font-mono text-[12px] text-[var(--dim)]">
              slot {i + 1}
            </span>
            <div className="h-5 flex-1 overflow-hidden rounded-md bg-white/[0.07]">
              {s && s.req >= 0 && (
                <div
                  className="flex h-full items-center overflow-hidden px-2 text-[11px] font-semibold text-black/80 transition-all duration-300"
                  style={{
                    width: `${s.len ? Math.max(22, (s.done / s.len) * 100) : 0}%`,
                    minWidth: "fit-content",
                    whiteSpace: "nowrap",
                    background: s.done >= s.len ? "rgba(148,167,196,0.5)" : color,
                  }}
                >
                  req #{s.req + 1} · {s.done}/{s.len}
                  {s.done >= s.len ? " ✓ done, slot idle" : ""}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <PlayButton playing={playing} onToggle={() => setPlaying(!playing)} label="Run steps" />
        <button type="button" className="rounded-full bg-white/10 px-4 py-2 text-[13px] font-semibold" onClick={() => { setStep(0); setPlaying(false); }}>
          Reset
        </button>
        <span className="font-mono text-[13px] text-[var(--dim)]">step {step}</span>
      </div>
      <Stats
        items={[
          { label: "requests completed", value: `${sim.completed} / ${CB_LENGTHS.length}`, color },
          { label: "slot utilization", value: `${Math.min(100, util)}%` },
          { label: "mode", value: mode === "continuous" ? "refill instantly" : "wait for batch" },
        ]}
      />
      <Note>
        Same 12 requests, same 5 slots. Run both modes and compare completion + utilization — static batching strands
        finished slots; continuous refills them next step.
      </Note>
    </div>
  );
}

function PrefillDecodeDiagram({ color }: { color: string }) {
  const [promptK, setPromptK] = useState(4);
  const [out, setOut] = useState(300);
  const prefillMs = (promptK * 1000) / 20000 * 1000; // 20K tok/s illustrative
  const decodeS = out / 50;
  const totalS = prefillMs / 1000 + decodeS;
  return (
    <div className="space-y-4">
      <Slider label="Prompt length" value={promptK} min={1} max={64} color="#fbbf24" onChange={setPromptK} format={(v) => `${v}K tokens`} />
      <Slider label="Answer length" value={out} min={20} max={1000} step={10} color={color} onChange={setOut} format={(v) => `${fmt(v)} tokens`} />
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-white/[0.04] p-3">
          <div className="text-[13px] font-bold" style={{ color: "#fbbf24" }}>PREFILL</div>
          <div className="mt-1 font-mono text-xl font-bold">{fmt(prefillMs)} ms</div>
          <div className="text-[12px] text-[var(--dim)]">{fmt(promptK * 1000)} tokens in parallel</div>
          <Bar label="compute use" pct={92} color="#fbbf24" value="~92%" />
          <Bar label="bandwidth use" pct={35} color="rgba(251,191,36,0.5)" value="~35%" />
        </div>
        <div className="rounded-xl bg-white/[0.04] p-3">
          <div className="text-[13px] font-bold" style={{ color }}>DECODE</div>
          <div className="mt-1 font-mono text-xl font-bold">{decodeS.toFixed(1)} s</div>
          <div className="text-[12px] text-[var(--dim)]">{fmt(out)} tokens, one by one</div>
          <Bar label="compute use" pct={12} color={color} value="~12%" />
          <Bar label="bandwidth use" pct={95} color={`${color}88`} value="~95%" />
        </div>
      </div>
      <Note>
        Total ≈ {totalS.toFixed(1)}s (illustrative rates). Prefill chews thousands of tokens in a blink because it's
        parallel and compute-bound; decode crawls token-by-token because each step re-reads the weights.
      </Note>
    </div>
  );
}

function PrefixCachingDiagram({ color }: { color: string }) {
  const [scenario, setScenario] = useState("agent");
  const [cacheOn, setCacheOn] = useState("on");
  const scenarios: Record<string, { label: string; shared: number; fresh: number }> = {
    agent: { label: "Agent: 6K system prompt + tools", shared: 6000, fresh: 200 },
    chat: { label: "Chat turn 10: long history", shared: 9000, fresh: 150 },
    doc: { label: "Doc Q&A: 40K document", shared: 40000, fresh: 80 },
    fresh: { label: "One-off question", shared: 0, fresh: 300 },
  };
  const s = scenarios[scenario] ?? scenarios.agent!;
  const computed = cacheOn === "on" ? s.fresh : s.shared + s.fresh;
  const ms = (computed / 20000) * 1000;
  const savedPct = s.shared + s.fresh ? Math.round((1 - computed / (s.shared + s.fresh)) * 100) : 0;
  return (
    <div className="space-y-4">
      <Seg label="Scenario" color={color} value={scenario} onChange={setScenario} options={Object.entries(scenarios).map(([value, v]) => ({ value, label: v.label }))} />
      <Seg
        label="Prefix cache"
        color={color}
        value={cacheOn}
        onChange={setCacheOn}
        options={[
          { value: "off", label: "Off — prefill everything" },
          { value: "on", label: "On — reuse shared prefix" },
        ]}
      />
      <div className="flex h-8 overflow-hidden rounded-lg text-[11px] font-semibold text-black/80">
        {s.shared > 0 && (
          <div
            className="flex items-center justify-center transition-all duration-300"
            style={{ width: `${(s.shared / (s.shared + s.fresh)) * 100}%`, background: cacheOn === "on" ? "#34d399" : "#fbbf24" }}
          >
            {fmt(s.shared)} shared tokens {cacheOn === "on" ? "· cache HIT, skipped" : "· recomputed"}
          </div>
        )}
        <div className="flex flex-1 items-center justify-center" style={{ background: color }}>
          {fmt(s.fresh)} new
        </div>
      </div>
      <Stats
        items={[
          { label: "tokens prefilled", value: fmt(computed), color },
          { label: "prefill time (illus.)", value: `${fmt(ms)} ms` },
          { label: "compute saved", value: cacheOn === "on" ? `${savedPct}%` : "0%" },
        ]}
      />
      <Note>Cache hits need an exact token-for-token prefix match — put stable content first, variable content last.</Note>
    </div>
  );
}

const PAGE_COLORS = ["#22d3ee", "#a78bfa", "#fbbf24", "#fb7185", "#34d399", "#f472b6", "#60a5fa", "#facc15"];

function PagedAttentionDiagram({ color }: { color: string }) {
  const [reqs, setReqs] = useState<{ id: number; tokens: number }[]>([
    { id: 0, tokens: 90 },
    { id: 1, tokens: 40 },
  ]);
  const [nextId, setNextId] = useState(2);
  const BLOCK = 16;
  const TOTAL_BLOCKS = 48;
  const blocksUsed = reqs.reduce((a, r) => a + Math.ceil(r.tokens / BLOCK), 0);
  const reservedContiguous = reqs.length * Math.ceil(1024 / BLOCK); // reserve max 1024 tokens each
  const cells: (number | null)[] = [];
  // scatter blocks non-contiguously to show paging: interleave requests
  const queues = reqs.map((r) => ({ id: r.id, left: Math.ceil(r.tokens / BLOCK) }));
  let remaining = blocksUsed;
  while (remaining > 0) {
    for (const q of queues) {
      if (q.left > 0) {
        cells.push(q.id);
        q.left--;
        remaining--;
      }
    }
  }
  while (cells.length < TOTAL_BLOCKS) cells.push(null);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded-full px-4 py-2 text-[13px] font-semibold text-black/85"
          style={{ background: color }}
          onClick={() => {
            const tokens = 30 + ((nextId * 53) % 180);
            setReqs([...reqs, { id: nextId, tokens }]);
            setNextId(nextId + 1);
          }}
        >
          + Add request
        </button>
        <button
          type="button"
          className="rounded-full bg-white/10 px-4 py-2 text-[13px] font-semibold"
          onClick={() => setReqs(reqs.map((r) => ({ ...r, tokens: r.tokens + 16 })))}
        >
          Generate 16 tokens each
        </button>
        <button
          type="button"
          className="rounded-full bg-white/10 px-4 py-2 text-[13px] font-semibold"
          onClick={() => { setReqs([{ id: 0, tokens: 90 }, { id: 1, tokens: 40 }]); setNextId(2); }}
        >
          Reset
        </button>
      </div>
      <div className="grid grid-cols-12 gap-1" aria-label="KV cache block map">
        {cells.slice(0, TOTAL_BLOCKS).map((id, i) => (
          <div
            key={i}
            className="aspect-square rounded-[4px] transition-all duration-300"
            style={{ background: id === null ? "rgba(148,167,196,0.13)" : PAGE_COLORS[id % PAGE_COLORS.length] }}
            title={id === null ? "free block" : `request #${id + 1}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[var(--dim)]">
        {reqs.map((r) => (
          <span key={r.id}>
            <span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: PAGE_COLORS[r.id % PAGE_COLORS.length] }} />
            req #{r.id + 1}: {r.tokens} tok → {Math.ceil(r.tokens / BLOCK)} blocks
          </span>
        ))}
      </div>
      <Stats
        items={[
          { label: "blocks used (paged)", value: `${blocksUsed} / ${TOTAL_BLOCKS}`, color: blocksUsed > TOTAL_BLOCKS ? "#fb7185" : color },
          { label: "waste", value: `< ${BLOCK} tok/req` },
          { label: "if reserved contiguously", value: `${reservedContiguous} blocks` },
        ]}
      />
      <Note>
        Each square is a 16-token KV block; a request's blocks can live anywhere (note the interleaving). Reserving a
        fixed 1,024-token chunk per request would need {reservedContiguous} blocks for the same work.
        {blocksUsed > TOTAL_BLOCKS ? " ⚠️ Over capacity — real engines would queue or preempt a request now." : ""}
      </Note>
    </div>
  );
}

function TensorParallelDiagram({ color }: { color: string }) {
  const [gpus, setGpus] = useState(4);
  const perGpu = 140 / gpus;
  const commPct = (gpus - 1) * 6;
  const speedup = gpus * (1 - commPct / 100);
  return (
    <div className="space-y-4">
      <Seg label="GPUs (tensor-parallel degree)" color={color} value={gpus} onChange={setGpus} options={[1, 2, 4, 8].map((g) => ({ value: g, label: `${g} GPU${g > 1 ? "s" : ""}` }))} />
      <div className="flex gap-2">
        {Array.from({ length: gpus }, (_, i) => (
          <div key={i} className="flex-1 rounded-xl border p-2.5 text-center" style={{ borderColor: `${color}66`, background: `${color}14` }}>
            <div className="text-[12px] font-bold">GPU {i + 1}</div>
            <div className="mt-1 space-y-1" aria-hidden="true">
              {[0, 1, 2].map((r) => (
                <div key={r} className="h-2 rounded-sm" style={{ background: color, opacity: 0.35 + r * 0.25, width: `${100 - i * 4}%` }} />
              ))}
            </div>
            <div className="mt-1.5 font-mono text-[12px]">{perGpu.toFixed(0)} GB shard</div>
          </div>
        ))}
      </div>
      <p className="text-center font-mono text-[12px] text-[var(--dim)]">
        {gpus > 1 ? "⇄ all-reduce after layers, every token ⇄" : "no communication — but 140 GB fits nowhere single"}
      </p>
      <Stats
        items={[
          { label: "weights per GPU", value: `${perGpu.toFixed(0)} GB`, color },
          { label: "comm overhead (illus.)", value: `${commPct}%` },
          { label: "effective speedup", value: `${speedup.toFixed(1)}×` },
        ]}
      />
      <Note>70B model at 16-bit = 140 GB. Sharding makes it fit and speeds each step, but all-reduce traffic taxes every layer — hence NVLink.</Note>
    </div>
  );
}

/* ---------- Level 4 ---------- */

function SpeculativeDiagram({ color }: { color: string }) {
  const [draft, setDraft] = useState(4);
  const [accept, setAccept] = useState(80);
  const a = accept / 100;
  const expected = a >= 1 ? draft + 1 : (1 - Math.pow(a, draft + 1)) / (1 - a);
  const [playing, setPlaying] = useState(false);
  const [round, setRound] = useTicker(playing, 900, 9);
  // deterministic accept pattern per round
  const pattern = Array.from({ length: draft }, (_, i) => {
    const v = ((round + 1) * (i + 3) * 37) % 100;
    return v < accept;
  });
  const firstReject = pattern.indexOf(false);
  const acceptedCount = firstReject === -1 ? draft : firstReject;
  return (
    <div className="space-y-4">
      <Slider label="Draft length (tokens guessed)" value={draft} min={1} max={8} color={color} onChange={setDraft} format={(v) => `${v} tokens`} />
      <Slider label="Acceptance rate per token" value={accept} min={30} max={99} color="#34d399" onChange={setAccept} format={(v) => `${v}%`} />
      <div>
        <div className="mb-1.5 text-[13px] text-[var(--dim)]">One verification pass (round {round + 1})</div>
        <div className="flex flex-wrap items-center gap-1.5">
          {pattern.map((ok, i) => {
            const state = i < acceptedCount ? "accepted" : i === acceptedCount && firstReject !== -1 ? "corrected" : "discarded";
            return (
              <span
                key={i}
                className="rounded-lg px-2.5 py-1.5 font-mono text-[13px] font-semibold transition-all"
                style={{
                  background: state === "accepted" ? "#34d399" : state === "corrected" ? "#fbbf24" : "rgba(148,167,196,0.2)",
                  color: state === "discarded" ? "var(--dim)" : "#060a14",
                  textDecoration: state === "discarded" ? "line-through" : "none",
                }}
              >
                {state === "accepted" ? "✓" : state === "corrected" ? "✎ fix" : "✗"} tok{i + 1}
              </span>
            );
          })}
          {firstReject === -1 && (
            <span className="rounded-lg bg-[#34d399] px-2.5 py-1.5 font-mono text-[13px] font-semibold text-[#060a14]">+ bonus tok</span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <PlayButton playing={playing} onToggle={() => setPlaying(!playing)} label="Run rounds" />
        <span className="text-[13px] text-[var(--dim)]">green = draft accepted · amber = big model's correction · grey = discarded</span>
      </div>
      <Stats
        items={[
          { label: "expected tokens / pass", value: expected.toFixed(2), color },
          { label: "vs normal decode", value: `${expected.toFixed(1)}× fewer passes` },
          { label: "quality change", value: "none (lossless)" },
        ]}
      />
    </div>
  );
}

function DisaggregatedDiagram({ color }: { color: string }) {
  const [mode, setMode] = useState("split");
  const [prefillLoad, setPrefillLoad] = useState(70);
  const [decodeLoad, setDecodeLoad] = useState(45);
  const monoUtil = Math.min(100, prefillLoad + decodeLoad);
  const interference = mode === "mono" && monoUtil > 85;
  return (
    <div className="space-y-4">
      <Seg
        label="Architecture"
        color={color}
        value={mode}
        onChange={setMode}
        options={[
          { value: "mono", label: "Monolith (same GPUs)" },
          { value: "split", label: "Disaggregated pools" },
        ]}
      />
      <Slider label="Prefill demand (long prompts)" value={prefillLoad} min={10} max={95} color="#fbbf24" onChange={setPrefillLoad} format={(v) => `${v}%`} />
      <Slider label="Decode demand (long answers)" value={decodeLoad} min={10} max={95} color={color} onChange={setDecodeLoad} format={(v) => `${v}%`} />
      {mode === "mono" ? (
        <div className="rounded-xl border border-white/10 p-3">
          <div className="mb-2 text-[13px] font-bold">Shared GPU pool</div>
          <Bar label="combined utilization" pct={monoUtil} color={interference ? "#fb7185" : "#fbbf24"} value={`${monoUtil}%`} />
          <p className="mt-2 text-[13px]" style={{ color: interference ? "#fb7185" : "var(--dim)" }}>
            {interference
              ? "⚠️ Saturated: big prefills stall everyone's token stream — ITL spikes, TTFT queues."
              : "Coping for now — but prefill bursts still jitter the decode stream."}
          </p>
        </div>
      ) : (
        <div className="flex items-stretch gap-2">
          <div className="flex-1 rounded-xl border border-[#fbbf2455] bg-[#fbbf2410] p-3">
            <div className="text-[13px] font-bold" style={{ color: "#fbbf24" }}>Prefill pool</div>
            <Bar label="utilization" pct={prefillLoad} color="#fbbf24" value={`${prefillLoad}%`} />
            <div className="mt-1 text-[12px] text-[var(--dim)]">compute-tuned GPUs</div>
          </div>
          <div className="flex items-center font-mono text-[12px] text-[var(--dim)]">KV&nbsp;→</div>
          <div className="flex-1 rounded-xl border p-3" style={{ borderColor: `${color}55`, background: `${color}10` }}>
            <div className="text-[13px] font-bold" style={{ color }}>Decode pool</div>
            <Bar label="utilization" pct={decodeLoad} color={color} value={`${decodeLoad}%`} />
            <div className="mt-1 text-[12px] text-[var(--dim)]">bandwidth-tuned GPUs</div>
          </div>
        </div>
      )}
      <Note>
        {mode === "split"
          ? "Each pool scales independently — add prefill GPUs for document traffic without touching decode. The KV cache transfer between pools must stay fast."
          : "One pool does both jobs. Simple, but the two phases fight — switch to disaggregated to separate them."}
      </Note>
    </div>
  );
}

function KvRoutingDiagram({ color }: { color: string }) {
  const [scenario, setScenario] = useState("balanced");
  const scenarios: Record<string, { label: string; replicas: { name: string; hit: number; queue: number }[] }> = {
    balanced: {
      label: "Cache holder is free",
      replicas: [
        { name: "Replica A", hit: 95, queue: 80 },
        { name: "Replica B", hit: 0, queue: 40 },
        { name: "Replica C", hit: 20, queue: 120 },
      ],
    },
    hot: {
      label: "Cache holder is slammed",
      replicas: [
        { name: "Replica A", hit: 95, queue: 2400 },
        { name: "Replica B", hit: 0, queue: 60 },
        { name: "Replica C", hit: 20, queue: 300 },
      ],
    },
    cold: {
      label: "Nobody has the prefix",
      replicas: [
        { name: "Replica A", hit: 0, queue: 500 },
        { name: "Replica B", hit: 0, queue: 90 },
        { name: "Replica C", hit: 0, queue: 220 },
      ],
    },
  };
  const s = scenarios[scenario] ?? scenarios.balanced!;
  const PREFILL_MS = 1500; // full prefill of the shared prefix, illustrative
  const scored = s.replicas.map((r) => ({ ...r, total: r.queue + (1 - r.hit / 100) * PREFILL_MS }));
  const best = scored.reduce((a, b) => (b.total < a.total ? b : a), scored[0]!);
  return (
    <div className="space-y-4">
      <Seg label="Scenario (request has a big shared prefix)" color={color} value={scenario} onChange={setScenario} options={Object.entries(scenarios).map(([value, v]) => ({ value, label: v.label }))} />
      <div className="grid grid-cols-3 gap-2">
        {scored.map((r) => {
          const chosen = r.name === best.name;
          return (
            <div
              key={r.name}
              className="rounded-xl border p-3 transition-all"
              style={{
                borderColor: chosen ? color : "rgba(148,167,196,0.25)",
                background: chosen ? `${color}16` : "rgba(255,255,255,0.03)",
              }}
            >
              <div className="text-[13px] font-bold">{r.name} {chosen ? "← routed" : ""}</div>
              <div className="mt-1.5 space-y-1 text-[12px] text-[var(--dim)]">
                <div>cache hit: <span className="font-mono text-[var(--text)]">{r.hit}%</span></div>
                <div>queue: <span className="font-mono text-[var(--text)]">{fmt(r.queue)} ms</span></div>
                <div>prefill left: <span className="font-mono text-[var(--text)]">{fmt((1 - r.hit / 100) * PREFILL_MS)} ms</span></div>
              </div>
              <div className="mt-2 font-mono text-[15px] font-bold" style={{ color: chosen ? color : "var(--text)" }}>
                ≈{fmt(r.total)} ms
              </div>
            </div>
          );
        })}
      </div>
      <Note>
        Expected TTFT = queue + uncached prefill (full prefix prefill ≈ {fmt(PREFILL_MS)} ms here). The router picks the
        minimum — sometimes that's the cache holder, sometimes the idle replica. Blind load balancing would miss this.
      </Note>
    </div>
  );
}

const EXPERT_TASKS: Record<string, { label: string; experts: number[] }> = {
  code: { label: "Write Python code", experts: [2, 5, 2, 7] },
  math: { label: "Solve an equation", experts: [1, 4, 1, 6] },
  chat: { label: "Casual chat", experts: [0, 3, 7, 3] },
  translate: { label: "Translate to Telugu", experts: [6, 3, 6, 0] },
};

function ExpertDiagram({ color }: { color: string }) {
  const [task, setTask] = useState("code");
  const [topk, setTopk] = useState(2);
  const t = EXPERT_TASKS[task] ?? EXPERT_TASKS.code!;
  const active = t.experts.slice(0, topk);
  return (
    <div className="space-y-4">
      <Seg label="Incoming token's job" color={color} value={task} onChange={setTask} options={Object.entries(EXPERT_TASKS).map(([value, v]) => ({ value, label: v.label }))} />
      <Seg label="Experts per token (top-k)" color={color} value={topk} onChange={setTopk} options={[1, 2, 4].map((k) => ({ value: k, label: `top-${k}` }))} />
      <div className="grid grid-cols-4 gap-2">
        {[0, 1, 2, 3].map((gpu) => (
          <div key={gpu} className="rounded-xl border border-white/10 p-2">
            <div className="mb-1.5 text-center text-[12px] font-bold text-[var(--dim)]">GPU {gpu + 1}</div>
            <div className="space-y-1.5">
              {[gpu * 2, gpu * 2 + 1].map((e) => {
                const on = active.includes(e);
                return (
                  <div
                    key={e}
                    className="rounded-lg py-2 text-center text-[13px] font-semibold transition-all"
                    style={{
                      background: on ? color : "rgba(148,167,196,0.14)",
                      color: on ? "#060a14" : "var(--dim)",
                    }}
                  >
                    Expert {e + 1} {on ? "⚡" : ""}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <Stats
        items={[
          { label: "experts total", value: "8 (toy model)", color },
          { label: "active per token", value: `${topk} of 8` },
          { label: "compute vs dense", value: `~${Math.round((topk / 8) * 100)}%` },
        ]}
      />
      <Note>
        The router sends each token to its top-{topk} experts, wherever they live — tokens shuttle across GPUs
        (all-to-all). Real MoE models have 64–256 experts; if everyone picks Expert 3, its GPU becomes the bottleneck.
      </Note>
    </div>
  );
}

function GoodputDiagram({ color }: { color: string }) {
  const [load, setLoad] = useState(24);
  const [slo, setSlo] = useState(500);
  const ttftAt = (rps: number) => 180 + Math.pow(Math.max(0, rps - 18), 2) * 14;
  const goodputAt = (rps: number) => {
    const ttft = ttftAt(rps);
    const frac = ttft <= slo ? 0.99 : Math.max(0.05, slo / ttft);
    return rps * frac;
  };
  const points = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50];
  const maxY = 50;
  return (
    <div className="space-y-4">
      <Slider label="Offered load" value={load} min={5} max={50} color={color} onChange={setLoad} format={(v) => `${v} req/s`} />
      <Seg label="TTFT SLO" color={color} value={slo} onChange={setSlo} options={[300, 500, 1000].map((s) => ({ value: s, label: `< ${s} ms` }))} />
      <div className="flex h-32 items-end gap-1.5" aria-hidden="true">
        {points.map((rps) => {
          const near = Math.abs(rps - load) <= 2;
          return (
            <div key={rps} className="flex flex-1 items-end justify-center gap-[3px]">
              <div className="w-2.5 rounded-t" style={{ height: `${(rps / maxY) * 110}px`, background: near ? "#fbbf24" : "rgba(251,191,36,0.35)" }} />
              <div className="w-2.5 rounded-t transition-all" style={{ height: `${(goodputAt(rps) / maxY) * 110}px`, background: near ? color : `${color}55` }} />
            </div>
          );
        })}
      </div>
      <div className="flex gap-4 text-[12px] text-[var(--dim)]">
        <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-[#fbbf24]" />throughput (all req/s)</span>
        <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: color }} />goodput (within SLO)</span>
      </div>
      <Stats
        items={[
          { label: "throughput", value: `${load} req/s` },
          { label: "goodput", value: `${goodputAt(load).toFixed(1)} req/s`, color },
          { label: "TTFT at this load", value: `${fmt(ttftAt(load))} ms` },
        ]}
      />
      <Note>Past saturation, throughput keeps rising while goodput collapses — queues make everyone late. Illustrative model.</Note>
    </div>
  );
}

/* ---------- Bonus lessons ---------- */

function WhatIsInferenceDiagram({ color }: { color: string }) {
  const [mode, setMode] = useState("inference");
  const data: Record<string, { steps: string[]; stats: { label: string; value: string }[]; note: string }> = {
    training: {
      steps: ["Trillions of tokens of data", "Forward pass → predictions", "Loss vs correct answers", "Backprop updates weights", "Repeat for weeks"],
      stats: [
        { label: "when", value: "once per version" },
        { label: "weights", value: "changing" },
        { label: "goal", value: "learn" },
      ],
      note: "Training is a giant fixed cost: GPU clusters, weeks of compute, weights constantly updating.",
    },
    inference: {
      steps: ["Your prompt arrives", "Tokenize + prefill", "Decode token by token", "Stream the answer", "Weights unchanged"],
      stats: [
        { label: "when", value: "every request" },
        { label: "weights", value: "frozen" },
        { label: "goal", value: "answer fast + cheap" },
      ],
      note: "Inference is a per-request cost paid forever — at scale it dominates total AI spend.",
    },
  };
  const d = data[mode] ?? data.inference!;
  return (
    <div className="space-y-4">
      <Seg
        label="Phase"
        color={color}
        value={mode}
        onChange={setMode}
        options={[
          { value: "training", label: "🏋️ Training" },
          { value: "inference", label: "⚡ Inference" },
        ]}
      />
      <div className="flex flex-col gap-1.5">
        {d.steps.map((s, i) => (
          <div key={s} className="flex items-center gap-2.5">
            <span
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[12px] font-bold text-black/85"
              style={{ background: color, opacity: 0.55 + (i / d.steps.length) * 0.45 }}
            >
              {i + 1}
            </span>
            <span className="rounded-lg bg-white/[0.05] px-3 py-1.5 text-[14px]">{s}</span>
            {i < d.steps.length - 1 && <span className="text-[var(--dim)]">↓</span>}
          </div>
        ))}
      </div>
      <Stats items={d.stats.map((s) => ({ ...s, color }))} />
      <Note>{d.note}</Note>
    </div>
  );
}

function EngineDiagram({ color }: { color: string }) {
  const [engine, setEngine] = useState("vllm");
  const engines: Record<string, { label: string; known: string; features: string[] }> = {
    vllm: {
      label: "vLLM",
      known: "PagedAttention pioneer; broad model + hardware support",
      features: ["Continuous batching", "Paged KV cache", "Prefix caching", "Quantization (AWQ/GPTQ/FP8)", "Speculative decoding"],
    },
    trt: {
      label: "TensorRT-LLM",
      known: "NVIDIA's stack; heavily optimized kernels for NVIDIA GPUs",
      features: ["Fused attention kernels", "FP8 / INT8 / INT4 paths", "In-flight batching", "Multi-GPU parallelism", "Speculative decoding"],
    },
    sglang: {
      label: "SGLang",
      known: "RadixAttention prefix reuse; strong for agents + structured output",
      features: ["Radix-tree prefix cache", "Constrained decoding", "Continuous batching", "Prefill/decode disaggregation", "Structured outputs"],
    },
    llamacpp: {
      label: "llama.cpp",
      known: "Runs quantized models on CPUs + consumer GPUs, locally",
      features: ["GGUF quantization", "CPU + GPU hybrid", "Tiny footprint", "Grammar-constrained output", "Offline, private"],
    },
  };
  const e = engines[engine] ?? engines.vllm!;
  const stack = ["Your app / API", "Gateway + router", `${e.label} engine`, "GPU kernels + KV cache", "Model weights"];
  return (
    <div className="space-y-4">
      <Seg label="Engine" color={color} value={engine} onChange={setEngine} options={Object.entries(engines).map(([value, v]) => ({ value, label: v.label }))} />
      <div className="space-y-1.5">
        {stack.map((layer, i) => {
          const isEngine = i === 2;
          return (
            <div
              key={layer}
              className="rounded-lg px-3 py-2 text-center text-[14px] font-semibold transition-all"
              style={
                isEngine
                  ? { background: color, color: "#060a14" }
                  : { background: "rgba(148,167,196,0.13)", color: "var(--dim)", margin: `0 ${Math.abs(2 - i) * 14}px` }
              }
            >
              {layer}
            </div>
          );
        })}
      </div>
      <p className="text-[14px]"><b>{e.label}:</b> <span className="text-[var(--dim)]">{e.known}</span></p>
      <div className="flex flex-wrap gap-1.5">
        {e.features.map((f) => (
          <span key={f} className="rounded-full px-2.5 py-1 text-[12px] font-medium" style={{ background: `${color}22`, color }}>
            {f}
          </span>
        ))}
      </div>
    </div>
  );
}

function MetricsDiagram({ color }: { color: string }) {
  const [ttft, setTtft] = useState(350);
  const [itl, setItl] = useState(25);
  const [tput, setTput] = useState(4500);
  const [kv, setKv] = useState(70);
  const checks = [
    { label: "TTFT < 500 ms", pass: ttft < 500 },
    { label: "ITL < 50 ms", pass: itl < 50 },
    { label: "KV cache < 90%", pass: kv < 90 },
    { label: "Throughput healthy", pass: tput > 2000 },
  ];
  const passed = checks.filter((c) => c.pass).length;
  return (
    <div className="space-y-4">
      <Slider label="TTFT (p50)" value={ttft} min={50} max={3000} step={25} color={color} onChange={setTtft} format={(v) => `${fmt(v)} ms`} />
      <Slider label="Inter-token latency" value={itl} min={5} max={200} color={color} onChange={setItl} format={(v) => `${v} ms (${fmt(1000 / v)} tok/s)`} />
      <Slider label="Throughput" value={tput} min={200} max={12000} step={100} color={color} onChange={setTput} format={(v) => `${fmt(v)} tok/s`} />
      <Slider label="KV cache usage" value={kv} min={5} max={99} color="#fbbf24" onChange={setKv} format={(v) => `${v}%`} />
      <div className="grid grid-cols-2 gap-2">
        {checks.map((c) => (
          <div
            key={c.label}
            className="rounded-xl px-3 py-2 text-[13px] font-semibold"
            style={{
              background: c.pass ? "rgba(52,211,153,0.15)" : "rgba(251,113,133,0.15)",
              color: c.pass ? "#34d399" : "#fb7185",
            }}
          >
            {c.pass ? "✓" : "✗"} {c.label}
          </div>
        ))}
      </div>
      <p className="text-[14px] font-semibold" style={{ color: passed === 4 ? "#34d399" : passed >= 2 ? "#fbbf24" : "#fb7185" }}>
        {passed === 4
          ? "Healthy: fast to start, smooth streaming, headroom to spare."
          : passed >= 2
            ? "Degraded: some users feel it — check which check failed and why."
            : "On fire: users are waiting, streaming stutters, or the cache is about to force preemptions."}
      </p>
    </div>
  );
}

function CacheOptimizationDiagram({ color }: { color: string }) {
  const [arch, setArch] = useState("gqa8");
  const [seqK, setSeqK] = useState(32);
  const archs: Record<string, { label: string; kvHeads: number; quality: string }> = {
    mha: { label: "MHA · 32 KV heads", kvHeads: 32, quality: "reference quality" },
    gqa8: { label: "GQA · 8 KV heads", kvHeads: 8, quality: "near-identical" },
    gqa4: { label: "GQA · 4 KV heads", kvHeads: 4, quality: "tiny loss" },
    mqa: { label: "MQA · 1 KV head", kvHeads: 1, quality: "noticeable loss" },
  };
  const a = archs[arch] ?? archs.gqa8!;
  const gb = (2 * 32 * a.kvHeads * 128 * 2 * seqK * 1000) / 1e9;
  const mhaGb = (2 * 32 * 32 * 128 * 2 * seqK * 1000) / 1e9;
  return (
    <div className="space-y-4">
      <Seg label="Attention architecture (32 query heads, 32 layers)" color={color} value={arch} onChange={setArch} options={Object.entries(archs).map(([value, v]) => ({ value, label: v.label }))} />
      <div className="flex items-end justify-center gap-1" aria-hidden="true">
        {Array.from({ length: 32 }, (_, i) => {
          const group = Math.floor(i / (32 / a.kvHeads));
          const palette = ["#22d3ee", "#a78bfa", "#fbbf24", "#fb7185", "#34d399", "#f472b6", "#60a5fa", "#facc15"];
          return (
            <div key={i} className="flex flex-col items-center gap-1">
              <div className="h-8 w-2 rounded-sm" style={{ background: palette[group % palette.length] }} />
              <div className="h-2 w-2 rounded-full" style={{ background: palette[group % palette.length], opacity: i % (32 / a.kvHeads) === 0 ? 1 : 0.25 }} />
            </div>
          );
        })}
      </div>
      <p className="text-center text-[12px] text-[var(--dim)]">32 query heads (bars) sharing {a.kvHeads} KV head{a.kvHeads > 1 ? "s" : ""} (dots, color = group)</p>
      <Slider label="Context length" value={seqK} min={4} max={128} step={4} color={color} onChange={setSeqK} format={(v) => `${v}K tokens`} />
      <Bar label="KV cache per request" pct={(gb / mhaGb) * 100} color={color} value={`${gb.toFixed(2)} GB`} />
      <Stats
        items={[
          { label: "cache / request", value: `${gb.toFixed(2)} GB`, color },
          { label: "vs MHA", value: `${(mhaGb / gb).toFixed(0)}× smaller` },
          { label: "quality", value: a.quality },
        ]}
      />
    </div>
  );
}

function ServingInfraDiagram({ color }: { color: string }) {
  const [active, setActive] = useState(2);
  const layers = [
    { name: "API Gateway", desc: "Auth, rate limits, billing, request validation. The front door — every request pays a few ms here." },
    { name: "Router / Load Balancer", desc: "Picks a replica, ideally KV-aware: where does this prefix already live, and who has capacity?" },
    { name: "Inference Engine", desc: "Continuous batching, paged KV cache, prefix reuse, streaming. The brain of each replica." },
    { name: "GPU(s)", desc: "Weights in VRAM, tensor/expert parallelism across cards, NVLink between them. Memory bandwidth is king." },
    { name: "Platform", desc: "Autoscaling on queue depth + KV usage, health checks, metrics, model rollouts. GPUs load models in minutes, so plan capacity ahead." },
  ];
  const layer = layers[active] ?? layers[2]!;
  return (
    <div className="space-y-4">
      <div className="space-y-1.5" role="group" aria-label="Serving stack layers">
        {layers.map((l, i) => (
          <button
            key={l.name}
            type="button"
            aria-pressed={i === active}
            onClick={() => setActive(i)}
            className="block w-full rounded-xl px-4 py-2.5 text-left text-[15px] font-semibold transition-all"
            style={
              i === active
                ? { background: color, color: "#060a14", marginLeft: 0 }
                : { background: "rgba(148,167,196,0.12)", color: "var(--text)", marginLeft: `${i * 10}px`, width: `calc(100% - ${i * 10}px)` }
            }
          >
            {i + 1}. {l.name} {i < layers.length - 1 ? <span className="float-right opacity-60">↓</span> : null}
          </button>
        ))}
      </div>
      <div className="rounded-xl bg-white/[0.04] p-3.5">
        <div className="text-[14px] font-bold" style={{ color }}>{layer.name}</div>
        <p className="mt-1 text-[14px] leading-relaxed text-[var(--dim)]">{layer.desc}</p>
      </div>
      <Note>Tap each layer. A request flows top → bottom; tokens stream back up.</Note>
    </div>
  );
}

function ModelRoutingDiagram({ color }: { color: string }) {
  const [difficulty, setDifficulty] = useState(35);
  const [threshold, setThreshold] = useState(60);
  const [cascade, setCascade] = useState("route");
  const toBig = difficulty >= threshold;
  const smallCost = 0.1;
  const bigCost = 3.0;
  const cost = cascade === "cascade" ? (toBig ? smallCost + bigCost : smallCost) : toBig ? bigCost : smallCost;
  return (
    <div className="space-y-4">
      <Seg
        label="Strategy"
        color={color}
        value={cascade}
        onChange={setCascade}
        options={[
          { value: "route", label: "Route upfront" },
          { value: "cascade", label: "Cascade (try small, escalate)" },
        ]}
      />
      <Slider label="Request difficulty" value={difficulty} min={0} max={100} color={color} onChange={setDifficulty} format={(v) => `${v}/100`} />
      <Slider label="Escalation threshold" value={threshold} min={10} max={95} color="#fbbf24" onChange={setThreshold} format={(v) => `${v}/100`} />
      <div className="relative h-8 overflow-hidden rounded-lg bg-white/10">
        <div className="absolute inset-y-0 left-0 flex items-center justify-center text-[12px] font-bold text-black/80 transition-all duration-300" style={{ width: `${threshold}%`, background: "#34d399" }}>
          small model
        </div>
        <div className="absolute inset-y-0 right-0 flex items-center justify-center text-[12px] font-bold text-black/80 transition-all duration-300" style={{ width: `${100 - threshold}%`, background: "#fb7185" }}>
          big model
        </div>
        <div className="absolute inset-y-0 w-1 bg-white shadow transition-all duration-300" style={{ left: `calc(${difficulty}% - 2px)` }} />
      </div>
      <p className="text-[14px] font-semibold">
        {cascade === "cascade"
          ? toBig
            ? "Small model tries → confidence low → escalates to big model. Two generations, frontier quality."
            : "Small model answers confidently. Done — big model never wakes up."
          : toBig
            ? "Router sends it straight to the big model."
            : "Router sends it to the small, fast, cheap model."}
      </p>
      <Stats
        items={[
          { label: "cost (illus. $/M tok)", value: `$${cost.toFixed(2)}`, color },
          { label: "vs always-big", value: `${(bigCost / cost).toFixed(1)}× cheaper` },
          { label: "latency", value: cascade === "cascade" && toBig ? "highest (2 passes)" : toBig ? "big-model speed" : "fastest" },
        ]}
      />
    </div>
  );
}

function CostDiagram({ color }: { color: string }) {
  const [reqDay, setReqDay] = useState(50000);
  const [tokPerReq, setTokPerReq] = useState(1200);
  const [levers, setLevers] = useState<string[]>(["cache"]);
  const toggle = (id: string) => setLevers(levers.includes(id) ? levers.filter((l) => l !== id) : [...levers, id]);
  const leverDefs = [
    { id: "cache", label: "Prefix caching", factor: 0.7 },
    { id: "route", label: "Model routing / cascade", factor: 0.45 },
    { id: "quant", label: "Quantization + batching", factor: 0.75 },
    { id: "trim", label: "Trim prompts + cap outputs", factor: 0.85 },
  ];
  const baseMonthly = (reqDay * 30 * tokPerReq) / 1e6 * 3; // $3/M tokens illustrative
  const factor = leverDefs.filter((l) => levers.includes(l.id)).reduce((a, l) => a * l.factor, 1);
  const monthly = baseMonthly * factor;
  return (
    <div className="space-y-4">
      <Slider label="Requests per day" value={reqDay} min={1000} max={500000} step={1000} color={color} onChange={setReqDay} format={(v) => fmt(v)} />
      <Slider label="Tokens per request (in + out)" value={tokPerReq} min={200} max={8000} step={100} color={color} onChange={setTokPerReq} format={(v) => fmt(v)} />
      <div>
        <div className="mb-1.5 text-[13px] text-[var(--dim)]">Optimization levers (tap to toggle)</div>
        <div className="flex flex-wrap gap-1.5">
          {leverDefs.map((l) => {
            const on = levers.includes(l.id);
            return (
              <button
                key={l.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(l.id)}
                className="rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors"
                style={on ? { background: color, color: "#060a14" } : { background: "rgba(148,167,196,0.14)", color: "var(--text)" }}
              >
                {on ? "✓ " : ""}{l.label} (−{Math.round((1 - l.factor) * 100)}%)
              </button>
            );
          })}
        </div>
      </div>
      <Bar label="Monthly cost vs no optimization" pct={factor * 100} color={color} value={`$${fmt(monthly)} / mo`} />
      <Stats
        items={[
          { label: "baseline / month", value: `$${fmt(baseMonthly)}` },
          { label: "optimized / month", value: `$${fmt(monthly)}`, color },
          { label: "saved / year", value: `$${fmt((baseMonthly - monthly) * 12)}` },
        ]}
      />
      <Note>Baseline assumes an illustrative $3 per million tokens, all on the big model. Lever percentages are illustrative — your mileage varies, the stacking effect doesn't.</Note>
    </div>
  );
}

function DiffusionDiagram({ color }: { color: string }) {
  const [steps, setSteps] = useState(28);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useTicker(playing, 140, 40);
  const frac = Math.min(1, progress / 40);
  const N = 14;
  const cells = useMemo(() => {
    const out: { noise: number; shape: number }[] = [];
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const dx = x - (N - 1) / 2;
        const dy = y - (N - 1) / 2;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const shape = dist < 4.6 && dist > 2.2 ? 1 : dist <= 2.2 ? 0.55 : 0.08;
        const noise = ((x * 37 + y * 61) % 100) / 100;
        out.push({ noise, shape });
      }
    }
    return out;
  }, []);
  const quality = Math.round(100 * (1 - Math.exp(-steps / 14)));
  return (
    <div className="space-y-4">
      <Slider label="Denoising steps" value={steps} min={2} max={60} color={color} onChange={setSteps} format={(v) => `${v} steps`} />
      <div className="mx-auto grid w-full max-w-[280px] gap-[2px]" style={{ gridTemplateColumns: `repeat(${N}, 1fr)` }} aria-label="Denoising preview">
        {cells.map((c, i) => {
          const v = c.noise * (1 - frac) + c.shape * frac;
          return (
            <div
              key={i}
              className="aspect-square rounded-[2px]"
              style={{ background: `rgba(52,211,153,${0.06 + v * 0.9})` }}
            />
          );
        })}
      </div>
      <div className="flex items-center justify-center gap-3">
        <PlayButton playing={playing} onToggle={() => { if (progress >= 40) setProgress(0); setPlaying(!playing); }} label="Denoise" />
        <span className="font-mono text-[13px] text-[var(--dim)]">step {Math.round(frac * steps)} / {steps}</span>
      </div>
      <Stats
        items={[
          { label: "time / image (illus.)", value: `${(steps * 0.08).toFixed(1)}s`, color },
          { label: "detail (illustrative)", value: `~${quality}%` },
          { label: "vs 50-step baseline", value: `${(50 / steps).toFixed(1)}× speed` },
        ]}
      />
      <Note>Each step is a full network pass over the image. Few-step distilled models trade a little detail for big speedups.</Note>
    </div>
  );
}

function LocalDiagram({ color }: { color: string }) {
  const [ram, setRam] = useState(32);
  const [params, setParams] = useState(32);
  const [bits, setBits] = useState(4);
  const weights = (params * bits) / 8;
  const total = weights * 1.15 + 1.5; // overhead + KV cache headroom, illustrative
  const fits = total <= ram;
  const speed = !fits ? "spills to disk — crawling" : bits <= 4 && params <= 14 ? "very fast" : params <= 32 ? "comfortable chat speed" : "slow but usable";
  return (
    <div className="space-y-4">
      <Seg label="Your machine's RAM / VRAM" color={color} value={ram} onChange={setRam} options={[8, 16, 24, 32, 64, 128].map((r) => ({ value: r, label: `${r} GB` }))} />
      <Seg label="Model size" color={color} value={params} onChange={setParams} options={[3, 8, 14, 32, 70].map((p) => ({ value: p, label: `${p}B` }))} />
      <Seg label="Quantization" color={color} value={bits} onChange={setBits} options={[16, 8, 4].map((b) => ({ value: b, label: `${b}-bit` }))} />
      <Bar label="Memory needed (weights + overhead + KV headroom)" pct={(total / ram) * 100} color={fits ? color : "#fb7185"} value={`${total.toFixed(1)} / ${ram} GB`} />
      <p className="text-[15px] font-bold" style={{ color: fits ? "#34d399" : "#fb7185" }}>
        {fits ? `✓ Fits — expect ${speed}.` : `✗ Doesn't fit — ${speed}. Quantize more or pick a smaller model.`}
      </p>
      <Note>
        Weights alone: {params}B × {bits / 8} bytes = {weights.toFixed(1)} GB. Long contexts need extra KV cache room
        on top — budget beyond the weights.
      </Note>
    </div>
  );
}

/* ---------- registry ---------- */

const DIAGRAMS: Record<string, (props: { color: string }) => ReactNode> = {
  tokens: TokensDiagram,
  "model-weights": WeightsDiagram,
  latency: LatencyDiagram,
  throughput: ThroughputDiagram,
  "context-window": ContextDiagram,
  batching: BatchingDiagram,
  "kv-cache": KvCacheDiagram,
  quantization: QuantizationDiagram,
  ttft: TtftDiagram,
  itl: ItlDiagram,
  "continuous-batching": ContinuousBatchingDiagram,
  "prefill-decode": PrefillDecodeDiagram,
  "prefix-caching": PrefixCachingDiagram,
  "paged-attention": PagedAttentionDiagram,
  "tensor-parallelism": TensorParallelDiagram,
  "speculative-decoding": SpeculativeDiagram,
  "disaggregated-serving": DisaggregatedDiagram,
  "kv-aware-routing": KvRoutingDiagram,
  "expert-parallelism": ExpertDiagram,
  goodput: GoodputDiagram,
  "what-is-inference": WhatIsInferenceDiagram,
  "inference-engine": EngineDiagram,
  "inference-metrics": MetricsDiagram,
  "cache-optimization": CacheOptimizationDiagram,
  "serving-infrastructure": ServingInfraDiagram,
  "model-routing": ModelRoutingDiagram,
  "cost-optimization": CostDiagram,
  "diffusion-inference": DiffusionDiagram,
  "running-locally": LocalDiagram,
};

export function Diagram({ id, color }: { id: string; color: string }) {
  const Cmp = DIAGRAMS[id];
  if (!Cmp) return null;
  return <Cmp key={id} color={color} />;
}
