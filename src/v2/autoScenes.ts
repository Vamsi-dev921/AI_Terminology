import type { Topic } from "../data";
import { FLOW_DIAGRAMS } from "../flow";
import type { FlowNode, Tone } from "../flow/types";
import { FLAGSHIP_SCRIPTS } from "./scripts/flagship";
import type { IsoEntity, IsoKind, IsoLink, IsoTone, V2LessonScript, V2Step } from "./types";

function mapTone(t: Tone | undefined): IsoTone {
  switch (t) {
    case "amber":
      return "amber";
    case "emerald":
      return "sage";
    case "violet":
      return "lavender";
    case "rose":
      return "rose";
    case "cyan":
    case "sky":
    case "accent":
      return "sky";
    default:
      return "slate";
  }
}

function mapKind(k: FlowNode["kind"]): IsoKind {
  switch (k) {
    case "gpu":
      return "server";
    case "storage":
      return "db";
    case "decision":
      return "router";
    case "token":
    case "badge":
      return "token";
    case "metric":
      return "panel";
    default:
      return "slab";
  }
}

function shortenLabel(label: string, max = 18): string {
  const first = label.split("\n")[0]?.trim() ?? label;
  return first.length > max ? `${first.slice(0, max - 1)}…` : first;
}

/**
 * Generates a progressive 7-step isometric V2 lesson script for any topic
 * that doesn't yet have a hand-crafted flagship script. Reuses real prose
 * from `data.ts` and architecture topology from `FLOW_DIAGRAMS`.
 */
