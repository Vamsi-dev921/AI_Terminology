import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { TOPICS, LEVELS, LIFECYCLE, GLOSSARY_EXTRA, type Topic } from "./data";
import { Diagram } from "./diagrams";

type View =
  | { kind: "home" }
  | { kind: "topic"; id: string }
  | { kind: "lifecycle" }
  | { kind: "glossary" }
  | { kind: "quiz" };

const TOPIC_MAP = new Map(TOPICS.map((t) => [t.id, t]));
const CORE = TOPICS.filter((t) => t.level <= 4);
const levelColor = (t: Topic) => LEVELS[t.level]?.color ?? "#22d3ee";

// Progress lives in the browser: learned lessons + quiz record survive reloads
// on this device, no account or server needed.
const STORAGE_KEY = "introduction-to-ai:progress:v1";

interface Progress {
  learned: string[];
  quiz: { bestScore: number; lastScore: number; attempts: number };
}

const EMPTY_PROGRESS: Progress = {
  learned: [],
  quiz: { bestScore: 0, lastScore: 0, attempts: 0 },
};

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

export function App() {
  const [view, setView] = useState<View>({ kind: "home" });
  const [notice, setNotice] = useState("");
  const [progress, setProgress] = useState<Progress>(loadProgress);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      setNotice("Couldn't save your progress in this browser.");
    }
  }, [progress]);

  const learned = useMemo(() => new Set(progress.learned), [progress.learned]);
  const quiz = progress.quiz;

  const setLearned = (topicId: string, value: boolean) =>
    setProgress((prev) => ({
      ...prev,
      learned: value
        ? [...new Set([...prev.learned, topicId])]
        : prev.learned.filter((id) => id !== topicId),
    }));
  const saveQuiz = (score: number) =>
    setProgress((prev) => ({
      ...prev,
      quiz: {
        bestScore: Math.max(prev.quiz.bestScore, score),
        lastScore: score,
        attempts: prev.quiz.attempts + 1,
      },
    }));
  const resetProgress = () => {
    setProgress(EMPTY_PROGRESS);
    setNotice("Progress reset. Fresh start!");
  };

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  const openTopic = (id: string) => setView({ kind: "topic", id });
  const coreLearned = CORE.filter((t) => learned.has(t.id)).length;

  return (
    <div className="min-h-screen text-[var(--text)]">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#070b16f2] pt-safe">
        <nav aria-label="Guide sections" className="mx-auto grid w-full max-w-[1760px] grid-cols-4 items-center gap-1.5 px-3 py-2.5 sm:flex sm:px-6 lg:px-10 lg:py-3.5 2xl:px-16">
          <NavButton active={view.kind === "home" || view.kind === "topic"} onClick={() => setView({ kind: "home" })} label="🗺️ Map" />
          <NavButton active={view.kind === "lifecycle"} onClick={() => setView({ kind: "lifecycle" })} label="🔄 Lifecycle" />
          <NavButton active={view.kind === "glossary"} onClick={() => setView({ kind: "glossary" })} label="🔍 Glossary" />
          <NavButton active={view.kind === "quiz"} onClick={() => setView({ kind: "quiz" })} label="🏆 Quiz /20" />
          <span className="ml-auto hidden shrink-0 font-mono text-[12px] text-[var(--dim)] sm:block lg:text-[13px]">
            {coreLearned}/20 core · {learned.size}/29 total learned
          </span>
        </nav>
        <div className="h-[3px] bg-white/[0.06]">
          <div
            className="h-full bg-gradient-to-r from-[#22d3ee] via-[#a78bfa] to-[#fb7185] transition-all duration-500"
            style={{ width: `${(learned.size / TOPICS.length) * 100}%` }}
          />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1760px] px-4 pb-16 sm:px-6 lg:px-10 lg:pb-24 2xl:px-16">
        {notice && (
          <div role="status" className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#fbbf2455] bg-[#fbbf2414] px-4 py-2.5 text-[14px]">
            <span>{notice}</span>
            <button type="button" aria-label="Dismiss notice" className="shrink-0 px-2 font-bold" onClick={() => setNotice("")}>
              ✕
            </button>
          </div>
        )}

        {view.kind === "home" && (
          <Home
            learned={learned}
            quizBest={quiz.bestScore}
            quizAttempts={quiz.attempts}
            onOpen={openTopic}
            onQuiz={() => setView({ kind: "quiz" })}
            onLifecycle={() => setView({ kind: "lifecycle" })}
            onReset={resetProgress}
            resetting={false}
          />
        )}
        {view.kind === "topic" && (
          <TopicPage
            topic={TOPIC_MAP.get(view.id) ?? TOPICS[0]!}
            learned={learned.has(view.id)}
            saving={false}
            onToggleLearned={(t, v) => setLearned(t.id, v)}
            onOpen={openTopic}
            onBack={() => setView({ kind: "home" })}
          />
        )}
        {view.kind === "lifecycle" && <LifecyclePage learned={learned} onOpen={openTopic} />}
        {view.kind === "glossary" && <GlossaryPage learned={learned} onOpen={openTopic} />}
        {view.kind === "quiz" && (
          <QuizPage best={quiz.bestScore} attempts={quiz.attempts} onSave={saveQuiz} onOpen={openTopic} />
        )}
      </main>
      <div className="pb-safe" />
    </div>
  );
}

