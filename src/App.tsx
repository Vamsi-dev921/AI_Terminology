import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TOPICS, LEVELS, LIFECYCLE, GLOSSARY_EXTRA, type Topic } from "./data";
import { Diagram } from "./diagrams";
import { FLOW_DIAGRAMS, FlowCanvas, LIFECYCLE_FLOW } from "./flow";
import { V2App, VersionSwitch } from "./v2/V2App";
import { usePageSeo } from "./seo";

/* ============================================================
   Introduction to AI — course player
   Shell: course sidebar · persistent animated stage · narrative rail
   Each lesson is a step-by-step playback over one persistent scene.
   (the lesson's interactive diagram, mounted once per lesson).
   ============================================================ */

type View =
  | { kind: "home" }
  | { kind: "topic"; id: string; step: number }
  | { kind: "lifecycle" }
  | { kind: "glossary" }
  | { kind: "quiz" };

const TOPIC_MAP = new Map(TOPICS.map((t) => [t.id, t]));
const CORE = TOPICS.filter((t) => t.level <= 4);
const levelColor = (t: Topic) => LEVELS[t.level]?.color ?? "#22d3ee";
const STORAGE_KEY = "introduction-to-ai:progress:v1";

interface Progress {
  learned: string[];
  quiz: { bestScore: number; lastScore: number; attempts: number };
}
const EMPTY_PROGRESS: Progress = { learned: [], quiz: { bestScore: 0, lastScore: 0, attempts: 0 } };