export function getV2Script(topic: Topic): V2LessonScript {
  const custom = FLAGSHIP_SCRIPTS[topic.id];
  if (custom) return custom;

  const flow = FLOW_DIAGRAMS[topic.id];
  const rawNodes = (flow?.nodes ?? []).filter((n) => n.label.trim().length > 0 && n.w > 20);

  // Pick up to 4 representative nodes left-to-right for crisp uncrowded isometric framing
  const sorted = [...rawNodes].sort((a, b) => a.x - b.x);
  const picked: FlowNode[] = [];
  if (sorted.length <= 4) {
    picked.push(...sorted);
  } else {
    const idxs = [0, Math.floor(sorted.length * 0.35), Math.floor(sorted.length * 0.7), sorted.length - 1];
    for (const i of idxs) {
      const candidate = sorted[i];
      if (candidate && !picked.some((p) => p.id === candidate.id)) picked.push(candidate);
    }
  }

  const slotPositions: Record<number, { x: number; y: number }[]> = {
    1: [{ x: 380, y: 225 }],
    2: [
      { x: 235, y: 225 },
      { x: 525, y: 225 },
    ],
    3: [
      { x: 165, y: 235 },
      { x: 380, y: 215 },
      { x: 595, y: 235 },
    ],
    4: [
      { x: 120, y: 245 },
      { x: 295, y: 220 },
      { x: 475, y: 220 },
      { x: 645, y: 245 },
    ],
  };
  const coords = slotPositions[picked.length] ?? slotPositions[3]!;

  const fullEntities: IsoEntity[] = picked.map((n, i) => {
    const pos = coords[i] ?? { x: 380, y: 225 };
    const kind = mapKind(n.kind);
    return {
      id: n.id,
      kind,
      x: pos.x,
      y: pos.y,
      tone: mapTone(n.tone),
      label: shortenLabel(n.label, 16),
      sub: n.sub ? shortenLabel(n.sub.replace(/\n/g, " "), 20) : undefined,
      pill: n.tag,
      util: kind === "server" ? 68 : undefined,
      lines: kind === "panel" ? [shortenLabel(n.label, 22), ...(n.sub ? [shortenLabel(n.sub, 22)] : [])] : undefined,
    };
  });

  const fullLinks: IsoLink[] = fullEntities.slice(0, -1).map((e, i) => {
    const next = fullEntities[i + 1]!;
    return {
      id: `${e.id}-${next.id}`,
      from: e.id,
      to: next.id,
      tone: next.tone,
      flow: true,
    };
  });

  const roleLabel = (e: IsoEntity) => {
    if (e.kind === "db") return "Memory / store";
    if (e.kind === "server") return "GPU compute";
    if (e.kind === "router") return "Decision / router";
    if (e.kind === "token") return "Data / block";
    return "Stage";
  };
  const legend = Array.from(
    new Map(fullEntities.map((e) => [roleLabel(e), { label: roleLabel(e), tone: e.tone }])).values(),
  );

  const reveal = (count: number, markNewIdx?: number) => {
    const ents = fullEntities.slice(0, Math.max(1, count)).map((e, i) => ({
      ...e,
      isNew: i === markNewIdx,
    }));
    const lks = fullLinks.slice(0, Math.max(0, ents.length - 1));
    return { ents, lks };
  };

  const s1 = reveal(Math.min(1, fullEntities.length), 0);
  const s2 = reveal(Math.min(2, fullEntities.length), 1);
  const s3 = reveal(fullEntities.length, fullEntities.length - 1);

  const steps: V2Step[] = [
    {
      title: topic.tagline,
      category: "PROBLEM",
      body: topic.explain[0] ?? topic.tagline,
      callout: {
        label: "ANALOGY",
        tone: "sky",
        text: topic.analogy,
      },
      diff: [
        { kind: "+", text: `Introduced ${s1.ents[0]?.label ?? topic.title}` },
      ],
      metrics: [
        { label: "LESSON", value: topic.level === 5 ? `Bonus ${topic.num}` : `#${topic.num}/20` },
        { label: "PARTS", value: `${s1.ents.length} / ${fullEntities.length}`, state: "changed" },
        { label: "EST. TIME", value: `~${topic.mins} min` },
      ],
      entities: s1.ents,
      links: s1.lks,
      legend: legend.slice(0, 2),
    },
    {
      title: "Building the flow",
      category: "CONCEPT",
      body: topic.explain[1] ?? topic.explain[0] ?? topic.tagline,
      diff: [
        { kind: "+", text: s2.ents[1] ? `Connected ${s2.ents[1].label}` : "Expanded system flow" },
        { kind: "~", text: "Animated request flow between stages" },
      ],
      metrics: [
        { label: "PARTS", value: `${s2.ents.length} / ${fullEntities.length}`, state: "changed" },
        { label: "FLOW", value: "active", state: "good" },
        { label: "LEVEL", value: topic.level === 5 ? "Bonus" : `L${topic.level}` },
      ],
      entities: s2.ents,
      links: s2.lks,
      legend,
    },
    {
      title: "The complete mechanism",
      category: "MECHANISM",
      body: "Here is the entire end-to-end picture with every stage wired together. Click the Blueprint button above anytime to inspect the full draw.io architecture diagram with node explanations.",
      callout: {
        label: "KEY IDEA",
        tone: "amber",
        text: topic.tagline,
      },
      diff: [
        { kind: "+", text: `All ${fullEntities.length} core components connected` },
      ],
      metrics: [
        { label: "PARTS", value: `${fullEntities.length} / ${fullEntities.length}`, state: "good" },
        { label: "MODE", value: "end-to-end", state: "good" },
        { label: "STEP", value: "3 / 7", state: "changed" },
      ],
      entities: s3.ents,
      links: s3.lks,
      legend,
    },
    {
      title: topic.exampleTitle,
      category: "NUMBERS",
      body: topic.example,
      callout: {
        label: "ANCHOR MATH",
        tone: "sage",
        text: `Keep this concrete number in mind and ${topic.title.toLowerCase()} clicks immediately.`,
      },
      diff: [
        { kind: "+", text: "Added anchor calculation card" },
      ],
      metrics: [
        { label: "ANCHOR", value: "concrete", state: "changed" },
        { label: "STEP", value: "4 / 7" },
      ],
      entities: [
        ...(s3.ents.slice(0, 2).map((e, i) => ({ ...e, x: i === 0 ? 185 : 375, y: 230 }))),
        {
          id: "num-panel",
          kind: "panel",
          x: 590,
          y: 215,
          tone: "sage",
          label: shortenLabel(topic.exampleTitle, 20),
          lines: [
            "Real production math",
            "applied to this term",
            "→ read example on right",
          ],
          isNew: true,
        },
      ],
      links: s3.ents.length >= 2 ? [{ id: "auto-l", from: s3.ents[0]!.id, to: s3.ents[1]!.id, tone: "sage", flow: true }] : [],
    },
    {
      title: "Why it matters · trade-offs",
      category: "TRADE-OFF",
      body: "Every serving optimization trades among latency, throughput, memory, and quality:",
      bullets: topic.tradeoffs,
      diff: [
        { kind: "~", text: "Highlighted real-world production constraints" },
      ],
      metrics: [
        { label: "TRADE-OFFS", value: `${topic.tradeoffs.length}`, state: "changed" },
        { label: "STEP", value: "5 / 7" },
      ],
      entities: [
        {
          id: "to-panel",
          kind: "panel",
          x: 380,
          y: 210,
          w: 1.45,
          tone: "amber",
          label: `${topic.title.toUpperCase()} TRADE-OFFS`,
          lines: topic.tradeoffs.slice(0, 3).map((t) => `• ${shortenLabel(t, 40)}`),
          isNew: true,
        },
      ],
      links: [],
    },
    {
      title: "Check yourself",
      category: "CHECK",
      body: `One quick question to lock in ${topic.title}.`,
      isCheck: true,
      diff: [{ kind: "~", text: "Check understanding before recap" }],
      metrics: [{ label: "STEP", value: "6 / 7", state: "changed" }],
      entities: s3.ents,
      links: s3.lks,
    },
    {
      title: `${topic.title}, compressed`,
      category: "RECAP",
      body: `${topic.tagline}. ${topic.analogy}`,
      isRecap: true,
      diff: [{ kind: "+", text: "Lesson marked learned" }],
      metrics: [{ label: "STATUS", value: "MASTERED", state: "good" }],
      entities: s3.ents,
      links: s3.lks,
      legend,
    },
  ];

  return {
    id: topic.id,
    objectives: [
      `Grasp the core idea: ${topic.tagline}`,
      `Work through ${topic.exampleTitle}`,
      "Identify key latency / memory / quality trade-offs",
    ],
    steps,
  };
}