function NavButton(props: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-pressed={props.active}
      onClick={props.onClick}
      className="shrink-0 whitespace-nowrap rounded-full px-1.5 py-2 text-[12.5px] font-semibold transition-colors sm:px-3.5 sm:text-[14px] lg:px-5 lg:py-2.5 lg:text-[15px]"
      style={
        props.active
          ? { background: "linear-gradient(120deg,#22d3ee,#a78bfa)", color: "#060a14" }
          : { background: "rgba(148,167,196,0.13)", color: "var(--text)" }
      }
    >
      {props.label}
    </button>
  );
}

/* ---------------- Home / level map ---------------- */

function Home(props: {
  learned: Set<string>;
  quizBest: number;
  quizAttempts: number;
  onOpen: (id: string) => void;
  onQuiz: () => void;
  onLifecycle: () => void;
  onReset: () => void;
  resetting: boolean;
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  const coreDone = CORE.filter((t) => props.learned.has(t.id)).length;
  const next = TOPICS.find((t) => !props.learned.has(t.id));
  return (
    <div>
      <section className="grid gap-8 pb-2 pt-8 sm:pt-12 md:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.75fr)] md:items-center md:gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(360px,0.7fr)] lg:gap-12 lg:pt-16 xl:gap-16 xl:pt-20">
        <div className="min-w-0">
        <p className="font-mono text-[12px] uppercase tracking-[0.22em] text-[#22d3ee] lg:text-[13px]">
          20 terms · 4 levels · 9 bonus lessons
        </p>
        <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-[1.08] sm:text-5xl lg:text-6xl xl:text-7xl">
          Introduction to{" "}
          <span className="bg-gradient-to-r from-[#22d3ee] via-[#a78bfa] to-[#fb7185] bg-clip-text text-transparent">
            AI
          </span>
        </h1>
        <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-[var(--dim)] lg:mt-5 lg:text-[18px]">
          How AI actually works, end to end — Tokens to Goodput, plus nine bonus lessons. Every lesson has a
          diagram you can play with, a numeric example, and a check question. Climb the levels, mark topics learned,
          then take the 20-point self-score quiz.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-2.5 lg:mt-8 lg:gap-3">
          {next && (
            <button
              type="button"
              onClick={() => props.onOpen(next.id)}
              className="rounded-full bg-gradient-to-r from-[#22d3ee] to-[#a78bfa] px-5 py-2.5 text-[15px] font-bold text-[#060a14]"
            >
              {props.learned.size === 0 ? "▶ Start with Tokens" : `▶ Continue: ${next.title}`}
            </button>
          )}
          <button type="button" onClick={props.onLifecycle} className="rounded-full bg-white/10 px-5 py-2.5 text-[15px] font-semibold">
            🔄 One prompt's journey
          </button>
          <button type="button" onClick={props.onQuiz} className="rounded-full bg-white/10 px-5 py-2.5 text-[15px] font-semibold">
            🏆 Self-score quiz{props.quizAttempts > 0 ? ` · best ${props.quizBest}/20` : ""}
          </button>
        </div>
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
              <span className="ml-auto font-mono text-[12px] text-[var(--dim)]">
                {done}/{topics.length} learned
              </span>
            </div>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.07]">
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(done / topics.length) * 100}%`, background: meta.color }} />
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:gap-4 xl:grid-cols-5">
              {topics.map((t) => (
                <TopicCard key={t.id} topic={t} learned={props.learned.has(t.id)} onOpen={props.onOpen} />
              ))}
            </div>
          </section>
        );
      })}

      <section className="mt-14 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 lg:mt-20 lg:p-8">
        <h2 className="text-lg font-bold">Put it all together</h2>
        <p className="mt-1.5 max-w-3xl text-[15px] leading-relaxed text-[var(--dim)] lg:text-[16px]">
          Follow one prompt from send-button to streamed answer and see where all 20 terms fire, then score yourself
          out of 20.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button type="button" onClick={props.onLifecycle} className="rounded-full bg-white/10 px-5 py-2.5 text-[15px] font-semibold">
            🔄 End-to-end lifecycle
          </button>
          <button type="button" onClick={props.onQuiz} className="rounded-full bg-gradient-to-r from-[#fbbf24] to-[#fb7185] px-5 py-2.5 text-[15px] font-bold text-[#060a14]">
            🏆 Take the /20 quiz
          </button>
        </div>
        <div className="mt-6 border-t border-white/[0.07] pt-4">
          {confirmReset ? (
            <div className="flex flex-wrap items-center gap-2.5 text-[14px]">
              <span>Reset all learned marks and quiz scores?</span>
              <button
                type="button"
                disabled={props.resetting}
                onClick={() => { props.onReset(); setConfirmReset(false); }}
                className="rounded-full bg-[#fb7185] px-4 py-1.5 font-bold text-[#060a14]"
              >
                Yes, reset
              </button>
              <button type="button" onClick={() => setConfirmReset(false)} className="rounded-full bg-white/10 px-4 py-1.5 font-semibold">
                Keep my progress
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmReset(true)} className="text-[13px] font-medium text-[var(--dim)] underline underline-offset-4">
              Reset progress
            </button>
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

function TopicCard(props: { topic: Topic; learned: boolean; onOpen: (id: string) => void }) {
  const t = props.topic;
  const color = levelColor(t);
  return (
    <button
      type="button"
      onClick={() => props.onOpen(t.id)}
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
          style={
            props.learned
              ? { background: color, color: "#060a14" }
              : { background: "rgba(148,167,196,0.15)", color: "var(--dim)" }
          }
          aria-hidden="true"
        >
          {props.learned ? "✓" : "→"}
        </span>
      </div>
      <div className="mt-2 text-[18px] font-bold leading-snug lg:text-[19px]">{t.title}</div>
      <p className="mt-1 text-[13px] leading-relaxed text-[var(--dim)] lg:text-[13.5px]">{t.tagline}</p>
      <div className="mt-auto pt-3 font-mono text-[11px] text-[var(--dim)]">
        ~{t.mins} min · interactive diagram
      </div>
    </button>
  );
}

/* ---------------- Topic page ---------------- */

function TopicPage(props: {
  topic: Topic;
  learned: boolean;
  saving: boolean;
  onToggleLearned: (t: Topic, v: boolean) => void;
  onOpen: (id: string) => void;
  onBack: () => void;
}) {
  const t = props.topic;
  const color = levelColor(t);
  const idx = TOPICS.findIndex((x) => x.id === t.id);
  const prev = idx > 0 ? TOPICS[idx - 1] : undefined;
  const next = idx < TOPICS.length - 1 ? TOPICS[idx + 1] : undefined;
  return (
    <article className="mx-auto max-w-[1480px] pt-6 lg:pt-10">
      <button type="button" onClick={props.onBack} className="text-[14px] font-semibold" style={{ color }}>
        ← Level map
      </button>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="rounded-full px-3 py-1 font-mono text-[12px] font-bold text-[#060a14]" style={{ background: color }}>
          {LEVELS[t.level]?.name}
        </span>
        <span className="font-mono text-[12px] text-[var(--dim)]">
          {t.level === 5 ? `Bonus lesson ${t.num} of 9` : `Term ${t.num} of 20`} · ~{t.mins} min
        </span>
        {props.learned && <span className="text-[13px] font-bold" style={{ color }}>✓ Learned</span>}
      </div>
      <h1 className="mt-3 text-4xl font-extrabold leading-tight lg:text-5xl xl:text-[56px]">{t.title}</h1>
      <p className="mt-2 max-w-3xl text-[17px] text-[var(--dim)] lg:text-[19px]">{t.tagline}</p>

      <div className="mt-8 grid gap-6 md:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.95fr)] md:items-start lg:grid-cols-[minmax(0,1.12fr)_minmax(400px,0.88fr)] lg:gap-10">
        <div className="min-w-0">
      <section aria-label="Explanation" className="space-y-4">
        {t.explain.map((p, i) => (
          <p key={i} className="text-[16px] leading-[1.75] text-[#d7e4f7] lg:text-[17px]">
            {p}
          </p>
        ))}
      </section>

      <aside className="mt-6 rounded-2xl border p-5" style={{ borderColor: `${color}44`, background: `${color}0d` }}>
        <div className="text-[12px] font-bold uppercase tracking-[0.14em]" style={{ color }}>
          💡 Think of it like…
        </div>
        <p className="mt-2 text-[15px] leading-relaxed">{t.analogy}</p>
      </aside>
        </div>

      <section aria-label="Interactive diagram" className="min-w-0 rounded-2xl border border-white/[0.09] bg-[var(--surface)] p-5 md:sticky md:top-24 lg:p-6">
        <h2 className="text-[18px] font-extrabold">
          🎛️ Play with it <span className="ml-1 text-[13px] font-medium text-[var(--dim)]">interactive diagram</span>
        </h2>
        <div className="mt-4">
          <Diagram id={t.id} color={color} />
        </div>
      </section>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2 md:items-stretch">
      <section aria-label="Numeric example" className="rounded-2xl border border-white/[0.09] bg-white/[0.03] p-5 lg:p-6">
        <h2 className="text-[18px] font-extrabold">🔢 {t.exampleTitle}</h2>
        <p className="mt-2 text-[15px] leading-[1.7] text-[#d7e4f7]">{t.example}</p>
      </section>

      <section aria-label="Why it matters and trade-offs" className="rounded-2xl border border-white/[0.09] bg-white/[0.03] p-5 lg:p-6">
        <h2 className="text-[18px] font-extrabold">⚖️ Why it matters · trade-offs</h2>
        <ul className="mt-3 space-y-2.5">
          {t.tradeoffs.map((x) => (
            <li key={x} className="flex gap-2.5 text-[15px] leading-relaxed text-[#d7e4f7]">
              <span style={{ color }} aria-hidden="true">▸</span>
              <span>{x}</span>
            </li>
          ))}
        </ul>
      </section>
      </div>

      <section aria-label="Connected topics" className="mt-8">
        <h2 className="text-[18px] font-extrabold">🧩 Connects to</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {t.connects.map((id) => {
            const c = TOPIC_MAP.get(id);
            if (!c) return null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => props.onOpen(id)}
                className="rounded-full px-3.5 py-2 text-[14px] font-semibold"
                style={{ background: `${levelColor(c)}1f`, color: levelColor(c), border: `1px solid ${levelColor(c)}55` }}
              >
                {c.title} →
              </button>
            );
          })}
        </div>
      </section>

      <CheckQuestion key={t.id} topic={t} color={color} />

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={props.saving}
          onClick={() => {
            const marking = !props.learned;
            props.onToggleLearned(t, marking);
            if (marking && next) props.onOpen(next.id);
          }}
          aria-pressed={props.learned}
          className="rounded-full px-6 py-3 text-[15px] font-bold transition-colors"
          style={
            props.learned
              ? { background: "rgba(148,167,196,0.16)", color: "var(--text)" }
              : { background: color, color: "#060a14" }
          }
        >
          {props.learned ? "✓ Learned — tap to unmark" : "Mark as learned ✓"}
        </button>
        {next && (
          <button
            type="button"
            onClick={() => props.onOpen(next.id)}
            className="rounded-full bg-white/10 px-6 py-3 text-[15px] font-semibold"
          >
            Next: {next.title} →
          </button>
        )}
      </div>

      <nav aria-label="Lesson navigation" className="mt-10 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-5 text-[14px] font-semibold">
        {prev ? (
          <button type="button" onClick={() => props.onOpen(prev.id)} className="text-left text-[var(--dim)]">
            ← {prev.title}
          </button>
        ) : (
          <span />
        )}
        {next && (
          <button type="button" onClick={() => props.onOpen(next.id)} className="text-right" style={{ color: levelColor(next) }}>
            {next.title} →
          </button>
        )}
      </nav>
    </article>
  );
}

function CheckQuestion({ topic, color }: { topic: Topic; color: string }) {
  const [picked, setPicked] = useState<number | null>(null);
  const check = topic.check;
  const correct = picked === check.answer;
  return (
    <section aria-label="Check your understanding" className="mt-8 rounded-2xl border p-5 lg:p-6" style={{ borderColor: `${color}44`, background: "rgba(255,255,255,0.03)" }}>
      <h2 className="text-[18px] font-extrabold">🧠 Check your understanding</h2>
      <p className="mt-2 text-[16px] font-medium leading-relaxed">{check.q}</p>
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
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
    </section>
  );
}

/* ---------------- Lifecycle ---------------- */

function LifecyclePage(props: { learned: Set<string>; onOpen: (id: string) => void }) {
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setStage((s) => (s + 1) % LIFECYCLE.length), 2600);
    return () => clearInterval(t);
  }, [playing]);
  const current = LIFECYCLE[stage] ?? LIFECYCLE[0]!;
  return (
    <div className="mx-auto max-w-[1480px] pt-8 lg:pt-12">
      <h1 className="text-3xl font-extrabold sm:text-4xl lg:text-5xl">🔄 One prompt's journey</h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-[var(--dim)] lg:text-[17px]">
        The end-to-end lifecycle: every concept in this guide fires somewhere between you hitting send and the final
        token streaming in. Step through it — or press play.
      </p>

      <div className="mt-7 flex items-center gap-1.5" role="group" aria-label="Lifecycle stages">
        {LIFECYCLE.map((s, i) => (
          <button
            key={s.title}
            type="button"
            aria-label={`Stage ${i + 1}: ${s.title}`}
            aria-pressed={i === stage}
            onClick={() => { setStage(i); setPlaying(false); }}
            className="h-9 flex-1 rounded-lg font-mono text-[13px] font-bold transition-all lg:h-11 lg:text-[15px]"
            style={
              i === stage
                ? { background: "linear-gradient(120deg,#22d3ee,#a78bfa)", color: "#060a14" }
                : i < stage
                  ? { background: "rgba(52,211,153,0.25)", color: "#34d399" }
                  : { background: "rgba(148,167,196,0.13)", color: "var(--dim)" }
            }
          >
            {i + 1}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,1fr)_300px] md:items-start md:gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
        <div className="min-w-0">
      <section className="rounded-2xl border border-white/[0.09] bg-[var(--surface)] p-6 lg:p-8" aria-live="polite">
        <h2 className="text-2xl font-extrabold lg:text-3xl">{current.title}</h2>
        <p className="mt-3 text-[16px] leading-[1.75] text-[#d7e4f7] lg:text-[17px]">{current.body}</p>
        <div className="mt-5">
          <div className="text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--dim)]">Concepts at work</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {current.topics.map((id) => {
              const c = TOPIC_MAP.get(id);
              if (!c) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => props.onOpen(id)}
                  className="rounded-full px-3.5 py-2 text-[14px] font-semibold"
                  style={{ background: `${levelColor(c)}1f`, color: levelColor(c), border: `1px solid ${levelColor(c)}55` }}
                >
                  {props.learned.has(id) ? "✓ " : ""}{c.title} →
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => setPlaying(!playing)}
          aria-label={playing ? "Pause lifecycle walkthrough" : "Play lifecycle walkthrough"}
          className="rounded-full bg-gradient-to-r from-[#22d3ee] to-[#a78bfa] px-5 py-2.5 text-[15px] font-bold text-[#060a14]"
        >
          {playing ? "⏸ Pause" : "▶ Play walkthrough"}
        </button>
        <button
          type="button"
          onClick={() => { setStage(Math.max(0, stage - 1)); setPlaying(false); }}
          disabled={stage === 0}
          className="rounded-full bg-white/10 px-5 py-2.5 text-[15px] font-semibold disabled:opacity-40"
        >
          ← Prev stage
        </button>
        <button
          type="button"
          onClick={() => { setStage(Math.min(LIFECYCLE.length - 1, stage + 1)); setPlaying(false); }}
          disabled={stage === LIFECYCLE.length - 1}
          className="rounded-full bg-white/10 px-5 py-2.5 text-[15px] font-semibold disabled:opacity-40"
        >
          Next stage →
        </button>
      </div>
        </div>

      <section className="md:sticky md:top-24" aria-label="All stages">
        <h2 className="text-xl font-extrabold">The full flow</h2>
        <ol className="mt-4 space-y-2.5">
          {LIFECYCLE.map((s, i) => (
            <li key={s.title}>
              <button
                type="button"
                onClick={() => { setStage(i); setPlaying(false); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                className="flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors"
                style={{
                  borderColor: i === stage ? "rgba(34,211,238,0.5)" : "rgba(148,167,196,0.14)",
                  background: i === stage ? "rgba(34,211,238,0.08)" : "rgba(255,255,255,0.02)",
                }}
              >
                <span className="font-mono text-[14px] font-bold text-[#22d3ee]">{i + 1}</span>
                <span className="text-[15px] font-semibold">{s.title.replace(/^\d+ · /, "")}</span>
                <span className="ml-auto shrink-0 text-[12px] text-[var(--dim)]">
                  {s.topics.length} concepts
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>
      </div>
    </div>
  );
}

/* ---------------- Glossary / search ---------------- */

function GlossaryPage(props: { learned: Set<string>; onOpen: (id: string) => void }) {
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
    <div className="mx-auto max-w-[1480px] pt-8 lg:pt-12">
      <h1 className="text-3xl font-extrabold sm:text-4xl lg:text-5xl">🔍 Glossary & search</h1>
      <p className="mt-3 text-[16px] text-[var(--dim)]">
        Search all 29 lessons plus supporting terms. Tap a lesson to open it.
      </p>
      <label className="mt-6 block max-w-3xl">
        <span className="sr-only">Search glossary</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try “cache”, “latency”, “MoE”, “quantize”…"
          className="w-full rounded-2xl border border-white/[0.12] bg-[var(--surface)] px-5 py-3.5 text-[16px] outline-none placeholder:text-[var(--dim)] focus:border-[#22d3ee88] lg:py-4 lg:text-[17px]"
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
              onClick={() => props.onOpen(t.id)}
              className="flex h-full w-full items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-4 py-3.5 text-left lg:px-5 lg:py-4"
              aria-label={`Open lesson: ${t.title}`}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-[12px] font-bold text-[#060a14]"
                style={{ background: levelColor(t) }}
              >
                {t.level === 5 ? "★" : t.num}
              </span>
              <span className="min-w-0">
                <span className="block text-[16px] font-bold">
                  {t.title} {props.learned.has(t.id) && <span style={{ color: levelColor(t) }}>✓</span>}
                </span>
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
        <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {extraHits.map((g) => (
            <div key={g.term} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
              <dt className="text-[15px] font-bold text-[#22d3ee]">{g.term}</dt>
              <dd className="mt-1 text-[14px] leading-relaxed text-[var(--dim)]">{g.def}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

/* ---------------- Quiz ---------------- */

function QuizPage(props: {
  best: number;
  attempts: number;
  onSave: (score: number) => void;
  onOpen: (id: string) => void;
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
        <p className="mx-auto mt-3 max-w-xl text-[16px] leading-relaxed text-[var(--dim)] lg:text-[17px]">
          One question per core term, in level order — Easy first, Most Difficult last. No timer. Your score
          is saved, so you can beat it as you learn.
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
      <div className="mx-auto max-w-[1200px] pt-10 lg:pt-14">
        <div className="text-center">
          <div className="font-mono text-[13px] uppercase tracking-[0.22em] text-[var(--dim)]">Your score</div>
          <div className="mt-2 bg-gradient-to-r from-[#22d3ee] via-[#a78bfa] to-[#fb7185] bg-clip-text font-mono text-7xl font-extrabold text-transparent">
            {score}/20
          </div>
          <p className="mx-auto mt-3 max-w-md text-[16px] leading-relaxed text-[var(--dim)]">{verdict}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <button type="button" onClick={start} className="rounded-full bg-gradient-to-r from-[#fbbf24] to-[#fb7185] px-6 py-3 text-[15px] font-bold text-[#060a14]">
              ↻ Retake quiz
            </button>
          </div>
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

        {missed.length > 0 && (
          <section className="mt-10" aria-label="Review missed topics">
            <h2 className="text-lg font-extrabold">Review these {missed.length} topic{missed.length === 1 ? "" : "s"}</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {missed.map((t) => (
                <TopicCard key={t.id} topic={t} learned={false} onOpen={props.onOpen} />
              ))}
            </div>
          </section>
        )}
        {missed.length === 0 && (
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
        <span className="font-mono text-[13px] text-[var(--dim)]">
          Question {index + 1} / 20
        </span>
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

      <section className="mt-6 rounded-2xl border border-white/[0.09] bg-[var(--surface)] p-6 lg:p-8">
        <div className="text-[13px] font-bold uppercase tracking-[0.14em]" style={{ color }}>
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