function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<Progress>;
    return {
      learned: Array.isArray(parsed.learned) ? parsed.learned.filter((x) => typeof x === "string") : [],
      quiz: {
        bestScore: parsed.quiz?.bestScore ?? 0,
        lastScore: parsed.quiz?.lastScore ?? 0,
        attempts: parsed.quiz?.attempts ?? 0,
      },
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

/* ---------------- routing: clean URLs (/lessons/<id>/) + legacy hash (#/lesson/<id>/<step>) ---------------- */

function parseHash(): View {
  const h = window.location.hash.replace(/^#\/?/, "");
  const parts = h.split("/").filter(Boolean);
  if (parts[0] === "lesson" && parts[1] && TOPIC_MAP.has(parts[1])) {
    const step = Math.max(0, Math.min(STEPS.length - 1, parseInt(parts[2] ?? "0", 10) || 0));
    return { kind: "topic", id: parts[1], step };
  }
  if (parts[0] === "lifecycle") return { kind: "lifecycle" };
  if (parts[0] === "glossary") return { kind: "glossary" };
  if (parts[0] === "quiz") return { kind: "quiz" };

  // Support real SEO paths like /lessons/kv-cache/, /lifecycle/, /glossary/, /quiz/
  const pathParts = window.location.pathname.split("/").filter(Boolean);
  const lessonIdx = pathParts.indexOf("lessons");
  if (lessonIdx !== -1) {
    const id = pathParts[lessonIdx + 1];
    if (id && TOPIC_MAP.has(id)) {
      const step = Math.max(0, Math.min(STEPS.length - 1, parseInt(pathParts[lessonIdx + 2] ?? "0", 10) || 0));
      return { kind: "topic", id, step };
    }
  }
  const last = pathParts[pathParts.length - 1];
  if (last === "lifecycle") return { kind: "lifecycle" };
  if (last === "glossary") return { kind: "glossary" };
  if (last === "quiz") return { kind: "quiz" };

  return { kind: "home" };
}

function go(view: View) {
  const hash =
    view.kind === "topic"
      ? `#/lesson/${view.id}/${view.step}`
      : view.kind === "home"
        ? "#/"
        : `#/${view.kind}`;
  if (window.location.hash === hash) window.dispatchEvent(new HashChangeEvent("hashchange"));
  else window.location.hash = hash;
}

/* ---------------- lesson step model ----------------
   One idea per step. Content is derived from the lesson data,
   so every lesson gets the same playback rhythm:
   idea → mechanism → play → numbers → trade-offs → check → recap */

interface StepDef {
  key: string;
  label: string;
  hint: string; // stage HUD caption while this step is active
}
const STEPS: StepDef[] = [
  { key: "idea", label: "The idea", hint: "read first — the visual on the right just supports the idea" },
  { key: "how", label: "How it works", hint: "the mechanism behind the picture" },
  { key: "play", label: "Play with it", hint: "your turn — drag, tap, break it" },
  { key: "numbers", label: "By the numbers", hint: "one concrete calculation to anchor it" },
  { key: "tradeoffs", label: "Trade-offs", hint: "what you gain, what you pay" },
  { key: "check", label: "Check yourself", hint: "one question before the recap" },
  { key: "recap", label: "Recap", hint: "the idea, compressed" },
];
const RECAP_STEP = STEPS.length - 1;

const VERSION_KEY = "introduction-to-ai:ui-version";

function loadVersion(): "v1" | "v2" {
  try {
    return localStorage.getItem(VERSION_KEY) === "v2" ? "v2" : "v1";
  } catch {
    return "v1";
  }
}

export function App() {
  const [uiVersion, setUiVersion] = useState<"v1" | "v2">(loadVersion);
  const [view, setView] = useState<View>(() => parseHash());
  const [notice, setNotice] = useState("");
  const [progress, setProgress] = useState<Progress>(loadProgress);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);

  const switchVersion = useCallback((v: "v1" | "v2") => {
    setUiVersion(v);
    try {
      localStorage.setItem(VERSION_KEY, v);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const onHash = () => {
      setView(parseHash());
      setSidebarOpen(false);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      setNotice("Couldn't save your progress in this browser.");
    }
  }, [progress]);

  // Ctrl/Cmd+K search palette, anywhere (V1 only; V2 handles its own)
  useEffect(() => {
    if (uiVersion === "v2") return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [uiVersion]);

  const learned = useMemo(() => new Set(progress.learned), [progress.learned]);
  const setLearned = useCallback((topicId: string, value: boolean) => {
    setProgress((prev) => ({
      ...prev,
      learned: value
        ? [...new Set([...prev.learned, topicId])]
        : prev.learned.filter((id) => id !== topicId),
    }));
  }, []);
  const saveQuiz = (score: number) =>
    setProgress((prev) => ({
      ...prev,
      quiz: {
        bestScore: Math.max(prev.quiz.bestScore, score),
        lastScore: score,
        attempts: prev.quiz.attempts + 1,
      },
    }));

  const openTopic = useCallback((id: string, step = 0) => go({ kind: "topic", id, step }), []);
  const coreLearned = CORE.filter((t) => learned.has(t.id)).length;
  const activeTopic = view.kind === "topic" ? TOPIC_MAP.get(view.id) : undefined;

  usePageSeo(view, activeTopic);

  // Scroll the content column (not the page) back to top on view change,
  // but keep position while stepping within a lesson.
  const viewKey = view.kind === "topic" ? `topic:${view.id}` : view.kind;
  useEffect(() => {
    if (uiVersion === "v2") return;
    mainRef.current?.scrollTo({ top: 0 });
    window.scrollTo(0, 0);
  }, [viewKey, uiVersion]);

  if (uiVersion === "v2") {
    return (
      <V2App
        view={view}
        progress={progress}
        learned={learned}
        onSetLearned={setLearned}
        onSaveQuiz={saveQuiz}
        onResetProgress={() => {
          setProgress(EMPTY_PROGRESS);
          setNotice("Progress reset. Fresh start!");
        }}
        onSwitchVersion={switchVersion}
      />
    );
  }

  return (
    <div className="flex min-h-screen text-[var(--text)] lg:h-screen lg:overflow-hidden">
      {/* mobile scrim */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close course menu"
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        view={view}
        learned={learned}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onOpenTopic={openTopic}
        onSearch={() => setPaletteOpen(true)}
        coreLearned={coreLearned}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* top bar */}
        <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#070b16f2] pt-safe backdrop-blur lg:static">
          <div className="flex items-center gap-2 px-3 py-2.5 sm:px-5">
            <button
              type="button"
              className="rounded-lg bg-white/10 px-3 py-2 text-[14px] font-bold lg:hidden"
              aria-label="Open course menu"
              onClick={() => setSidebarOpen(true)}
            >
              ☰ Lessons
            </button>
            <span className="min-w-0 truncate font-mono text-[12px] uppercase tracking-[0.18em] text-[var(--dim)]">
              {activeTopic
                ? `${LEVELS[activeTopic.level]?.name} · ${activeTopic.title}`
                : view.kind === "home"
                  ? "AI Inference Engineering · course map"
                  : view.kind}
            </span>
            <span className="ml-auto hidden shrink-0 font-mono text-[12px] text-[var(--dim)] sm:block">
              {coreLearned}/20 core · {learned.size}/29 learned
            </span>
            <VersionSwitch version="v1" onChange={switchVersion} />
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="shrink-0 rounded-lg border border-white/10 bg-white/[0.06] px-3 py-2 font-mono text-[12px] text-[var(--dim)] hover:text-white"
              aria-label="Search lessons (Ctrl+K)"
            >
              ⌕ Search <span className="ml-1 rounded border border-white/15 px-1">⌃K</span>
            </button>
          </div>
          <div className="h-[3px] bg-white/[0.06]">
            <div
              className="h-full bg-gradient-to-r from-[#22d3ee] via-[#a78bfa] to-[#fb7185] transition-all duration-500"
              style={{ width: `${(learned.size / TOPICS.length) * 100}%` }}
            />
          </div>
        </header>

        <div ref={mainRef} className="min-w-0 flex-1 lg:overflow-y-auto">
          {notice && (
            <div role="status" className="mx-4 mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#fbbf2455] bg-[#fbbf2414] px-4 py-2.5 text-[14px]">
              <span>{notice}</span>
              <button type="button" aria-label="Dismiss notice" className="shrink-0 px-2 font-bold" onClick={() => setNotice("")}>
                ✕
              </button>
            </div>
          )}

          {view.kind === "home" && (
            <Home
              learned={learned}
              quizBest={progress.quiz.bestScore}
              quizAttempts={progress.quiz.attempts}
              onOpen={openTopic}
              onReset={() => {
                setProgress(EMPTY_PROGRESS);
                setNotice("Progress reset. Fresh start!");
              }}
            />
          )}
          {view.kind === "topic" && activeTopic && (
            <LessonPlayer
              key={activeTopic.id}
              topic={activeTopic}
              step={view.step}
              learned={learned.has(activeTopic.id)}
              onStep={(s) => go({ kind: "topic", id: activeTopic.id, step: s })}
              onOpen={openTopic}
              onSetLearned={setLearned}
              paletteOpen={paletteOpen}
            />
          )}
          {view.kind === "lifecycle" && (
            <div className="w-full px-4 pb-16 sm:px-6 2xl:px-10">
              <LifecyclePage learned={learned} onOpen={openTopic} />
            </div>
          )}
          {view.kind === "glossary" && (
            <div className="w-full px-4 pb-16 sm:px-6 2xl:px-10">
              <GlossaryPage learned={learned} onOpen={openTopic} />
            </div>
          )}
          {view.kind === "quiz" && (
            <div className="w-full px-4 pb-16 sm:px-6 2xl:px-10">
              <QuizPage
                best={progress.quiz.bestScore}
                attempts={progress.quiz.attempts}
                onSave={saveQuiz}
                onOpen={openTopic}
                learned={learned}
              />
            </div>
          )}
          <div className="pb-safe" />
        </div>
      </div>

      {paletteOpen && (
        <SearchPalette
          learned={learned}
          onClose={() => setPaletteOpen(false)}
          onOpen={(id) => {
            setPaletteOpen(false);
            openTopic(id);
          }}
        />
      )}
    </div>
  );
}

/* ---------------- sidebar: the course ---------------- */

function Sidebar(props: {
  view: View;
  learned: Set<string>;
  open: boolean;
  onClose: () => void;
  onOpenTopic: (id: string) => void;
  onSearch: () => void;
  coreLearned: number;
}) {
  const activeId = props.view.kind === "topic" ? props.view.id : null;
  const activeLevel = activeId ? TOPIC_MAP.get(activeId)?.level : undefined;
  const [expanded, setExpanded] = useState<Record<number, boolean>>({ 1: true });
  // Always keep the active lesson's module open
  useEffect(() => {
    if (activeLevel) setExpanded((e) => ({ ...e, [activeLevel]: true }));
  }, [activeLevel]);

  const navItem = (kind: View["kind"], label: string) => (
    <button
      type="button"
      aria-pressed={props.view.kind === kind}
      onClick={() => go({ kind } as View)}
      className={`w-full rounded-lg px-3 py-2 text-left text-[13.5px] font-semibold transition-colors ${
        props.view.kind === kind ? "bg-white/[0.12] text-white" : "text-[var(--dim)] hover:bg-white/[0.06] hover:text-white"
      }`}
    >
      {label}
    </button>
  );

  return (
    <aside
      aria-label="Course lessons"
      className={`fixed inset-y-0 left-0 z-50 flex w-[300px] shrink-0 lg:w-[320px] 2xl:w-[368px] flex-col border-r border-white/[0.08] bg-[#0a101f] transition-transform duration-300 lg:static lg:z-auto lg:translate-x-0 ${
        props.open ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <div className="flex items-start gap-2 px-4 pb-3 pt-5">
        <div className="min-w-0">
          <button type="button" onClick={() => go({ kind: "home" })} className="text-left">
            <span className="block font-mono text-[10.5px] uppercase tracking-[0.24em] text-[#22d3ee]">
              Interactive course
            </span>
            <span className="mt-1 block text-[19px] font-extrabold leading-tight">
              Introduction to{" "}
              <span className="bg-gradient-to-r from-[#22d3ee] via-[#a78bfa] to-[#fb7185] bg-clip-text text-transparent">AI</span>
            </span>
          </button>
          <p className="mt-1 text-[12px] leading-snug text-[var(--dim)]">How models actually run — 29 playable lessons.</p>
        </div>
        <button type="button" aria-label="Close course menu" onClick={props.onClose} className="ml-auto rounded-lg bg-white/10 px-2.5 py-1.5 lg:hidden">
          ✕
        </button>
      </div>

      <div className="space-y-1 px-3 pb-2">
        {navItem("home", "🗺️  Course map")}
        {navItem("lifecycle", "🔄  One prompt's journey")}
        {navItem("glossary", "🔍  Glossary")}
        {navItem("quiz", "🏆  Quiz /20")}
        <button
          type="button"
          onClick={props.onSearch}
          className="w-full rounded-lg px-3 py-2 text-left text-[13.5px] font-semibold text-[var(--dim)] hover:bg-white/[0.06] hover:text-white"
        >
          ⌕  Search lessons <span className="float-right font-mono text-[11px]">⌃K</span>
        </button>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-4" aria-label="Modules">
        {[1, 2, 3, 4, 5].map((level) => {
          const meta = LEVELS[level]!;
          const topics = TOPICS.filter((t) => t.level === level);
          const done = topics.filter((t) => props.learned.has(t.id)).length;
          const isOpen = !!expanded[level];
          return (
            <section key={level} className="mt-3">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setExpanded((e) => ({ ...e, [level]: !e[level] }))}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-white/[0.05]"
              >
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: meta.color }} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-extrabold" style={{ color: meta.color }}>
                    {meta.name}
                  </span>
                  <span className="block text-[11px] leading-snug text-[var(--dim)]">{meta.sub}</span>
                </span>
                <span className="shrink-0 font-mono text-[11px] text-[var(--dim)]">
                  {done}/{topics.length}
                </span>
                <span className={`shrink-0 text-[11px] text-[var(--dim)] transition-transform ${isOpen ? "rotate-90" : ""}`} aria-hidden="true">
                  ▸
                </span>
              </button>
              <div className="mx-2 mt-1 h-1 overflow-hidden rounded-full bg-white/[0.07]">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(done / topics.length) * 100}%`, background: meta.color }} />
              </div>
              {isOpen && (
                <ol className="mt-1.5 space-y-0.5">
                  {topics.map((t) => {
                    const isActive = t.id === activeId;
                    const isDone = props.learned.has(t.id);
                    return (
                      <li key={t.id}>
                        <button
                          type="button"
                          aria-current={isActive ? "page" : undefined}
                          onClick={() => props.onOpenTopic(t.id)}
                          className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                            isActive ? "bg-white/[0.11]" : "hover:bg-white/[0.05]"
                          }`}
                          style={isActive ? { boxShadow: `inset 3px 0 0 ${meta.color}` } : undefined}
                        >
                          <span
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold"
                            style={
                              isDone
                                ? { background: meta.color, color: "#060a14" }
                                : { background: "rgba(148,167,196,0.16)", color: "var(--dim)" }
                            }
                            aria-hidden="true"
                          >
                            {isDone ? "✓" : t.level === 5 ? "★" : t.num}
                          </span>
                          <span className={`min-w-0 flex-1 truncate text-[13.5px] ${isActive ? "font-bold text-white" : "font-medium"}`}>
                            {t.title}
                          </span>
                          <span className="shrink-0 font-mono text-[10.5px] text-[var(--dim)]">{t.mins}m</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          );
        })}
      </nav>

      {/* progress pinned to the bottom of the course rail */}
      <div className="border-t border-white/[0.08] px-4 py-3.5">
        <div className="flex items-baseline justify-between font-mono text-[11.5px] text-[var(--dim)]">
          <span>COURSE PROGRESS</span>
          <span className="text-white">
            {props.learned.size}/29 · {Math.round((props.learned.size / TOPICS.length) * 100)}%
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.08]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#22d3ee] via-[#a78bfa] to-[#fb7185] transition-all duration-500"
            style={{ width: `${(props.learned.size / TOPICS.length) * 100}%` }}
          />
        </div>
        <p className="mt-2 font-mono text-[11px] text-[var(--dim)]">
          {props.coreLearned}/20 core terms · progress saved in this browser
        </p>
      </div>
    </aside>
  );
}

/* ---------------- search palette (Ctrl+K) ---------------- */

function SearchPalette(props: { learned: Set<string>; onClose: () => void; onOpen: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => inputRef.current?.focus(), []);

  const q = query.trim().toLowerCase();
  const hits = TOPICS.filter(
    (t) => !q || t.title.toLowerCase().includes(q) || t.tagline.toLowerCase().includes(q),
  ).slice(0, 9);
  const terms = q
    ? GLOSSARY_EXTRA.filter((g) => g.term.toLowerCase().includes(q) || g.def.toLowerCase().includes(q)).slice(0, 3)
    : [];

  useEffect(() => setCursor(0), [query]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") props.onClose();
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor((c) => Math.min(hits.length - 1, c + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => Math.max(0, c - 1));
    } else if (e.key === "Enter" && hits[cursor]) {
      props.onOpen(hits[cursor].id);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/70 px-4 pt-[10vh]" role="dialog" aria-modal="true" aria-label="Search lessons">
      <button type="button" aria-label="Close search" className="absolute inset-0 cursor-default" onClick={props.onClose} />
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-white/[0.14] bg-[#0d1526] shadow-2xl">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKey}
          placeholder="Search 29 lessons — try “cache”, “latency”, “MoE”…"
          aria-label="Search lessons"
          className="w-full border-b border-white/[0.09] bg-transparent px-5 py-4 text-[16px] outline-none placeholder:text-[var(--dim)]"
        />
        <div className="max-h-[50vh] overflow-y-auto p-2">
          {hits.length === 0 && <p className="px-3 py-4 text-[14px] text-[var(--dim)]">No lessons match “{query}”.</p>}
          {hits.map((t, i) => (
            <button
              key={t.id}
              type="button"
              onMouseEnter={() => setCursor(i)}
              onClick={() => props.onOpen(t.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ${i === cursor ? "bg-white/[0.1]" : ""}`}
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold text-[#060a14]"
                style={{ background: levelColor(t) }}
              >
                {props.learned.has(t.id) ? "✓" : t.level === 5 ? "★" : t.num}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-bold">{t.title}</span>
                <span className="block truncate text-[12.5px] text-[var(--dim)]">{t.tagline}</span>
              </span>
              <span className="ml-auto shrink-0 font-mono text-[11px] text-[var(--dim)]">{LEVELS[t.level]?.name.split("·")[0]}</span>
            </button>
          ))}
          {terms.map((g) => (
            <div key={g.term} className="rounded-xl px-3 py-2.5">
              <span className="text-[14px] font-bold text-[#22d3ee]">{g.term}</span>
              <span className="block text-[12.5px] leading-snug text-[var(--dim)]">{g.def}</span>
            </div>
          ))}
        </div>
        <div className="border-t border-white/[0.08] px-4 py-2 font-mono text-[11px] text-[var(--dim)]">
          ↑↓ navigate · ↵ open · esc close
        </div>
      </div>
    </div>
  );
}

/* ---------------- lesson player: stage + narrative rail ---------------- */

function LessonPlayer(props: {
  topic: Topic;
  step: number;
  learned: boolean;
  onStep: (s: number) => void;
  onOpen: (id: string, step?: number) => void;
  onSetLearned: (id: string, v: boolean) => void;
  paletteOpen: boolean;
}) {
  const t = props.topic;
  const color = levelColor(t);
  const step = Math.max(0, Math.min(RECAP_STEP, props.step));
  const idx = TOPICS.findIndex((x) => x.id === t.id);
  const prevTopic = idx > 0 ? TOPICS[idx - 1] : undefined;
  const nextTopic = idx < TOPICS.length - 1 ? TOPICS[idx + 1] : undefined;
  const [playing, setPlaying] = useState(false);
  const [visualActive, setVisualActive] = useState(false);

  // Completion on arrival at the recap — walking the lesson to its end counts.
  const { onSetLearned } = props;
  useEffect(() => {
    if (step === RECAP_STEP) onSetLearned(t.id, true);
  }, [step, t.id, onSetLearned]);

  const next = useCallback(() => {
    if (step < RECAP_STEP) props.onStep(step + 1);
    else if (nextTopic) props.onOpen(nextTopic.id, 0);
  }, [step, nextTopic, props]);
  const back = useCallback(() => {
    if (step > 0) props.onStep(step - 1);
    else if (prevTopic) props.onOpen(prevTopic.id, RECAP_STEP);
  }, [step, prevTopic, props]);

  // Autoplay: advance a step every few seconds, stop at the recap.
  useEffect(() => {
    if (!playing) return;
    if (step >= RECAP_STEP) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => props.onStep(step + 1), 6500);
    return () => clearTimeout(timer);
  }, [playing, step, props]);

  // Arrow-key playback (not while typing or searching)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (props.paletteOpen || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setPlaying(false);
        next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setPlaying(false);
        back();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, back, props.paletteOpen]);

  const markAndAdvance = () => {
    props.onSetLearned(t.id, true);
    if (nextTopic) props.onOpen(nextTopic.id, 0);
    else props.onStep(RECAP_STEP);
  };

  return (
    <article className="flex w-full flex-col px-3 pb-24 pt-4 sm:px-5 lg:min-h-full lg:px-7 lg:pb-6 lg:pt-6 2xl:px-10">
      {/* lesson header */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full px-3 py-1 font-mono text-[11.5px] font-bold text-[#060a14]" style={{ background: color }}>
          {LEVELS[t.level]?.name}
        </span>
        <span className="font-mono text-[12px] text-[var(--dim)]">
          {t.level === 5 ? `Bonus ${t.num} of 9` : `Term ${t.num} of 20`} · ~{t.mins} min · step {step + 1} of {STEPS.length}
        </span>
        {props.learned && (
          <span className="font-mono text-[12px] font-bold" style={{ color }}>
            ✓ learned
          </span>
        )}
        <span className="ml-auto hidden font-mono text-[11px] text-[var(--dim)] md:block">← → arrow keys step through</span>
      </div>
      <h1 className="mt-2.5 text-[28px] font-extrabold leading-[1.08] sm:text-[34px] xl:text-[40px] 2xl:text-[46px]">{t.title}</h1>
      <p className="mt-1.5 text-[15.5px] text-[var(--dim)] sm:text-[17px] 2xl:text-[20px]">{t.tagline}</p>

      {/* numbered step timeline */}
      <ol className="mt-5 flex items-stretch gap-1.5 2xl:gap-2.5" aria-label="Lesson steps">
        {STEPS.map((s, i) => {
          const state = i === step ? "active" : i < step ? "done" : "todo";
          return (
            <li key={s.key} className="min-w-0 flex-1">
              <button
                type="button"
                aria-current={i === step ? "step" : undefined}
                aria-label={`Step ${i + 1}: ${s.label}`}
                onClick={() => {
                  setPlaying(false);
                  props.onStep(i);
                }}
                className="group h-full w-full rounded-xl border px-1.5 py-2 text-center transition-all sm:px-2 2xl:py-3.5"
                style={{
                  borderColor: state === "active" ? color : "rgba(148,167,196,0.16)",
                  background: state === "active" ? `${color}22` : state === "done" ? "rgba(52,211,153,0.1)" : "rgba(255,255,255,0.02)",
                }}
              >
                <span
                  className="mx-auto flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11.5px] font-extrabold 2xl:h-8 2xl:w-8 2xl:text-[13px]"
                  style={
                    state === "active"
                      ? { background: color, color: "#060a14" }
                      : state === "done"
                        ? { background: "#34d399", color: "#060a14" }
                        : { background: "rgba(148,167,196,0.18)", color: "var(--dim)" }
                  }
                >
                  {state === "done" ? "✓" : i + 1}
                </span>
                <span
                  className={`mt-1 hidden truncate text-[11px] font-semibold sm:block 2xl:text-[13px] ${
                    state === "active" ? "text-white" : "text-[var(--dim)]"
                  }`}
                >
                  {s.label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* stage + narrative rail */}
      <div className="mt-4 grid items-stretch gap-4 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] 2xl:gap-6">
        {/* ---- the stage: one persistent animated scene per lesson ---- */}
        <section
          aria-label={`Interactive scene: ${t.title}`}
          onMouseEnter={() => setVisualActive(true)}
          onMouseLeave={() => setVisualActive(false)}
          onFocus={() => setVisualActive(true)}
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setVisualActive(false); }}
          onPointerDown={() => setVisualActive(true)}
          className="stage-panel relative order-2 flex min-h-0 flex-col overflow-hidden rounded-3xl border p-4 sm:p-5 2xl:p-6"
          style={{ borderColor: `${color}3d` }}
        >
          <div className="stage-flow" aria-hidden="true" style={{ ["--stage-color" as string]: color }} />
          <div className="relative flex min-h-0 flex-1 flex-col">
            <div className="flex flex-wrap items-center gap-1.5">
              <HudChip color={color}>{t.level === 5 ? `BONUS ${t.num}` : `TERM ${t.num}/20`}</HudChip>
              <HudChip>STEP {step + 1}/{STEPS.length} · {STEPS[step]!.label.toUpperCase()}</HudChip>
              <HudChip>~{t.mins} MIN</HudChip>
              {props.learned && <HudChip color="#34d399">✓ LEARNED</HudChip>}
              <span className="ml-auto flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--dim)]">
                <span className="live-dot" style={{ background: color }} aria-hidden="true" />
                {visualActive ? "interactive — you're using it" : step === 2 ? "interactive — hover or tap to use" : "supporting simulator"}
              </span>
            </div>

            {/* Diagram is a component (never called as a function — hooks).
                Keyed by lesson only, so its state survives step changes. */}
            <div
              className={`step-scene mt-3 flex flex-1 flex-col justify-center rounded-2xl border bg-[#0a1120]/85 p-4 transition-all duration-500 sm:p-5 ${
                step === 2 ? "stage-focus" : ""
              }`}
              style={{
                borderColor: step === 2 ? `${color}88` : "rgba(148,167,196,0.14)",
                ["--stage-color" as string]: color,
                filter: visualActive ? "none" : "saturate(0.45) brightness(0.82)",
                opacity: visualActive ? 1 : 0.88,
                boxShadow: visualActive ? `0 0 0 1px ${color}66, 0 0 44px -8px ${color}` : "none",
              }}
            >
              <div className="stage-zoom"><Diagram key={t.id} id={t.id} color={color} /></div>
            </div>

            <p className="mt-2.5 flex items-center gap-2 font-mono text-[12px] text-[var(--dim)]" aria-live="polite">
              <span style={{ color }} aria-hidden="true">▸</span>
              {STEPS[step]!.hint}
              {step === 2 && <span className="font-bold" style={{ color }}>— the controls above are live</span>}
            </p>
          </div>
        </section>

        {/* ---- narrative rail: one idea per step ---- */}
        <section aria-label="Lesson narrative" className="order-1 flex min-w-0 flex-col rounded-3xl border border-white/[0.12] bg-white/[0.04] p-5 sm:p-6 2xl:p-8">
          <div key={step} className="step-enter">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em]" style={{ color }}>
              Step {step + 1} · {STEPS[step]!.label}
            </p>
            <StepBody
              topic={t}
              step={step}
              color={color}
              learned={props.learned}
              onOpen={props.onOpen}
              onUnmark={() => props.onSetLearned(t.id, false)}
            />
          </div>

          {/* playback controls */}
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/[0.08] pt-4 [margin-top:auto]">
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                back();
              }}
              disabled={step === 0 && !prevTopic}
              className="rounded-full bg-white/10 px-4 py-2.5 text-[14px] font-semibold disabled:opacity-35"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-pressed={playing}
              aria-label={playing ? "Pause autoplay" : "Autoplay steps"}
              className="rounded-full bg-white/10 px-4 py-2.5 text-[14px] font-semibold"
            >
              {playing ? "⏸ Pause" : "▶ Autoplay"}
            </button>
            {step < RECAP_STEP ? (
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  next();
                }}
                className="ml-auto rounded-full px-6 py-2.5 text-[15px] font-extrabold text-[#060a14] transition-transform active:scale-[0.98]"
                style={{ background: color }}
              >
                Next: {STEPS[step + 1]!.label} →
              </button>
            ) : nextTopic ? (
              <button
                type="button"
                onClick={markAndAdvance}
                className="ml-auto rounded-full px-6 py-2.5 text-[15px] font-extrabold text-[#060a14] transition-transform active:scale-[0.98]"
                style={{ background: levelColor(nextTopic) }}
              >
                ✓ Learned — next: {nextTopic.title} →
              </button>
            ) : (
              <button
                type="button"
                onClick={() => go({ kind: "quiz" })}
                className="ml-auto rounded-full bg-gradient-to-r from-[#fbbf24] to-[#fb7185] px-6 py-2.5 text-[15px] font-extrabold text-[#060a14]"
              >
                🏆 Finish with the quiz →
              </button>
            )}
          </div>

          {/* mark-as-learned shortcut, available from any step */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px] font-semibold">
            {step < RECAP_STEP ? (
              <button
                type="button"
                onClick={markAndAdvance}
                className="text-[var(--dim)] underline decoration-dotted underline-offset-4 hover:text-white"
              >
                Mark as learned ✓{nextTopic ? ` and jump to ${nextTopic.title}` : ""}
              </button>
            ) : (
              <span />
            )}
            <nav aria-label="Previous and next lesson" className="flex items-center gap-4">
              {prevTopic && (
                <button type="button" onClick={() => props.onOpen(prevTopic.id, 0)} className="text-left text-[var(--dim)] hover:text-white">
                  ← {prevTopic.title}
                </button>
              )}
              {nextTopic && (
                <button type="button" onClick={() => props.onOpen(nextTopic.id, 0)} className="text-right" style={{ color: levelColor(nextTopic) }}>
                  {nextTopic.title} →
                </button>
              )}
            </nav>
          </div>
        </section>
      </div>

      {/* ---- full-width draw.io-style flowing concept diagram ---- */}
      {FLOW_DIAGRAMS[t.id] && (
        <div className="mt-4 2xl:mt-5">
          <FlowCanvas key={`flow-${t.id}`} diagram={FLOW_DIAGRAMS[t.id]!} color={color} />
        </div>
      )}

      {/* sticky playback bar on small screens — no scrolling past the stage to step */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.1] bg-[#070b16f5] px-3 py-2.5 backdrop-blur xl:hidden">
        <div className="flex w-full items-center gap-2">
          <button
            type="button"
            onClick={() => { setPlaying(false); back(); }}
            disabled={step === 0 && !prevTopic}
            className="rounded-full bg-white/10 px-4 py-2.5 text-[14px] font-semibold disabled:opacity-35"
          >
            ← Back
          </button>
          <span className="min-w-0 flex-1 truncate text-center font-mono text-[11.5px] text-[var(--dim)]">
            {step + 1}/{STEPS.length} · {STEPS[step]!.label}
          </span>
          {step < RECAP_STEP ? (
            <button
              type="button"
              onClick={() => { setPlaying(false); next(); }}
              className="rounded-full px-5 py-2.5 text-[14.5px] font-extrabold text-[#060a14]"
              style={{ background: color }}
            >
              Next →
            </button>
          ) : nextTopic ? (
            <button
              type="button"
              onClick={markAndAdvance}
              className="rounded-full px-5 py-2.5 text-[14.5px] font-extrabold text-[#060a14]"
              style={{ background: levelColor(nextTopic) }}
            >
              ✓ {nextTopic.title} →
            </button>
          ) : (
            <button
              type="button"
              onClick={() => go({ kind: "quiz" })}
              className="rounded-full bg-gradient-to-r from-[#fbbf24] to-[#fb7185] px-5 py-2.5 text-[14.5px] font-extrabold text-[#060a14]"
            >
              🏆 Quiz →
            </button>
          )}
        </div>
        <div className="pb-safe" />
      </div>
      <div className="h-16 xl:hidden" aria-hidden="true" />
    </article>
  );
}

function HudChip(props: { children: React.ReactNode; color?: string }) {
  return (
    <span
      className="rounded-md border px-2 py-1 font-mono text-[10.5px] font-bold tracking-[0.08em]"
      style={{
        color: props.color ?? "var(--dim)",
        borderColor: props.color ? `${props.color}55` : "rgba(148,167,196,0.22)",
        background: props.color ? `${props.color}14` : "rgba(148,167,196,0.07)",
      }}
    >
      {props.children}
    </span>
  );
}

function Insight(props: { color: string; title: string; children: React.ReactNode }) {
  return (
    <aside
      className="mt-5 rounded-2xl border-l-4 p-4"
      style={{ borderColor: props.color, background: `${props.color}0f` }}
    >
      <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: props.color }}>
        {props.title}
      </div>
      <p className="mt-1.5 text-[15px] leading-relaxed 2xl:text-[17.5px]">{props.children}</p>
    </aside>
  );
}

