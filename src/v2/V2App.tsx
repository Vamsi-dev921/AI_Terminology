import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GLOSSARY_EXTRA, LEVELS, LIFECYCLE, TOPICS, type Topic } from "../data";
import { Diagram } from "../diagrams";
import { FLOW_DIAGRAMS, FlowCanvas, LIFECYCLE_FLOW } from "../flow";
import { getV2Script } from "./autoScenes";
import { usePageSeo } from "../seo";
import {
  IconArrowLeft,
  IconArrowRight,
  IconAward,
  IconBook,
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconFolder,
  IconLayers,
  IconMap,
  IconMenu,
  IconMoon,
  IconPause,
  IconPlay,
  IconRotateCcw,
  IconSearch,
  IconSliders,
  IconSun,
  IconX,
} from "./icons";
import { IsoStage } from "./IsoStage";
import type { StepCategory, V2Step } from "./types";
import "./v2.css";

export type V2View =
  | { kind: "home" }
  | { kind: "topic"; id: string; step: number }
  | { kind: "lifecycle" }
  | { kind: "glossary" }
  | { kind: "quiz" };

interface Progress {
  learned: string[];
  quiz: { bestScore: number; lastScore: number; attempts: number };
}

const TOPIC_MAP = new Map(TOPICS.map((t) => [t.id, t]));
const CORE = TOPICS.filter((t) => t.level <= 4);
const V2_THEME_KEY = "introduction-to-ai:v2-theme";
const LAST_KEY = "introduction-to-ai:last-lesson";

const MODULE_COLORS: Record<number, string> = {
  1: "#25689e",
  2: "#664ca8",
  3: "#b36a14",
  4: "#b84255",
  5: "#2d8a61",
};

const CATEGORY_STYLE: Record<StepCategory, { bg: string; fg: string; bd: string }> = {
  PROBLEM: { bg: "var(--v2-rose-bg)", fg: "var(--v2-rose)", bd: "var(--v2-rose)" },
  CONCEPT: { bg: "var(--v2-sky-bg)", fg: "var(--v2-sky)", bd: "var(--v2-sky)" },
  MECHANISM: { bg: "var(--v2-lavender-bg)", fg: "var(--v2-lavender)", bd: "var(--v2-lavender)" },
  NUMBERS: { bg: "var(--v2-amber-bg)", fg: "var(--v2-amber)", bd: "var(--v2-amber)" },
  "TRADE-OFF": { bg: "var(--v2-amber-bg)", fg: "var(--v2-amber)", bd: "var(--v2-amber)" },
  CHECK: { bg: "var(--v2-sky-bg)", fg: "var(--v2-sky)", bd: "var(--v2-sky)" },
  RECAP: { bg: "var(--v2-sage-bg)", fg: "var(--v2-sage)", bd: "var(--v2-sage)" },
};

function go(view: V2View) {
  const hash =
    view.kind === "topic"
      ? `#/lesson/${view.id}/${view.step}`
      : view.kind === "home"
        ? "#/"
        : `#/${view.kind}`;
  if (window.location.hash === hash) window.dispatchEvent(new HashChangeEvent("hashchange"));
  else window.location.hash = hash;
}