/* One idea per step, short paragraphs, insight callout.
   All prose comes straight from the lesson data — accuracy preserved. */
function StepBody(props: {
  topic: Topic;
  step: number;
  color: string;
  learned: boolean;
  onOpen: (id: string, step?: number) => void;
  onUnmark: () => void;
}) {
  const t = props.topic;
  const color = props.color;
  const para = "max-w-[66ch] text-[17px] leading-[1.82] text-[#e2ecfa] 2xl:text-[19px]";

  switch (props.step) {
    case 0:
      return (
        <div className="mt-3">
          <h2 className="text-[25px] font-extrabold leading-snug 2xl:text-[30px]">{t.tagline}</h2>
          <p className={`${para} mt-3`}>{t.explain[0]}</p>
          <Insight color={color} title="💡 Think of it like…">
            {t.analogy}
          </Insight>
        </div>
      );
    case 1:
      return (
        <div className="mt-3 space-y-4">
          <h2 className="text-[25px] font-extrabold leading-snug 2xl:text-[30px]">The mechanism</h2>
          {(t.explain.length > 1 ? t.explain.slice(1) : t.explain).map((p, i) => (
            <p key={i} className={para}>
              {p}
            </p>
          ))}
        </div>
      );
    case 2:
      return (
        <div className="mt-3">
          <h2 className="text-[25px] font-extrabold leading-snug 2xl:text-[30px]">Now touch it</h2>
          <p className={`${para} mt-3`}>
            The visual is not a picture — it's a working model of {t.title.toLowerCase()}. Move every
            control and watch what changes, then push it to an extreme: smallest, largest, fastest. The edge cases
            are where the concept clicks.
          </p>
          <Insight color={color} title="🎛️ While you play, ask">
            What breaks first when I push this too far — speed, memory, or quality? That answer is the trade-off
            step, two clicks away.
          </Insight>
        </div>
      );
    case 3:
      return (
        <div className="mt-3">
          <h2 className="text-[25px] font-extrabold leading-snug 2xl:text-[30px]">🔢 {t.exampleTitle}</h2>
          <p className={`${para} mt-3`}>{t.example}</p>
          <Insight color={color} title="📌 Anchor number">
            Keep this one calculation in your head and {t.title.toLowerCase()} stops being abstract — it's the
            same arithmetic production systems run on.
          </Insight>
        </div>
      );
    case 4:
      return (
        <div className="mt-3">
          <h2 className="text-[25px] font-extrabold leading-snug 2xl:text-[30px]">Why it matters · trade-offs</h2>
          <ul className="mt-4 space-y-3">
            {t.tradeoffs.map((x) => (
              <li key={x} className="flex gap-2.5 max-w-[66ch] text-[16.5px] leading-[1.75] text-[#e2ecfa]">
                <span className="mt-0.5 shrink-0 font-bold" style={{ color }} aria-hidden="true">
                  ▸
                </span>
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </div>
      );
    case 5:
      return (
        <div className="mt-3">
          <h2 className="text-[25px] font-extrabold leading-snug 2xl:text-[30px]">🧠 One question</h2>
          <CheckQuestion key={t.id} topic={t} color={color} />
        </div>
      );
    default:
      return (
        <div className="mt-3">
          <h2 className="text-[25px] font-extrabold leading-snug 2xl:text-[30px]">🎯 {t.title}, compressed</h2>
          <p className={`${para} mt-3`}>
            <strong className="text-white">{t.tagline}.</strong> {t.analogy}
          </p>
          <div className="mt-5">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--dim)]">
              🧩 Connects to
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {t.connects.map((id) => {
                const c = TOPIC_MAP.get(id);
                if (!c) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => props.onOpen(id, 0)}
                    className="rounded-full px-3.5 py-2 text-[13.5px] font-semibold"
                    style={{ background: `${levelColor(c)}1f`, color: levelColor(c), border: `1px solid ${levelColor(c)}55` }}
                  >
                    {c.title} →
                  </button>
                );
              })}
            </div>
          </div>
          {props.learned && (
            <p className="mt-5 text-[13.5px] text-[var(--dim)]">
              <span className="font-bold" style={{ color }}>
                ✓ Marked learned.
              </span>{" "}
              <button type="button" onClick={props.onUnmark} className="underline decoration-dotted underline-offset-4 hover:text-white">
                Unmark
              </button>
            </p>
          )}
        </div>
      );
  }
}

function CheckQuestion({ topic, color }: { topic: Topic; color: string }) {
  const [picked, setPicked] = useState<number | null>(null);
  const check = topic.check;
  const correct = picked === check.answer;
  return (
    <div>
      <p className="mt-3 text-[16px] font-medium leading-relaxed">{check.q}</p>
      <div className="mt-4 grid grid-cols-1 gap-2">
        {check.options.map((opt, i) => {
          const isPicked = picked === i;
          const isAnswer = i === check.answer;
          const revealed = picked !== null;
          return (
            <button
              key={opt}
              type="button"
              aria-pressed={isPicked}
              onClick={() => setPicked(i)}
              className="rounded-xl border px-4 py-3 text-left text-[15px] font-medium transition-colors"
              style={{
                borderColor: revealed && isAnswer ? "#34d399" : isPicked ? "#fb7185" : "rgba(148,167,196,0.25)",
                background:
                  revealed && isAnswer
                    ? "rgba(52,211,153,0.14)"
                    : isPicked
                      ? "rgba(251,113,133,0.14)"
                      : "rgba(255,255,255,0.03)",
              }}
            >
              <span className="mr-2 font-mono text-[13px] text-[var(--dim)]">{"ABCD"[i]}</span>
              {opt}
              {revealed && isAnswer ? " ✓" : isPicked && revealed ? " ✗" : ""}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <p role="status" className="mt-4 text-[15px] leading-relaxed" style={{ color: correct ? "#34d399" : "#fbbf24" }}>
          {correct ? "🎉 Correct! " : "Not quite — "}
          <span className="text-[#d7e4f7]">{check.why}</span>
        </p>
      )}
    </div>
  );
}

/* ---------------- course map (home) ---------------- */

function Home(props: {
  learned: Set<string>;
  quizBest: number;
  quizAttempts: number;
  onOpen: (id: string, step?: number) => void;
  onReset: () => void;
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  const coreDone = CORE.filter((t) => props.learned.has(t.id)).length;
  const next = TOPICS.find((t) => !props.learned.has(t.id));
  return (
    <div className="w-full px-4 pb-16 sm:px-6 2xl:px-10">
      <section className="grid gap-8 pb-2 pt-8 sm:pt-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)] lg:items-center lg:gap-12">
        <div className="min-w-0">
          <p className="font-mono text-[12px] uppercase tracking-[0.22em] text-[#22d3ee]">
            20 terms · 4 levels · 9 bonus lessons · step-by-step playback
          </p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-[1.08] sm:text-5xl xl:text-6xl">
            AI Inference{" "}
            <span className="bg-gradient-to-r from-[#22d3ee] via-[#a78bfa] to-[#fb7185] bg-clip-text text-transparent">Engineering</span>
          </h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-[var(--dim)] lg:text-[18px]">
            How LLMs and AI models actually run in production — Tokens to Goodput, plus nine bonus lessons. Every
            lesson plays step by step over a live diagram you can touch: one idea at a time, a numeric example, a
            check question, and a recap. Then score yourself out of 20.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            {next && (
              <button
                type="button"
                onClick={() => props.onOpen(next.id, 0)}
                className="rounded-full bg-gradient-to-r from-[#22d3ee] to-[#a78bfa] px-5 py-2.5 text-[15px] font-bold text-[#060a14]"
              >
                {props.learned.size === 0 ? "▶ Start with Tokens" : `▶ Continue: ${next.title}`}
              </button>
            )}
            <button type="button" onClick={() => go({ kind: "lifecycle" })} className="rounded-full bg-white/10 px-5 py-2.5 text-[15px] font-semibold">
              🔄 One prompt's journey
            </button>
            <button type="button" onClick={() => go({ kind: "quiz" })} className="rounded-full bg-white/10 px-5 py-2.5 text-[15px] font-semibold">
              🏆 Self-score quiz{props.quizAttempts > 0 ? ` · best ${props.quizBest}/20` : ""}
            </button>
          </div>
          <p className="mt-4 font-mono text-[12px] text-[var(--dim)]">
            ⌃K search · ← → step through lessons · progress saved in this browser, no login
          </p>
        </div>
        <aside aria-label="Your progress" className="rounded-3xl border border-white/[0.09] bg-white/[0.03] p-5 lg:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[15px] font-bold">Your progress</h2>
            <span className="font-mono text-[12px] text-[var(--dim)]">{props.learned.size}/29 lessons learned</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <HeroStat value={`${coreDone}/20`} label="core terms learned" color="#22d3ee" />
            <HeroStat value={`${props.learned.size}/29`} label="all lessons" color="#a78bfa" />
            <HeroStat value={props.quizAttempts > 0 ? `${props.quizBest}/20` : "—"} label="best quiz score" color="#fb7185" />
          </div>
          <div className="mt-5 space-y-3.5">
            {[1, 2, 3, 4, 5].map((level) => {
              const meta = LEVELS[level]!;
              const topics = TOPICS.filter((t) => t.level === level);
              const done = topics.filter((t) => props.learned.has(t.id)).length;
              return (
                <div key={level}>
                  <div className="mb-1 flex items-baseline justify-between gap-3 text-[12.5px]">
                    <span className="truncate font-semibold" style={{ color: meta.color }}>{meta.name}</span>
                    <span className="shrink-0 font-mono text-[var(--dim)]">{done}/{topics.length}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(done / topics.length) * 100}%`, background: meta.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </section>

      {[1, 2, 3, 4, 5].map((level) => {
        const meta = LEVELS[level]!;
        const topics = TOPICS.filter((t) => t.level === level);
        const done = topics.filter((t) => props.learned.has(t.id)).length;
        return (
          <section key={level} className="mt-10 lg:mt-14" aria-label={meta.name}>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-[22px] font-extrabold lg:text-[26px]" style={{ color: meta.color }}>
                {meta.name}
              </h2>
              <span className="text-[13px] text-[var(--dim)] lg:text-[14px]">{meta.sub}</span>
              <span className="ml-auto font-mono text-[12px] text-[var(--dim)]">{done}/{topics.length} learned</span>
            </div>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.07]">
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(done / topics.length) * 100}%`, background: meta.color }} />
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {topics.map((t) => (
                <TopicCard key={t.id} topic={t} learned={props.learned.has(t.id)} onOpen={props.onOpen} />
              ))}
            </div>
          </section>
        );
      })}

      <section className="mt-14 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 lg:p-8">
        <h2 className="text-lg font-bold">Put it all together</h2>
        <p className="mt-1.5 max-w-3xl text-[15px] leading-relaxed text-[var(--dim)]">
          Follow one prompt from send-button to streamed answer and see where all 20 terms fire, then score
          yourself out of 20.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button type="button" onClick={() => go({ kind: "lifecycle" })} className="rounded-full bg-white/10 px-5 py-2.5 text-[15px] font-semibold">
            🔄 End-to-end lifecycle
          </button>
          <button type="button" onClick={() => go({ kind: "quiz" })} className="rounded-full bg-gradient-to-r from-[#fbbf24] to-[#fb7185] px-5 py-2.5 text-[15px] font-bold text-[#060a14]">
            🏆 Take the /20 quiz
          </button>
        </div>
        <div className="mt-6 border-t border-white/[0.07] pt-4">
          {confirmReset ? (
            <div className="flex flex-wrap items-center gap-2.5 text-[14px]">
              <span>Reset all learned marks and quiz scores?</span>
              <button
                type="button"
                onClick={() => {
                  props.onReset();
                  setConfirmReset(false);
                }}
                className="rounded-full bg-[#fb7185] px-4 py-1.5 font-bold text-[#060a14]"
              >
                Yes, reset
              </button>
              <button type="button" onClick={() => setConfirmReset(false)} className="rounded-full bg-white/10 px-4 py-1.5 font-semibold">
                Keep my progress
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => setConfirmReset(true)} className="text-[13px] font-medium text-[var(--dim)] underline underline-offset-4">
                Reset progress
              </button>
              <div className="flex items-center gap-4 text-[13px] text-[var(--dim)]">
                <a
                  href="https://veltous.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Veltous LLC ↗
                </a>
                <a
                  href="https://chitty.veltous.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Chitty Manager ↗
                </a>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function HeroStat(props: { value: string; label: string; color: string }) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3 py-3 text-center lg:py-4">
      <div className="font-mono text-[22px] font-extrabold leading-none lg:text-[26px]" style={{ color: props.color }}>
        {props.value}
      </div>
      <div className="mt-1.5 text-[11px] leading-tight text-[var(--dim)]">{props.label}</div>
    </div>
  );
}

function TopicCard(props: { topic: Topic; learned: boolean; onOpen: (id: string, step?: number) => void }) {
  const t = props.topic;
  const color = levelColor(t);
  return (
    <button
      type="button"
      onClick={() => props.onOpen(t.id, 0)}
      aria-label={`Open lesson: ${t.title}${props.learned ? " (learned)" : ""}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border p-4 text-left transition-transform active:scale-[0.99] lg:p-5"
      style={{
        borderColor: props.learned ? `${color}88` : "rgba(148,167,196,0.16)",
        background: `linear-gradient(150deg, ${color}14, rgba(13,21,38,0.6) 55%)`,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[12px] font-bold" style={{ color }}>
          {t.level === 5 ? `BONUS ${t.num}` : `#${t.num} / 20`}
        </span>
        <span
          className="flex h-6 w-6 items-center justify-center rounded-full text-[13px] font-bold"
          style={props.learned ? { background: color, color: "#060a14" } : { background: "rgba(148,167,196,0.15)", color: "var(--dim)" }}
          aria-hidden="true"
        >
          {props.learned ? "✓" : "→"}
        </span>
      </div>
      <div className="mt-2 text-[18px] font-bold leading-snug">{t.title}</div>
      <p className="mt-1 text-[13px] leading-relaxed text-[var(--dim)]">{t.tagline}</p>
      <div className="mt-auto pt-3 font-mono text-[11px] text-[var(--dim)]">
        ~{t.mins} min · {STEPS.length} steps
      </div>
    </button>
  );
}

/* ---------------- lifecycle: one prompt's journey ---------------- */

function LifecyclePage(props: { learned: Set<string>; onOpen: (id: string, step?: number) => void }) {
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setStage((s) => (s + 1) % LIFECYCLE.length), 3000);
    return () => clearInterval(timer);
  }, [playing]);
  const current = LIFECYCLE[stage] ?? LIFECYCLE[0]!;
  return (
    <div className="pt-8 lg:pt-12">
      <p className="font-mono text-[12px] uppercase tracking-[0.22em] text-[#22d3ee]">End to end</p>
      <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl lg:text-5xl">🔄 One prompt's journey</h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-[var(--dim)]">
        Every concept in this guide fires somewhere between you hitting send and the final token streaming in.
        Step through it — or press play.
      </p>

      <ol className="mt-7 flex items-stretch gap-1.5" aria-label="Lifecycle stages">
        {LIFECYCLE.map((s, i) => (
          <li key={s.title} className="flex-1">
            <button
              type="button"
              aria-label={`Stage ${i + 1}: ${s.title}`}
              aria-current={i === stage ? "step" : undefined}
              onClick={() => {
                setStage(i);
                setPlaying(false);
              }}
              className="h-10 w-full rounded-lg font-mono text-[13px] font-bold transition-all lg:h-11"
              style={
                i === stage
                  ? { background: "linear-gradient(120deg,#22d3ee,#a78bfa)", color: "#060a14" }
                  : i < stage
                    ? { background: "rgba(52,211,153,0.25)", color: "#34d399" }
                    : { background: "rgba(148,167,196,0.13)", color: "var(--dim)" }
              }
            >
              {i < stage ? "✓" : i + 1}
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-5">
        <FlowCanvas diagram={LIFECYCLE_FLOW} color="#22d3ee" activeStage={stage} compact />
      </div>

      <div className="mt-5 grid items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_clamp(340px,26vw,540px)]">
        <div className="min-w-0">
          <section className="stage-panel relative overflow-hidden rounded-3xl border border-[#22d3ee3d] p-6 lg:p-8" aria-live="polite">
            <div className="stage-flow" aria-hidden="true" style={{ ["--stage-color" as string]: "#22d3ee" }} />
            <div className="relative">
              <div className="flex flex-wrap gap-1.5">
                <HudChip color="#22d3ee">STAGE {stage + 1}/{LIFECYCLE.length}</HudChip>
                <HudChip>{current.topics.length} CONCEPTS AT WORK</HudChip>
              </div>
              <div key={stage} className="step-enter">
                <h2 className="mt-4 text-2xl font-extrabold lg:text-3xl">{current.title.replace(/^\d+ · /, "")}</h2>
                <p className="mt-3 max-w-2xl text-[16px] leading-[1.75] text-[#d7e4f7]">{current.body}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {current.topics.map((id) => {
                    const c = TOPIC_MAP.get(id);
                    if (!c) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => props.onOpen(id, 0)}
                        className="rounded-full px-3.5 py-2 text-[14px] font-semibold"
                        style={{ background: `${levelColor(c)}1f`, color: levelColor(c), border: `1px solid ${levelColor(c)}55` }}
                      >
                        {props.learned.has(id) ? "✓ " : ""}
                        {c.title} →
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPlaying(!playing)}
              aria-pressed={playing}
              className="rounded-full bg-gradient-to-r from-[#22d3ee] to-[#a78bfa] px-5 py-2.5 text-[15px] font-bold text-[#060a14]"
            >
              {playing ? "⏸ Pause" : "▶ Play walkthrough"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStage(Math.max(0, stage - 1));
                setPlaying(false);
              }}
              disabled={stage === 0}
              className="rounded-full bg-white/10 px-5 py-2.5 text-[15px] font-semibold disabled:opacity-40"
            >
              ← Prev stage
            </button>
            <button
              type="button"
              onClick={() => {
                setStage(Math.min(LIFECYCLE.length - 1, stage + 1));
                setPlaying(false);
              }}
              disabled={stage === LIFECYCLE.length - 1}
              className="rounded-full bg-white/10 px-5 py-2.5 text-[15px] font-semibold disabled:opacity-40"
            >
              Next stage →
            </button>
          </div>
        </div>

        <section aria-label="All stages">
          <h2 className="text-xl font-extrabold">The full flow</h2>
          <ol className="mt-4 space-y-2.5">
            {LIFECYCLE.map((s, i) => (
              <li key={s.title}>
                <button
                  type="button"
                  onClick={() => {
                    setStage(i);
                    setPlaying(false);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors"
                  style={{
                    borderColor: i === stage ? "rgba(34,211,238,0.5)" : "rgba(148,167,196,0.14)",
                    background: i === stage ? "rgba(34,211,238,0.08)" : "rgba(255,255,255,0.02)",
                  }}
                >
                  <span className="font-mono text-[14px] font-bold text-[#22d3ee]">{i + 1}</span>
                  <span className="text-[15px] font-semibold">{s.title.replace(/^\d+ · /, "")}</span>
                  <span className="ml-auto shrink-0 font-mono text-[11.5px] text-[var(--dim)]">{s.topics.length} concepts</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

/* ---------------- glossary ---------------- */

function GlossaryPage(props: { learned: Set<string>; onOpen: (id: string, step?: number) => void }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const topicHits = TOPICS.filter(
    (t) =>
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.tagline.toLowerCase().includes(q) ||
      t.explain.join(" ").toLowerCase().includes(q),
  );
  const extraHits = GLOSSARY_EXTRA.filter(
    (g) => !q || g.term.toLowerCase().includes(q) || g.def.toLowerCase().includes(q),
  );
  return (
    <div className="pt-8 lg:pt-12">
      <p className="font-mono text-[12px] uppercase tracking-[0.22em] text-[#22d3ee]">Reference</p>
      <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl lg:text-5xl">🔍 Glossary & search</h1>
      <p className="mt-3 text-[16px] text-[var(--dim)]">
        Search all 29 lessons plus supporting terms. Tip: <span className="font-mono">⌃K</span> opens search from anywhere.
      </p>
      <label className="mt-6 block max-w-3xl">
        <span className="sr-only">Search glossary</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try “cache”, “latency”, “MoE”, “quantize”…"
          className="w-full rounded-2xl border border-white/[0.12] bg-[var(--surface)] px-5 py-3.5 text-[16px] outline-none placeholder:text-[var(--dim)] focus:border-[#22d3ee88]"
        />
      </label>

      <h2 className="mt-8 text-lg font-extrabold">
        Lessons {q && <span className="text-[var(--dim)]">· {topicHits.length} match{topicHits.length === 1 ? "" : "es"}</span>}
      </h2>
      {topicHits.length === 0 ? (
        <p className="mt-3 text-[15px] text-[var(--dim)]">No lessons match “{query}”. Try a shorter word.</p>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {topicHits.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => props.onOpen(t.id, 0)}
              className="flex h-full w-full items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-4 py-3.5 text-left"
              aria-label={`Open lesson: ${t.title}`}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-[12px] font-bold text-[#060a14]"
                style={{ background: levelColor(t) }}
              >
                {props.learned.has(t.id) ? "✓" : t.level === 5 ? "★" : t.num}
              </span>
              <span className="min-w-0">
                <span className="block text-[16px] font-bold">{t.title}</span>
                <span className="block truncate text-[13px] text-[var(--dim)]">{t.tagline}</span>
              </span>
              <span className="ml-auto shrink-0 text-[var(--dim)]">→</span>
            </button>
          ))}
        </div>
      )}

      <h2 className="mt-10 text-lg font-extrabold">Supporting terms</h2>
      {extraHits.length === 0 ? (
        <p className="mt-3 text-[15px] text-[var(--dim)]">No supporting terms match “{query}”.</p>
      ) : (
        <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6">
          {extraHits.map((g) => (
            <div key={g.term} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
              <dt className="font-mono text-[14px] font-bold text-[#22d3ee]">{g.term}</dt>
              <dd className="mt-1 text-[14px] leading-relaxed text-[var(--dim)]">{g.def}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

/* ---------------- quiz ---------------- */

function QuizPage(props: {
  best: number;
  attempts: number;
  onSave: (score: number) => void;
  onOpen: (id: string, step?: number) => void;
  learned: Set<string>;
}) {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(Array(CORE.length).fill(null));
  const [picked, setPicked] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  const topic = CORE[index] ?? CORE[0]!;
  const score = answers.reduce<number>((acc, a, i) => acc + (a === CORE[i]?.check.answer ? 1 : 0), 0);

  const start = () => {
    setStarted(true);
    setIndex(0);
    setAnswers(Array(CORE.length).fill(null));
    setPicked(null);
    setFinished(false);
  };
  const choose = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    const next = [...answers];
    next[index] = i;
    setAnswers(next);
  };
  const advance = () => {
    if (index + 1 >= CORE.length) {
      setFinished(true);
      props.onSave(score);
    } else {
      setIndex(index + 1);
      setPicked(null);
    }
  };

  if (!started) {
    return (
      <div className="mx-auto max-w-4xl pt-10 text-center lg:pt-16">
        <div className="text-6xl" aria-hidden="true">🏆</div>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl lg:text-5xl">The 20-point self-score</h1>
        <p className="mx-auto mt-3 max-w-xl text-[16px] leading-relaxed text-[var(--dim)]">
          One question per core term, in level order — Easy first, Most Difficult last. No timer. Your score is
          saved, so you can beat it as you learn.
        </p>
        {props.attempts > 0 && (
          <p className="mt-4 font-mono text-[14px] text-[var(--dim)]">
            Best so far: <span className="font-bold text-[#fbbf24]">{props.best}/20</span> · {props.attempts} attempt{props.attempts === 1 ? "" : "s"}
          </p>
        )}
        <div className="mx-auto mt-7 grid max-w-2xl grid-cols-4 gap-2 lg:gap-3">
          {[1, 2, 3, 4].map((l) => (
            <div key={l} className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-2 py-3">
              <div className="font-mono text-[16px] font-extrabold" style={{ color: LEVELS[l]?.color }}>
                Q{(l - 1) * 5 + 1}–{l * 5}
              </div>
              <div className="mt-1 text-[11px] leading-tight text-[var(--dim)]">{LEVELS[l]?.name.replace(/^Level \d · /, "")}</div>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={start}
          className="mt-8 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#fb7185] px-8 py-3.5 text-[16px] font-bold text-[#060a14]"
        >
          ▶ Start the quiz
        </button>
      </div>
    );
  }

  if (finished) {
    const verdict =
      score >= 18
        ? "Inference engineer energy. You could run the serving stack."
        : score >= 14
          ? "Strong — you read the docs and it shows."
          : score >= 10
            ? "Solid foundation. Levels 3–4 are where the points hide."
            : score >= 5
              ? "The easy level is yours. Climb one level and retake."
              : "Perfect starting point — Level 1 takes about 15 minutes.";
    const missed = CORE.filter((t, i) => answers[i] !== t.check.answer);
    return (
      <div className="pt-10 lg:pt-14">
        <div className="text-center">
          <div className="font-mono text-[13px] uppercase tracking-[0.22em] text-[var(--dim)]">Your score</div>
          <div className="mt-2 bg-gradient-to-r from-[#22d3ee] via-[#a78bfa] to-[#fb7185] bg-clip-text font-mono text-7xl font-extrabold text-transparent">
            {score}/20
          </div>
          <p className="mx-auto mt-3 max-w-md text-[16px] leading-relaxed text-[var(--dim)]">{verdict}</p>
          <button type="button" onClick={start} className="mt-6 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#fb7185] px-6 py-3 text-[15px] font-bold text-[#060a14]">
            ↻ Retake quiz
          </button>
        </div>

        <section className="mx-auto mt-10 max-w-3xl" aria-label="Score by level">
          <h2 className="text-lg font-extrabold">Score by level</h2>
          <div className="mt-3 space-y-3">
            {[1, 2, 3, 4].map((l) => {
              const qs = CORE.filter((t) => t.level === l);
              const got = qs.filter((t) => answers[CORE.indexOf(t)] === t.check.answer).length;
              return (
                <div key={l}>
                  <div className="mb-1 flex justify-between text-[14px]">
                    <span className="font-semibold" style={{ color: LEVELS[l]?.color }}>{LEVELS[l]?.name}</span>
                    <span className="font-mono">{got}/5</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full" style={{ width: `${(got / 5) * 100}%`, background: LEVELS[l]?.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {missed.length > 0 ? (
          <section className="mt-10" aria-label="Review missed topics">
            <h2 className="text-lg font-extrabold">Review these {missed.length} topic{missed.length === 1 ? "" : "s"}</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {missed.map((t) => (
                <TopicCard key={t.id} topic={t} learned={props.learned.has(t.id)} onOpen={props.onOpen} />
              ))}
            </div>
          </section>
        ) : (
          <p className="mt-10 text-center text-[16px] font-semibold text-[#34d399]">
            🎉 Perfect score — every level cleared. Now the 9 bonus lessons await.
          </p>
        )}
      </div>
    );
  }

  const color = levelColor(topic);
  const correct = picked !== null && picked === topic.check.answer;
  return (
    <div className="mx-auto max-w-4xl pt-8 lg:pt-12">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[13px] text-[var(--dim)]">Question {index + 1} / 20</span>
        <span className="rounded-full px-3 py-1 font-mono text-[12px] font-bold text-[#060a14]" style={{ background: color }}>
          {LEVELS[topic.level]?.name}
        </span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#22d3ee] via-[#a78bfa] to-[#fb7185] transition-all duration-300"
          style={{ width: `${((index + (picked !== null ? 1 : 0)) / 20) * 100}%` }}
        />
      </div>

      <section className="mt-6 rounded-3xl border border-white/[0.09] bg-[var(--surface)] p-6 lg:p-8">
        <div className="font-mono text-[12px] font-bold uppercase tracking-[0.16em]" style={{ color }}>
          {topic.title}
        </div>
        <h1 className="mt-2 text-[22px] font-bold leading-snug lg:text-[26px]">{topic.check.q}</h1>
        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {topic.check.options.map((opt, i) => {
            const isPicked = picked === i;
            const isAnswer = i === topic.check.answer;
            const revealed = picked !== null;
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={isPicked}
                onClick={() => choose(i)}
                className="rounded-xl border px-4 py-3.5 text-left text-[16px] font-medium transition-colors"
                style={{
                  borderColor: revealed && isAnswer ? "#34d399" : isPicked ? "#fb7185" : "rgba(148,167,196,0.25)",
                  background: revealed && isAnswer ? "rgba(52,211,153,0.14)" : isPicked ? "rgba(251,113,133,0.14)" : "rgba(255,255,255,0.03)",
                }}
              >
                <span className="mr-2.5 font-mono text-[13px] text-[var(--dim)]">{"ABCD"[i]}</span>
                {opt}
                {revealed && isAnswer ? " ✓" : isPicked && revealed ? " ✗" : ""}
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <div role="status" className="mt-5">
            <p className="text-[15px] leading-relaxed" style={{ color: correct ? "#34d399" : "#fbbf24" }}>
              {correct ? "🎉 Correct! " : "Not quite. "}
              <span className="text-[#d7e4f7]">{topic.check.why}</span>
            </p>
            <button
              type="button"
              onClick={advance}
              className="mt-4 rounded-full px-6 py-3 text-[15px] font-bold text-[#060a14]"
              style={{ background: color }}
            >
              {index + 1 >= CORE.length ? "See my score 🏆" : "Next question →"}
            </button>
          </div>
        )}
      </section>
      <p className="mt-4 text-center font-mono text-[13px] text-[var(--dim)]">
        Score so far: {score} / {index + (picked !== null ? 1 : 0)}
      </p>
    </div>
  );
}