function loadTheme(): "light" | "dark" {
  try {
    return localStorage.getItem(V2_THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function loadLastLesson(): { id: string; step: number } | null {
  try {
    const raw = localStorage.getItem(LAST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { id?: string; step?: number };
    if (parsed.id && TOPIC_MAP.has(parsed.id)) {
      return { id: parsed.id, step: Math.max(0, parsed.step ?? 0) };
    }
    return null;
  } catch {
    return null;
  }
}

export function VersionSwitch({
  version,
  onChange,
}: {
  version: "v1" | "v2";
  onChange: (v: "v1" | "v2") => void;
}) {
  return (
    <div className="ui-version-switch" role="group" aria-label="Switch interface version">
      <button
        type="button"
        className={version === "v1" ? "is-active" : undefined}
        aria-pressed={version === "v1"}
        onClick={() => onChange("v1")}
      >
        V1
      </button>
      <button
        type="button"
        className={version === "v2" ? "is-active" : undefined}
        aria-pressed={version === "v2"}
        onClick={() => onChange("v2")}
      >
        V2 <span className="ui-beta-chip">BETA</span>
      </button>
    </div>
  );
}

export function V2App({
  view,
  progress,
  learned,
  onSetLearned,
  onSaveQuiz,
  onResetProgress,
  onSwitchVersion,
}: {
  view: V2View;
  progress: Progress;
  learned: Set<string>;
  onSetLearned: (id: string, val: boolean) => void;
  onSaveQuiz: (score: number) => void;
  onResetProgress: () => void;
  onSwitchVersion: (v: "v1" | "v2") => void;
}) {
  const [theme, setTheme] = useState<"light" | "dark">(loadTheme);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({ 1: true });
  const [lastLesson, setLastLesson] = useState<{ id: string; step: number } | null>(loadLastLesson);

  useEffect(() => {
    try {
      localStorage.setItem(V2_THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Classroom-first: if landing on `#/`, show the user's last lesson or Lesson 1 (Tokens)
  const effectiveTopic =
    view.kind === "topic"
      ? TOPIC_MAP.get(view.id)
      : view.kind === "home"
        ? TOPIC_MAP.get(lastLesson?.id ?? "tokens") ?? TOPICS[0]
        : undefined;

  const effectiveStep = view.kind === "topic" ? view.step : view.kind === "home" ? (lastLesson?.step ?? 0) : 0;

  useEffect(() => {
    if (effectiveTopic) {
      setExpanded((e) => ({ ...e, [effectiveTopic.level]: true }));
      const rec = { id: effectiveTopic.id, step: effectiveStep };
      setLastLesson(rec);
      try {
        localStorage.setItem(LAST_KEY, JSON.stringify(rec));
      } catch {
        // ignore
      }
      requestAnimationFrame(() => {
        document.querySelector('.v2-root aside nav [aria-current="page"]')?.scrollIntoView({ block: "nearest" });
      });
    }
  }, [effectiveTopic, effectiveStep]);

  // Global Ctrl/Cmd + K search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const openTopic = useCallback((id: string, step = 0) => {
    setSidebarOpen(false);
    go({ kind: "topic", id, step });
  }, []);

  const showClassroom = view.kind === "topic" || view.kind === "home";
  const coreLearned = CORE.filter((t) => learned.has(t.id)).length;

  usePageSeo(
    showClassroom && effectiveTopic
      ? { kind: "topic", id: effectiveTopic.id, step: effectiveStep }
      : view,
    effectiveTopic
  );

  return (
    <div
      className="v2-root flex min-h-screen flex-col lg:h-screen lg:overflow-hidden"
      data-v2-theme={theme}
    >
      {/* Topbar */}
      <header className="sticky top-0 z-30 flex h-[54px] shrink-0 items-center gap-2 border-b border-[var(--v2-border-soft)] bg-[var(--v2-paper)]/95 px-2.5 backdrop-blur sm:gap-3 sm:px-5">
        <button
          type="button"
          className="v2-btn-ghost shrink-0 lg:hidden"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open course menu"
        >
          <IconMenu size={16} />
        </button>

        <button
          type="button"
          onClick={() => go({ kind: "topic", id: "tokens", step: 0 })}
          className="flex shrink-0 items-center gap-1.5 text-left sm:gap-2"
        >
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--v2-border)] bg-[var(--v2-mint-cta)] font-mono text-[12px] font-black text-[#122119]"
            style={{ boxShadow: "1.5px 1.5px 0 var(--v2-shadow)" }}
            aria-hidden="true"
          >
            AI
          </span>
          <span className="hidden text-[15px] font-extrabold tracking-tight sm:inline">
            AI Inference Engineering
          </span>
          <span
            className="hidden rounded-md border border-[var(--v2-amber)] bg-[var(--v2-amber-bg)] px-1.5 py-0.5 font-mono text-[9.5px] font-extrabold uppercase tracking-[0.1em] text-[var(--v2-amber)] sm:inline-block"
            aria-label="V2 Beta"
          >
            V2 BETA
          </span>
        </button>

        {/* Search trigger */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="mx-auto flex h-8 min-w-0 flex-1 max-w-[360px] items-center gap-2 rounded-lg border border-[var(--v2-border-soft)] bg-[var(--v2-surface)] px-2.5 font-mono text-[12px] text-[var(--v2-muted)] transition-colors hover:border-[var(--v2-border)] hover:text-[var(--v2-ink)] sm:px-3"
          aria-label="Search lessons (Ctrl+K)"
        >
          <IconSearch size={14} />
          <span className="truncate">Search lessons &amp; concepts…</span>
          <kbd className="ml-auto hidden rounded border border-[var(--v2-border-soft)] px-1.5 py-0.5 text-[10px] font-bold sm:inline">
            ⌃K
          </kbd>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          <VersionSwitch version="v2" onChange={onSwitchVersion} />
          <button
            type="button"
            onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
            className="v2-btn-ghost h-8 w-8 !p-0"
            aria-label={theme === "light" ? "Switch to espresso dark mode" : "Switch to warm paper light mode"}
            title={theme === "light" ? "Espresso dark mode" : "Warm paper light mode"}
          >
            {theme === "light" ? <IconMoon size={15} /> : <IconSun size={15} />}
          </button>
          <span className="hidden rounded-lg border border-[var(--v2-border-soft)] bg-[var(--v2-surface)] px-2.5 py-1 font-mono text-[11px] font-bold text-[var(--v2-muted)] md:inline">
            {learned.size}/29
          </span>
        </div>
      </header>

      {/* Body shell: sidebar + active pane */}
      <div className="flex min-h-0 flex-1">
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close course menu"
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          aria-label="Course lessons"
          className={`fixed inset-y-0 left-0 z-50 flex w-[272px] shrink-0 flex-col border-r border-[var(--v2-border-soft)] bg-[var(--v2-paper-deep)] transition-transform duration-200 lg:static lg:z-auto lg:w-[258px] lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between px-4 pb-2 pt-3.5">
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--v2-muted)]">
              Course · 29 lessons
            </span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="v2-btn-ghost lg:hidden"
              aria-label="Close menu"
            >
              <IconX size={15} />
            </button>
          </div>

          <div className="space-y-0.5 px-2.5 pb-2">
            {[
              { kind: "lifecycle" as const, label: "One prompt's journey", icon: <IconLayers size={14} /> },
              { kind: "glossary" as const, label: "Glossary & search", icon: <IconBook size={14} /> },
              { kind: "quiz" as const, label: `Quiz · ${progress.quiz.bestScore}/20`, icon: <IconAward size={14} /> },
            ].map((item) => {
              const active = view.kind === item.kind;
              return (
                <button
                  key={item.kind}
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    go({ kind: item.kind });
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] font-semibold transition-colors ${
                    active
                      ? "border border-[var(--v2-border)] bg-[var(--v2-surface)] text-[var(--v2-ink)]"
                      : "border border-transparent text-[var(--v2-ink-soft)] hover:bg-[var(--v2-surface)]/60"
                  }`}
                >
                  <span className="text-[var(--v2-muted)]">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <nav className="v2-scroll min-h-0 flex-1 overflow-y-auto px-2.5 pb-3" aria-label="Modules">
            {[1, 2, 3, 4, 5].map((level) => {
              const meta = LEVELS[level]!;
              const topics = TOPICS.filter((t) => t.level === level);
              const done = topics.filter((t) => learned.has(t.id)).length;
              const isOpen = !!expanded[level];
              const mColor = MODULE_COLORS[level] ?? "#25689e";
              return (
                <section key={level} className="mt-2">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpanded((e) => ({ ...e, [level]: !e[level] }))}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-[var(--v2-surface)]/55"
                  >
                    <span style={{ color: mColor }}>
                      <IconFolder size={14} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[12.5px] font-bold">
                      {String(level).padStart(2, "0")}. {meta.name.replace(/^Level \d · /, "")}
                    </span>
                    <span className="font-mono text-[10.5px] text-[var(--v2-muted)]">
                      {done}/{topics.length}
                    </span>
                    <span className="text-[var(--v2-muted)]">
                      {isOpen ? <IconChevronDown size={13} /> : <IconChevronRight size={13} />}
                    </span>
                  </button>

                  {isOpen && (
                    <ol className="mt-0.5 space-y-0.5 pl-2">
                      {topics.map((t) => {
                        const isActive = showClassroom && effectiveTopic?.id === t.id;
                        const isDone = learned.has(t.id);
                        return (
                          <li key={t.id}>
                            <button
                              type="button"
                              aria-current={isActive ? "page" : undefined}
                              onClick={() => openTopic(t.id, 0)}
                              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors ${
                                isActive
                                  ? "border border-[var(--v2-border)] bg-[var(--v2-surface)] font-bold text-[var(--v2-ink)]"
                                  : "border border-transparent font-medium text-[var(--v2-ink-soft)] hover:bg-[var(--v2-surface)]/60"
                              }`}
                              style={isActive ? { boxShadow: "1.5px 1.5px 0 var(--v2-shadow)" } : undefined}
                            >
                              <span
                                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-mono text-[9.5px] font-bold"
                                style={
                                  isDone
                                    ? { background: "var(--v2-sage)", color: "#fff" }
                                    : { background: "var(--v2-surface-alt)", color: "var(--v2-muted)", border: "1px solid var(--v2-border-soft)" }
                                }
                              >
                                {isDone ? <IconCheck size={10} /> : t.level === 5 ? "★" : t.num}
                              </span>
                              <span className="min-w-0 flex-1 truncate">{t.title}</span>
                              <span className="font-mono text-[10px] text-[var(--v2-muted)]">{t.mins}m</span>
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

          {/* Pinned progress bar */}
          <div className="border-t border-[var(--v2-border-soft)] bg-[var(--v2-paper)]/60 px-4 py-3">
            <div className="flex items-baseline justify-between font-mono text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--v2-muted)]">
              <span>Progress</span>
              <span className="text-[var(--v2-ink)]">{learned.size} / 29</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full border border-[var(--v2-border)] bg-[var(--v2-surface)]">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${(learned.size / TOPICS.length) * 100}%`,
                  background: "var(--v2-mint-cta)",
                }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[var(--v2-muted)]">
              <span>{coreLearned}/20 core</span>
              <button
                type="button"
                onClick={onResetProgress}
                className="underline decoration-dotted hover:text-[var(--v2-ink)]"
              >
                Reset
              </button>
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-[var(--v2-border-soft)] pt-2 font-mono text-[10px] text-[var(--v2-muted)]">
              <a
                href="https://veltous.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--v2-ink)] transition-colors"
              >
                Built by Veltous ↗
              </a>
              <a
                href="https://chitty.veltous.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--v2-ink)] transition-colors"
              >
                Chitty ↗
              </a>
            </div>
          </div>
        </aside>

        {/* Main classroom workspace */}
        <main className="v2-scroll min-w-0 flex-1 overflow-y-auto lg:overflow-hidden">
          {showClassroom && effectiveTopic && (
            <V2Classroom
              key={effectiveTopic.id}
              topic={effectiveTopic}
              step={effectiveStep}
              theme={theme}
              learned={learned.has(effectiveTopic.id)}
              onStep={(s) => go({ kind: "topic", id: effectiveTopic.id, step: s })}
              onOpen={openTopic}
              onSetLearned={onSetLearned}
              searchOpen={searchOpen}
            />
          )}
          {view.kind === "lifecycle" && (
            <div className="v2-scroll h-full overflow-y-auto p-4 sm:p-6">
              <V2Lifecycle learned={learned} onOpen={openTopic} />
            </div>
          )}
          {view.kind === "glossary" && (
            <div className="v2-scroll h-full overflow-y-auto p-4 sm:p-6">
              <V2Glossary learned={learned} onOpen={openTopic} />
            </div>
          )}
          {view.kind === "quiz" && (
            <div className="v2-scroll h-full overflow-y-auto p-4 sm:p-6">
              <V2Quiz
                best={progress.quiz.bestScore}
                attempts={progress.quiz.attempts}
                onSave={onSaveQuiz}
                onOpen={openTopic}
                learned={learned}
              />
            </div>
          )}
        </main>
      </div>

      {/* Ctrl+K Search modal */}
      {searchOpen && (
        <V2SearchModal
          learned={learned}
          lastLesson={lastLesson}
          onClose={() => setSearchOpen(false)}
          onOpen={(id, step = 0) => {
            setSearchOpen(false);
            openTopic(id, step);
          }}
        />
      )}
    </div>
  );
}

/* =====================================================================
   Classroom view — fits cleanly in 1440×900 (no scroll fatigue)
   ===================================================================== */

function V2Classroom({
  topic,
  step: rawStep,
  theme,
  learned,
  onStep,
  onOpen,
  onSetLearned,
  searchOpen,
}: {
  topic: Topic;
  step: number;
  theme: "light" | "dark";
  learned: boolean;
  onStep: (s: number) => void;
  onOpen: (id: string, step?: number) => void;
  onSetLearned: (id: string, v: boolean) => void;
  searchOpen: boolean;
}) {
  const script = useMemo(() => getV2Script(topic), [topic]);
  const totalSteps = script.steps.length;
  const step = Math.max(0, Math.min(totalSteps - 1, rawStep));
  const current: V2Step = script.steps[step] ?? script.steps[0]!;
  const nextStep = step < totalSteps - 1 ? script.steps[step + 1] : undefined;

  const idx = TOPICS.findIndex((t) => t.id === topic.id);
  const nextTopic = idx < TOPICS.length - 1 ? TOPICS[idx + 1] : undefined;
  const prevTopic = idx > 0 ? TOPICS[idx - 1] : undefined;
  const modTopics = TOPICS.filter((t) => t.level === topic.level);
  const modIndex = modTopics.findIndex((t) => t.id === topic.id) + 1;

  const [playing, setPlaying] = useState(true);
  const [replayKey, setReplayKey] = useState(0);
  const [modal, setModal] = useState<null | "sim" | "blueprint">(null);
  const railRef = useRef<HTMLDivElement>(null);

  // Mark learned on reaching recap step
  useEffect(() => {
    if (step === totalSteps - 1) onSetLearned(topic.id, true);
  }, [step, totalSteps, topic.id, onSetLearned]);

  useEffect(() => {
    railRef.current?.scrollTo({ top: 0 });
  }, [step, topic.id]);

  // Keyboard shortcuts: ← → step, R replay, Space play/pause, Esc close modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && modal) {
        setModal(null);
        return;
      }
      if (searchOpen || modal || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        if (step < totalSteps - 1) onStep(step + 1);
        else if (nextTopic) onOpen(nextTopic.id, 0);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (step > 0) onStep(step - 1);
        else if (prevTopic) onOpen(prevTopic.id, 0);
      } else if (e.key.toLowerCase() === "r") {
        setReplayKey((k) => k + 1);
      } else if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, totalSteps, nextTopic, prevTopic, onStep, onOpen, searchOpen, modal]);

  const catStyle = CATEGORY_STYLE[current.category];
  const progressPct = totalSteps > 1 ? (step / (totalSteps - 1)) * 100 : 100;

  return (
    <div className="grid h-full grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_390px]">
      {/* ---- Center Sheet: Header + Metric HUD + Isometric Stage + Bottom Stepper ---- */}
      <section className="flex min-w-0 flex-col p-4 pb-3 sm:px-6 sm:pt-4 lg:min-h-0 lg:overflow-hidden">
        {/* Breadcrumb + title row */}
        <div className="shrink-0">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--v2-muted)]">
            <span>{LEVELS[topic.level]?.name.replace(/^Level \d · /, `${String(topic.level).padStart(2, "0")}. `)}</span>
            <span>/</span>
            <span>
              Lesson {modIndex} of {modTopics.length}
            </span>
            {learned && (
              <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-[var(--v2-sage-bg)] px-2 py-0.5 font-bold text-[var(--v2-sage)]">
                <IconCheck size={10} /> learned
              </span>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
            <h1 className="text-[22px] font-extrabold leading-tight tracking-tight sm:text-[26px]">
              {topic.title}
            </h1>
            <span className="rounded-md border border-[var(--v2-border-soft)] bg-[var(--v2-surface)] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--v2-muted)]">
              ~{topic.mins} min
            </span>
            <span className="rounded-md border border-[var(--v2-border-soft)] bg-[var(--v2-surface)] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--v2-muted)]">
              {totalSteps} steps
            </span>
          </div>
          <p className="mt-0.5 truncate text-[13px] text-[var(--v2-muted)]">{topic.tagline}</p>
        </div>

        {/* Metric readout chips + Stage controls */}
        <div className="mt-3 flex shrink-0 flex-wrap items-center gap-2">
          {current.metrics.map((m) => (
            <div
              key={`${step}-${m.label}`}
              className={`v2-chip ${
                m.state === "changed"
                  ? "is-changed"
                  : m.state === "good"
                    ? "is-good"
                    : m.state === "bad"
                      ? "is-bad"
                      : ""
              }`}
            >
              <div className="font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-[var(--v2-muted)]">
                {m.label}
              </div>
              <div className="mt-0.5 font-mono text-[12.5px] font-extrabold leading-none text-[var(--v2-ink)]">
                {m.value}
              </div>
            </div>
          ))}

          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              className="v2-btn-ghost"
              onClick={() => setReplayKey((k) => k + 1)}
              title="Replay step animation (R)"
            >
              <IconRotateCcw size={13} />
              <span className="hidden sm:inline">Replay</span>
            </button>
            <button
              type="button"
              className="v2-btn-ghost"
              onClick={() => setPlaying((p) => !p)}
              title="Pause / Resume packet flow (Space)"
            >
              {playing ? <IconPause size={13} /> : <IconPlay size={13} />}
              <span className="hidden sm:inline">{playing ? "Pause" : "Play"}</span>
            </button>
            <button
              type="button"
              className="v2-btn-ghost"
              onClick={() => setModal("sim")}
              title="Open interactive sliders & simulator"
            >
              <IconSliders size={13} />
              <span>Simulator</span>
            </button>
            {FLOW_DIAGRAMS[topic.id] && (
              <button
                type="button"
                className="v2-btn-ghost"
                onClick={() => setModal("blueprint")}
                title="Open complete draw.io blueprint"
              >
                <IconMap size={13} />
                <span className="hidden xl:inline">Blueprint</span>
              </button>
            )}
          </div>
        </div>

        {/* Isometric Stage Canvas */}
        <div className="v2-card relative mt-3 flex min-h-[280px] flex-1 items-center justify-center overflow-hidden p-2 lg:min-h-0">
          <IsoStage
            entities={current.entities}
            links={current.links}
            legend={current.legend}
            theme={theme}
            playing={playing}
            replayKey={replayKey + step * 100}
          />
        </div>

        {/* Horizontal bottom timeline stepper */}
        <div className="mt-3 shrink-0 rounded-xl border border-[var(--v2-border-soft)] bg-[var(--v2-surface)] px-3.5 py-2.5">
          <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--v2-muted)]">
            <span>In this lesson</span>
            <span>
              Step {step + 1} of {totalSteps}
            </span>
          </div>
          <div className="relative mt-2 flex items-center justify-between gap-1">
            <div className="absolute inset-x-3 top-1/2 h-[2px] -translate-y-1/2 bg-[var(--v2-border-soft)]" aria-hidden="true" />
            <div
              className="absolute left-3 top-1/2 h-[2.5px] -translate-y-1/2 bg-[var(--v2-sage)] transition-all duration-300"
              style={{ width: `calc((100% - 24px) * ${progressPct / 100})` }}
              aria-hidden="true"
            />
            {script.steps.map((s, i) => {
              const isActive = i === step;
              const isDone = i < step;
              return (
                <button
                  key={s.title + i}
                  type="button"
                  onClick={() => onStep(i)}
                  title={`${i + 1}. ${s.title}`}
                  aria-current={isActive ? "step" : undefined}
                  aria-label={`Step ${i + 1}: ${s.title}`}
                  className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full border font-mono text-[11px] font-extrabold transition-transform hover:scale-105"
                  style={
                    isActive
                      ? {
                          background: "var(--v2-ink)",
                          color: "var(--v2-paper)",
                          borderColor: "var(--v2-ink)",
                          boxShadow: "0 0 0 3px var(--v2-amber-bg)",
                        }
                      : isDone
                        ? {
                            background: "var(--v2-mint-cta)",
                            color: "#122119",
                            borderColor: "var(--v2-border)",
                          }
                        : {
                            background: "var(--v2-surface)",
                            color: "var(--v2-muted)",
                            borderColor: "var(--v2-border-soft)",
                          }
                  }
                >
                  {isDone ? <IconCheck size={11} /> : i + 1}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---- Right Narrative Rail: Step card + WHAT CHANGED diff + Objectives ---- */}
      <aside
        ref={railRef}
        aria-label="Step narrative"
        className="v2-scroll flex flex-col gap-3 border-t border-[var(--v2-border-soft)] bg-[var(--v2-paper-deep)]/65 p-4 lg:min-h-0 lg:overflow-y-auto lg:border-l lg:border-t-0"
      >
        <div key={`${topic.id}-${step}`} className="v2-card v2-step-enter p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-[var(--v2-muted)]">
              Step {step + 1} / {totalSteps}
            </span>
            <span
              className="rounded-md border px-2 py-0.5 font-mono text-[9.5px] font-extrabold tracking-[0.1em]"
              style={{ background: catStyle.bg, color: catStyle.fg, borderColor: catStyle.bd }}
            >
              {current.category}
            </span>
          </div>

          <h2 className="mt-2.5 text-[18px] font-extrabold leading-snug tracking-tight text-[var(--v2-ink)]">
            {current.title}
          </h2>
          <p className="mt-2 font-mono text-[12.5px] leading-[1.68] text-[var(--v2-ink-soft)]">
            {current.body}
          </p>

          {current.bullets && (
            <ul className="mt-3 space-y-2">
              {current.bullets.map((b) => (
                <li key={b} className="flex gap-2 font-mono text-[12px] leading-relaxed text-[var(--v2-ink-soft)]">
                  <span className="font-bold text-[var(--v2-amber)]">▸</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}

          {current.callout && (
            <div
              className="mt-3.5 rounded-xl border p-3"
              style={{
                background: `var(--v2-${current.callout.tone}-bg)`,
                borderColor: `var(--v2-${current.callout.tone})`,
              }}
            >
              <div
                className="font-mono text-[9.5px] font-extrabold uppercase tracking-[0.12em]"
                style={{ color: `var(--v2-${current.callout.tone})` }}
              >
                {current.callout.label}
              </div>
              <p className="mt-1 font-mono text-[11.5px] leading-relaxed text-[var(--v2-ink)]">
                {current.callout.text}
              </p>
            </div>
          )}

          {current.isCheck && <V2CheckQuestion key={topic.id} topic={topic} />}

          {current.isRecap && (
            <div className="mt-3.5">
              <div className="font-mono text-[9.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--v2-muted)]">
                Connects to
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {topic.connects.map((cid) => {
                  const ct = TOPIC_MAP.get(cid);
                  if (!ct) return null;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => onOpen(cid, 0)}
                      className="v2-btn-ghost text-[11px]"
                    >
                      {ct.title} →
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Git-style WHAT CHANGED diff */}
          {current.diff.length > 0 && (
            <div className="mt-4 border-t border-[var(--v2-border-soft)] pt-3">
              <div className="font-mono text-[9.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--v2-muted)]">
                What changed
              </div>
              <ul className="mt-1.5 space-y-1">
                {current.diff.map((d, i) => {
                  const color =
                    d.kind === "+" ? "var(--v2-sage)" : d.kind === "-" ? "var(--v2-rose)" : "var(--v2-amber)";
                  return (
                    <li key={i} className="flex items-start gap-2 font-mono text-[11.5px] leading-snug text-[var(--v2-ink-soft)]">
                      <span className="mt-[1px] font-black" style={{ color }}>
                        {d.kind}
                      </span>
                      <span>{d.text}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Navigation buttons */}
          <div className="mt-4 flex items-center gap-2 border-t border-[var(--v2-border-soft)] pt-3.5">
            <button
              type="button"
              className="v2-btn"
              disabled={step === 0 && !prevTopic}
              onClick={() => {
                if (step > 0) onStep(step - 1);
                else if (prevTopic) onOpen(prevTopic.id, 0);
              }}
            >
              <IconArrowLeft size={13} /> Back
            </button>
            {nextStep ? (
              <button
                type="button"
                className="v2-btn v2-btn-primary min-w-0 flex-1"
                onClick={() => onStep(step + 1)}
              >
                <span className="truncate">Next: {nextStep.title}</span>
                <IconArrowRight size={13} />
              </button>
            ) : nextTopic ? (
              <button
                type="button"
                className="v2-btn v2-btn-primary min-w-0 flex-1"
                onClick={() => {
                  onSetLearned(topic.id, true);
                  onOpen(nextTopic.id, 0);
                }}
              >
                <span className="truncate">Next: {nextTopic.title}</span>
                <IconArrowRight size={13} />
              </button>
            ) : (
              <button
                type="button"
                className="v2-btn v2-btn-primary flex-1"
                onClick={() => go({ kind: "quiz" })}
              >
                Take the quiz <IconArrowRight size={13} />
              </button>
            )}
          </div>

          <p className="mt-2.5 text-center font-mono text-[10px] text-[var(--v2-muted)]">
            ← → step · R replay · Space pause · ⌃K search
          </p>
        </div>

        {/* Auto-checking YOU'LL LEARN checklist */}
        <div className="v2-card-soft p-3.5">
          <div className="font-mono text-[9.5px] font-extrabold uppercase tracking-[0.12em] text-[var(--v2-muted)]">
            You&apos;ll learn
          </div>
          <ul className="mt-2 space-y-1.5">
            {script.objectives.map((obj, i) => {
              const checked = step >= Math.min(totalSteps - 1, Math.floor(((i + 1) / (script.objectives.length + 0.2)) * totalSteps));
              return (
                <li key={obj} className="flex items-start gap-2 text-[12px] leading-snug">
                  <span
                    className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border"
                    style={
                      checked
                        ? { background: "var(--v2-sage)", borderColor: "var(--v2-sage)", color: "#fff" }
                        : { background: "var(--v2-surface)", borderColor: "var(--v2-border-soft)" }
                    }
                  >
                    {checked && <IconCheck size={10} />}
                  </span>
                  <span className={checked ? "text-[var(--v2-ink)] font-semibold" : "text-[var(--v2-muted)]"}>
                    {obj}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>

      {/* Interactive Simulator / Full Blueprint Modal */}
      {modal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setModal(null)}
        >
          <div
            className={`v2-modal-paper v2-scroll max-h-[90vh] w-full overflow-y-auto rounded-2xl p-5 ${
              modal === "blueprint" ? "max-w-[1280px]" : "max-w-[780px]"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--v2-border-soft)] pb-3">
              <div className="flex items-center gap-2">
                <span className="rounded-md border border-[var(--v2-border)] bg-[var(--v2-amber-bg)] px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--v2-amber)]">
                  {modal === "sim" ? "Simulator" : "Blueprint"}
                </span>
                <span className="text-[15px] font-extrabold text-[var(--v2-ink)]">{topic.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="v2-btn !py-1 !text-[12px]"
              >
                <IconX size={14} /> Close
              </button>
            </div>
            {modal === "sim" ? (
              <div className="v2-sim-body">
                <Diagram id={topic.id} color={theme === "dark" ? "#5fd19d" : "#25689e"} />
              </div>
            ) : (
              FLOW_DIAGRAMS[topic.id] && (
                <div className="v2-blueprint-body">
                  <FlowCanvas diagram={FLOW_DIAGRAMS[topic.id]!} color={theme === "dark" ? "#5fd19d" : "#25689e"} />
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function V2CheckQuestion({ topic }: { topic: Topic }) {
  const [picked, setPicked] = useState<number | null>(null);
  const check = topic.check;
  const correct = picked === check.answer;
  return (
    <div className="mt-3">
      <p className="text-[13px] font-bold leading-snug text-[var(--v2-ink)]">{check.q}</p>
      <div className="mt-2.5 space-y-1.5">
        {check.options.map((opt, i) => {
          const isPicked = picked === i;
          const isAnswer = i === check.answer;
          const revealed = picked !== null;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => setPicked(i)}
              className="w-full rounded-lg border px-3 py-2 text-left font-mono text-[11.5px] font-semibold transition-colors"
              style={{
                borderColor: revealed && isAnswer ? "var(--v2-sage)" : isPicked ? "var(--v2-rose)" : "var(--v2-border-soft)",
                background:
                  revealed && isAnswer
                    ? "var(--v2-sage-bg)"
                    : isPicked
                      ? "var(--v2-rose-bg)"
                      : "var(--v2-paper)",
                color: "var(--v2-ink)",
              }}
            >
              <span className="mr-2 font-bold text-[var(--v2-muted)]">{"ABCD"[i]}</span>
              {opt}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <p className="mt-2.5 font-mono text-[11.5px] leading-relaxed" style={{ color: correct ? "var(--v2-sage)" : "var(--v2-amber)" }}>
          <strong>{correct ? "Correct — " : "Not quite — "}</strong>
          <span className="text-[var(--v2-ink-soft)]">{check.why}</span>
        </p>
      )}
    </div>
  );
}

/* =====================================================================
   V2 Secondary Views: Lifecycle, Glossary, Quiz, Ctrl+K Search
   ===================================================================== */

function V2Lifecycle({ learned, onOpen }: { learned: Set<string>; onOpen: (id: string, step?: number) => void }) {
  const [stage, setStage] = useState(0);
  const current = LIFECYCLE[stage] ?? LIFECYCLE[0]!;
  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <div>
        <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--v2-amber)]">End to end</div>
        <h1 className="mt-1 text-[28px] font-extrabold tracking-tight">One prompt&apos;s journey</h1>
        <p className="mt-1 text-[13.5px] text-[var(--v2-muted)]">Step through all 7 stages to light up where each AI concept fires.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {LIFECYCLE.map((s, i) => (
          <button
            key={s.title}
            type="button"
            onClick={() => setStage(i)}
            className={`v2-btn ${i === stage ? "v2-btn-primary" : ""}`}
          >
            {s.title}
          </button>
        ))}
      </div>

      <div className="v2-card p-5">
        <h2 className="text-[19px] font-extrabold">{current.title.replace(/^\d+ · /, "")}</h2>
        <p className="mt-2 max-w-3xl font-mono text-[13px] leading-relaxed text-[var(--v2-ink-soft)]">{current.body}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {current.topics.map((tid) => {
            const ct = TOPIC_MAP.get(tid);
            if (!ct) return null;
            return (
              <button key={tid} type="button" onClick={() => onOpen(tid, 0)} className="v2-btn-ghost">
                {learned.has(tid) ? "✓ " : ""}
                {ct.title} →
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#060c18] p-2">
        <FlowCanvas diagram={LIFECYCLE_FLOW} color="#22d3ee" activeStage={stage} compact />
      </div>
    </div>
  );
}

function V2Glossary({ learned, onOpen }: { learned: Set<string>; onOpen: (id: string, step?: number) => void }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const hits = TOPICS.filter((t) => !q || t.title.toLowerCase().includes(q) || t.tagline.toLowerCase().includes(q));
  const extras = GLOSSARY_EXTRA.filter((g) => !q || g.term.toLowerCase().includes(q) || g.def.toLowerCase().includes(q));
  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      <div>
        <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--v2-sky)]">Reference</div>
        <h1 className="mt-1 text-[28px] font-extrabold tracking-tight">Glossary &amp; search</h1>
      </div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Filter 29 lessons & terms — try “cache”, “latency”, “MoE”…"
        className="w-full max-w-xl rounded-xl border border-[var(--v2-border)] bg-[var(--v2-surface)] px-4 py-2.5 font-mono text-[13px] outline-none"
      />
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {hits.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onOpen(t.id, 0)}
            className="v2-card-soft flex items-start gap-3 p-3.5 text-left transition-colors hover:border-[var(--v2-border)]"
          >
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--v2-border)] bg-[var(--v2-surface-alt)] font-mono text-[10.5px] font-bold">
              {learned.has(t.id) ? "✓" : t.level === 5 ? "★" : t.num}
            </span>
            <span className="min-w-0">
              <span className="block text-[14px] font-bold">{t.title}</span>
              <span className="mt-0.5 block text-[12px] text-[var(--v2-muted)]">{t.tagline}</span>
            </span>
          </button>
        ))}
      </div>
      <h2 className="pt-2 text-[17px] font-extrabold">Supporting terms</h2>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {extras.map((g) => (
          <div key={g.term} className="v2-card-soft p-3.5">
            <div className="font-mono text-[12.5px] font-extrabold text-[var(--v2-sky)]">{g.term}</div>
            <div className="mt-1 text-[12.5px] leading-relaxed text-[var(--v2-ink-soft)]">{g.def}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function V2Quiz({
  best,
  attempts,
  onSave,
  onOpen,
  learned,
}: {
  best: number;
  attempts: number;
  onSave: (score: number) => void;
  onOpen: (id: string, step?: number) => void;
  learned: Set<string>;
}) {
  const [started, setStarted] = useState(false);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const topic = CORE[idx] ?? CORE[0]!;

  if (!started) {
    return (
      <div className="mx-auto max-w-xl py-10 text-center">
        <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--v2-amber)]">Self-assessment</div>
        <h1 className="mt-2 text-[32px] font-extrabold tracking-tight">The 20-point quiz</h1>
        <p className="mt-2 text-[14px] text-[var(--v2-muted)]">One question per core term, Easy to Most Difficult. No timer.</p>
        {attempts > 0 && (
          <p className="mt-3 font-mono text-[13px] font-bold text-[var(--v2-sage)]">
            Best score: {best}/20 · {attempts} attempt{attempts === 1 ? "" : "s"}
          </p>
        )}
        <button
          type="button"
          className="v2-btn v2-btn-primary mt-6 px-6 py-2.5 text-[14px]"
          onClick={() => {
            setStarted(true);
            setIdx(0);
            setPicked(null);
            setScore(0);
            setFinished(false);
          }}
        >
          Start quiz <IconArrowRight size={14} />
        </button>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="mx-auto max-w-xl py-10 text-center">
        <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--v2-muted)]">Your score</div>
        <div className="mt-2 font-mono text-[56px] font-black leading-none text-[var(--v2-sage)]">{score}/20</div>
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" className="v2-btn v2-btn-primary" onClick={() => { setIdx(0); setPicked(null); setScore(0); setFinished(false); }}>
            Retake quiz
          </button>
          <button type="button" className="v2-btn" onClick={() => onOpen("tokens", 0)}>
            Back to lessons
          </button>
        </div>
        <p className="mt-5 font-mono text-[12px] text-[var(--v2-muted)]">
          Learned so far: {learned.size}/29 lessons
        </p>
      </div>
    );
  }

  const correct = picked === topic.check.answer;
  return (
    <div className="mx-auto max-w-2xl py-6">
      <div className="mb-3 flex items-center justify-between font-mono text-[12px] text-[var(--v2-muted)]">
        <span>Question {idx + 1} / 20</span>
        <span>Score: {score}</span>
      </div>
      <div className="v2-card p-6">
        <div className="font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-[var(--v2-amber)]">{topic.title}</div>
        <h2 className="mt-2 text-[20px] font-extrabold leading-snug">{topic.check.q}</h2>
        <div className="mt-4 space-y-2">
          {topic.check.options.map((opt, i) => {
            const revealed = picked !== null;
            const isAnswer = i === topic.check.answer;
            const isPicked = picked === i;
            return (
              <button
                key={opt}
                type="button"
                disabled={revealed}
                onClick={() => {
                  setPicked(i);
                  if (i === topic.check.answer) setScore((s) => s + 1);
                }}
                className="w-full rounded-xl border px-4 py-3 text-left font-mono text-[12.5px] font-semibold transition-colors"
                style={{
                  borderColor: revealed && isAnswer ? "var(--v2-sage)" : isPicked ? "var(--v2-rose)" : "var(--v2-border-soft)",
                  background: revealed && isAnswer ? "var(--v2-sage-bg)" : isPicked ? "var(--v2-rose-bg)" : "var(--v2-paper)",
                }}
              >
                <span className="mr-2 font-bold text-[var(--v2-muted)]">{"ABCD"[i]}</span>
                {opt}
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <div className="mt-4">
            <p className="font-mono text-[12.5px]" style={{ color: correct ? "var(--v2-sage)" : "var(--v2-amber)" }}>
              <strong>{correct ? "Correct — " : "Not quite — "}</strong>
              <span className="text-[var(--v2-ink-soft)]">{topic.check.why}</span>
            </p>
            <button
              type="button"
              className="v2-btn v2-btn-primary mt-4"
              onClick={() => {
                if (idx + 1 >= CORE.length) {
                  onSave(score);
                  setFinished(true);
                } else {
                  setIdx(idx + 1);
                  setPicked(null);
                }
              }}
            >
              {idx + 1 >= CORE.length ? "Finish quiz" : "Next question"} <IconArrowRight size={13} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function V2SearchModal({
  learned,
  lastLesson,
  onClose,
  onOpen,
}: {
  learned: Set<string>;
  lastLesson: { id: string; step: number } | null;
  onClose: () => void;
  onOpen: (id: string, step?: number) => void;
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => inputRef.current?.focus(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const q = query.trim().toLowerCase();
  const hits = TOPICS.filter((t) => !q || t.title.toLowerCase().includes(q) || t.tagline.toLowerCase().includes(q)).slice(0, 10);
  const recent = !q && lastLesson ? TOPIC_MAP.get(lastLesson.id) : undefined;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/50 p-4 pt-[10vh] backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Search lessons"
      onClick={onClose}
    >
      <div className="v2-card w-full max-w-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-[var(--v2-border-soft)] px-4 py-3">
          <IconSearch size={15} className="text-[var(--v2-muted)]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any of 29 lessons…"
            className="w-full bg-transparent font-mono text-[13px] text-[var(--v2-ink)] outline-none placeholder:text-[var(--v2-muted)]"
          />
          <kbd className="rounded border border-[var(--v2-border-soft)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--v2-muted)]">ESC</kbd>
        </div>

        <div className="v2-scroll max-h-[55vh] overflow-y-auto p-2">
          {recent && lastLesson && (
            <button
              type="button"
              onClick={() => onOpen(recent.id, lastLesson.step)}
              className="mb-1.5 flex w-full items-center gap-3 rounded-xl border border-[var(--v2-amber)] bg-[var(--v2-amber-bg)] px-3 py-2.5 text-left"
            >
              <span className="font-mono text-[10px] font-black uppercase tracking-[0.08em] text-[var(--v2-amber)]">
                Resume
              </span>
              <span className="min-w-0 flex-1 truncate text-[13.5px] font-bold">{recent.title}</span>
              <span className="font-mono text-[10.5px] text-[var(--v2-muted)]">Step {lastLesson.step + 1}</span>
            </button>
          )}
          {hits.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onOpen(t.id, 0)}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-[var(--v2-surface-alt)]"
            >
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold"
                style={
                  learned.has(t.id)
                    ? { background: "var(--v2-sage)", color: "#fff" }
                    : { background: "var(--v2-surface-alt)", color: "var(--v2-muted)" }
                }
              >
                {learned.has(t.id) ? "✓" : t.num}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-bold">{t.title}</span>
                <span className="block truncate text-[11.5px] text-[var(--v2-muted)]">{t.tagline}</span>
              </span>
              <span className="font-mono text-[10px] text-[var(--v2-muted)]">L{t.level}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
