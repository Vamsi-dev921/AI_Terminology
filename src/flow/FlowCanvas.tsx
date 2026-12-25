import { useEffect, useId, useMemo, useState } from "react";
import type { AnchorSide, FlowDiagramDef, FlowEdge, FlowGroup, FlowNode, FlowVisual, Tone } from "./types";

const TONE_HEX: Record<Tone, string> = {
  accent: "#22d3ee",
  cyan: "#22d3ee",
  violet: "#a78bfa",
  amber: "#fbbf24",
  rose: "#fb7185",
  emerald: "#34d399",
  sky: "#38bdf8",
  muted: "#94a7c4",
};

function resolveTone(tone: Tone | undefined, accent: string): string {
  if (!tone || tone === "accent") return accent;
  return TONE_HEX[tone];
}

function getAnchor(node: FlowNode, side: AnchorSide, offset = 0): [number, number] {
  const cx = node.x + node.w / 2;
  const cy = node.y + node.h / 2;
  switch (side) {
    case "top":
      return [cx + node.w * offset, node.y];
    case "bottom":
      return [cx + node.w * offset, node.y + node.h];
    case "left":
      return [node.x, cy + node.h * offset];
    case "right":
      return [node.x + node.w, cy + node.h * offset];
  }
}

function autoSides(from: FlowNode, to: FlowNode): [AnchorSide, AnchorSide] {
  const fcx = from.x + from.w / 2;
  const fcy = from.y + from.h / 2;
  const tcx = to.x + to.w / 2;
  const tcy = to.y + to.h / 2;
  const dx = tcx - fcx;
  const dy = tcy - fcy;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? ["right", "left"] : ["left", "right"];
  }
  return dy >= 0 ? ["bottom", "top"] : ["top", "bottom"];
}

function roundedOrthPath(pts: [number, number][], r = 10): string {
  if (pts.length < 2) return "";
  if (pts.length === 2) {
    return `M ${pts[0]![0]} ${pts[0]![1]} L ${pts[1]![0]} ${pts[1]![1]}`;
  }
  let d = `M ${pts[0]![0]} ${pts[0]![1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p0 = pts[i - 1]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const dx1 = p1[0] - p0[0];
    const dy1 = p1[1] - p0[1];
    const dx2 = p2[0] - p1[0];
    const dy2 = p2[1] - p1[1];
    const l1 = Math.hypot(dx1, dy1);
    const l2 = Math.hypot(dx2, dy2);
    if (l1 < 1 || l2 < 1) {
      d += ` L ${p1[0]} ${p1[1]}`;
      continue;
    }
    const rr = Math.min(r, l1 / 2, l2 / 2);
    const ax = p1[0] - (dx1 / l1) * rr;
    const ay = p1[1] - (dy1 / l1) * rr;
    const bx = p1[0] + (dx2 / l2) * rr;
    const by = p1[1] + (dy2 / l2) * rr;
    d += ` L ${ax} ${ay} Q ${p1[0]} ${p1[1]} ${bx} ${by}`;
  }
  const last = pts[pts.length - 1]!;
  d += ` L ${last[0]} ${last[1]}`;
  return d;
}

function buildEdgePath(
  edge: FlowEdge,
  nodeMap: Map<string, FlowNode>,
): { d: string; labelPt: [number, number] } | null {
  const from = nodeMap.get(edge.from);
  const to = nodeMap.get(edge.to);
  if (!from || !to) return null;

  const [autoF, autoT] = autoSides(from, to);
  const fSide = edge.fromSide ?? autoF;
  const tSide = edge.toSide ?? autoT;
  const p1 = getAnchor(from, fSide, edge.fromOffset ?? 0);
  const p2 = getAnchor(to, tSide, edge.toOffset ?? 0);

  if (edge.via && edge.via.length > 0) {
    const pts: [number, number][] = [p1, ...edge.via, p2];
    const d = edge.route === "curve" ? smoothCurve(pts) : roundedOrthPath(pts, 10);
    const midIdx = Math.floor(pts.length / 2);
    const a = pts[Math.max(0, midIdx - 1)]!;
    const b = pts[midIdx]!;
    const labelPt: [number, number] = edge.labelAt ?? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    return { d, labelPt };
  }

  const route = edge.route ?? (Math.abs(p1[0] - p2[0]) < 2 || Math.abs(p1[1] - p2[1]) < 2 ? "straight" : "elbow");

  if (route === "straight") {
    return {
      d: `M ${p1[0]} ${p1[1]} L ${p2[0]} ${p2[1]}`,
      labelPt: edge.labelAt ?? [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2],
    };
  }

  if (route === "curve") {
    const horiz = fSide === "left" || fSide === "right";
    const dist = Math.max(36, Math.min(110, (horiz ? Math.abs(p2[0] - p1[0]) : Math.abs(p2[1] - p1[1])) * 0.55));
    const c1: [number, number] =
      fSide === "right"
        ? [p1[0] + dist, p1[1]]
        : fSide === "left"
          ? [p1[0] - dist, p1[1]]
          : fSide === "bottom"
            ? [p1[0], p1[1] + dist]
            : [p1[0], p1[1] - dist];
    const c2: [number, number] =
      tSide === "left"
        ? [p2[0] - dist, p2[1]]
        : tSide === "right"
          ? [p2[0] + dist, p2[1]]
          : tSide === "top"
            ? [p2[0], p2[1] - dist]
            : [p2[0], p2[1] + dist];
    const d = `M ${p1[0]} ${p1[1]} C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${p2[0]} ${p2[1]}`;
    // cubic midpoint at t=0.5
    const mx = 0.125 * p1[0] + 0.375 * c1[0] + 0.375 * c2[0] + 0.125 * p2[0];
    const my = 0.125 * p1[1] + 0.375 * c1[1] + 0.375 * c2[1] + 0.125 * p2[1];
    return { d, labelPt: edge.labelAt ?? [mx, my] };
  }

  // Orthogonal elbow
  const fHoriz = fSide === "left" || fSide === "right";
  const tHoriz = tSide === "left" || tSide === "right";
  let pts: [number, number][];
  if (fHoriz && tHoriz) {
    const mx = (p1[0] + p2[0]) / 2;
    pts = [p1, [mx, p1[1]], [mx, p2[1]], p2];
  } else if (!fHoriz && !tHoriz) {
    const my = (p1[1] + p2[1]) / 2;
    pts = [p1, [p1[0], my], [p2[0], my], p2];
  } else if (fHoriz) {
    pts = [p1, [p2[0], p1[1]], p2];
  } else {
    pts = [p1, [p1[0], p2[1]], p2];
  }
  const midA = pts[Math.floor((pts.length - 1) / 2)]!;
  const midB = pts[Math.floor((pts.length - 1) / 2) + 1]!;
  return {
    d: roundedOrthPath(pts, 10),
    labelPt: edge.labelAt ?? [(midA[0] + midB[0]) / 2, (midA[1] + midB[1]) / 2],
  };
}

function smoothCurve(pts: [number, number][]): string {
  if (pts.length < 2) return "";
  let d = `M ${pts[0]![0]} ${pts[0]![1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i]!;
    const next = pts[i + 1]!;
    const mx = (p[0] + next[0]) / 2;
    const my = (p[1] + next[1]) / 2;
    d += ` Q ${p[0]} ${p[1]} ${mx} ${my}`;
  }
  const last = pts[pts.length - 1]!;
  d += ` L ${last[0]} ${last[1]}`;
  return d;
}

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function splitLines(text: string): string[] {
  return text.split("\n");
}

function kindBadgeLabel(kind: FlowNode["kind"]): string {
  switch (kind) {
    case "decision":
      return "DECISION";
    case "storage":
      return "MEMORY / STORE";
    case "gpu":
      return "COMPUTE / GPU";
    case "io":
      return "INPUT / OUTPUT";
    case "user":
      return "USER / CLIENT";
    case "token":
      return "TOKEN / BLOCK";
    case "metric":
      return "METRIC";
    case "start":
      return "START";
    case "end":
      return "OUTPUT";
    case "badge":
      return "NOTE";
    default:
      return "PROCESS";
  }
}

function NodeShape({
  node,
  color,
  selected,
  dimmed,
  onEnter,
  onLeave,
  onClick,
}: {
  node: FlowNode;
  color: string;
  selected: boolean;
  dimmed: boolean;
  onEnter: () => void;
  onLeave: () => void;
  onClick: () => void;
}) {
  const { x, y, w, h, kind } = node;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const lines = splitLines(node.label);
  const subLines = node.sub ? splitLines(node.sub) : [];
  const mainSize = node.fontSize ?? (kind === "badge" ? 10.5 : kind === "decision" ? 11.5 : 12.5);
  const hasSub = subLines.length > 0;
  const textStartY = hasSub
    ? cy - ((lines.length + subLines.length - 1) * 7.2) / 2 - (kind === "storage" ? -4 : 1)
    : cy - ((lines.length - 1) * 14) / 2 + (kind === "storage" ? 5 : 0);

  const stroke = selected ? "#ffffff" : color;
  const strokeW = selected ? 2.2 : kind === "badge" ? 1.1 : 1.5;
  const dash = node.dashed ? "5 4" : undefined;
  const fillBg =
    kind === "badge"
      ? `${color}1f`
      : kind === "metric"
        ? "#081224"
        : kind === "decision"
          ? "#0c1428"
          : "#0c1528";

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${node.label.replace(/\n/g, " ")}${node.sub ? ` — ${node.sub.replace(/\n/g, " ")}` : ""}: ${node.explain}`}
      className="flow-node"
      style={{
        opacity: dimmed ? 0.34 : 1,
        transition: "opacity 180ms ease, filter 180ms ease",
        cursor: "pointer",
        outline: "none",
        filter: selected ? `drop-shadow(0 0 10px ${color}99)` : undefined,
      }}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
    >
      {/* Top micro tag pill above node */}
      {node.tag && (
        <g transform={`translate(${cx}, ${y - 7})`} pointerEvents="none">
          <rect
            x={-Math.max(24, node.tag.length * 3.5 + 8)}
            y={-8}
            width={Math.max(48, node.tag.length * 7 + 16)}
            height={15}
            rx={7.5}
            fill="#070d1b"
            stroke={`${color}88`}
            strokeWidth={1}
          />
          <text
            y={2.5}
            textAnchor="middle"
            fontSize={8.5}
            fontWeight={800}
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            letterSpacing="0.08em"
            fill={color}
          >
            {node.tag}
          </text>
        </g>
      )}

      {/* Draw.io geometry by kind */}
      {kind === "decision" && (
        <polygon
          points={`${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}`}
          fill={fillBg}
          stroke={stroke}
          strokeWidth={strokeW}
          strokeDasharray={dash}
        />
      )}
      {kind === "decision" && (
        <polygon
          points={`${cx},${y + 5} ${x + w - 8},${cy} ${cx},${y + h - 5} ${x + 8},${cy}`}
          fill={`${color}18`}
          stroke="none"
          pointerEvents="none"
        />
      )}

      {kind === "storage" && (
        <g>
          {/* Cylinder body */}
          <path
            d={`M ${x} ${y + 10} A ${w / 2} 10 0 0 1 ${x + w} ${y + 10} L ${x + w} ${y + h - 10} A ${w / 2} 10 0 0 1 ${x} ${y + h - 10} Z`}
            fill={fillBg}
            stroke={stroke}
            strokeWidth={strokeW}
            strokeDasharray={dash}
          />
          <path
            d={`M ${x} ${y + 10} A ${w / 2} 10 0 0 1 ${x + w} ${y + 10} L ${x + w} ${y + h - 10} A ${w / 2} 10 0 0 1 ${x} ${y + h - 10} Z`}
            fill={`${color}14`}
            stroke="none"
            pointerEvents="none"
          />
          {/* Top ellipse */}
          <ellipse cx={cx} cy={y + 10} rx={w / 2} ry={9.5} fill={`${color}26`} stroke={stroke} strokeWidth={strokeW} />
          {/* subtle secondary disk ring */}
          <path
            d={`M ${x + 4} ${y + h - 22} A ${w / 2 - 4} 6 0 0 0 ${x + w - 4} ${y + h - 22}`}
            fill="none"
            stroke={`${color}45`}
            strokeWidth={1}
            pointerEvents="none"
          />
        </g>
      )}

      {kind === "io" && (
        <polygon
          points={`${x + 14},${y} ${x + w},${y} ${x + w - 14},${y + h} ${x},${y + h}`}
          fill={fillBg}
          stroke={stroke}
          strokeWidth={strokeW}
          strokeDasharray={dash}
        />
      )}
      {kind === "io" && (
        <polygon
          points={`${x + 14},${y} ${x + w},${y} ${x + w - 14},${y + h} ${x},${y + h}`}
          fill={`${color}16`}
          stroke="none"
          pointerEvents="none"
        />
      )}

      {(kind === "start" || kind === "end") && (
        <g>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            rx={h / 2}
            fill={kind === "end" ? `${color}24` : fillBg}
            stroke={stroke}
            strokeWidth={selected ? 2.4 : kind === "end" ? 2 : 1.5}
          />
          {kind === "end" && (
            <rect
              x={x + 4}
              y={y + 4}
              width={w - 8}
              height={h - 8}
              rx={(h - 8) / 2}
              fill="none"
              stroke={`${color}55`}
              strokeWidth={1}
              pointerEvents="none"
            />
          )}
        </g>
      )}

      {kind === "user" && (
        <g>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            rx={14}
            fill={fillBg}
            stroke={stroke}
            strokeWidth={strokeW}
          />
          <rect x={x} y={y} width={w} height={h} rx={14} fill={`${color}14`} stroke="none" pointerEvents="none" />
          {/* tiny user icon on left edge if node wide enough */}
          {w >= 134 && (
            <g transform={`translate(${x + 12}, ${cy - 7})`} pointerEvents="none" opacity={0.85}>
              <circle cx={6} cy={4} r={3.5} fill={color} />
              <path d="M 0 14 C 0 9.5, 12 9.5, 12 14" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
            </g>
          )}
        </g>
      )}

      {kind === "gpu" && (
        <g>
          {/* Side hardware pins */}
          {[0.25, 0.5, 0.75].map((t) => (
            <g key={t} pointerEvents="none">
              <line x1={x - 5} y1={y + h * t} x2={x} y2={y + h * t} stroke={`${color}88`} strokeWidth={2} strokeLinecap="round" />
              <line x1={x + w} y1={y + h * t} x2={x + w + 5} y2={y + h * t} stroke={`${color}88`} strokeWidth={2} strokeLinecap="round" />
            </g>
          ))}
          <rect x={x} y={y} width={w} height={h} rx={10} fill={fillBg} stroke={stroke} strokeWidth={strokeW} strokeDasharray={dash} />
          <rect x={x} y={y} width={w} height={h} rx={10} fill={`${color}14`} stroke="none" pointerEvents="none" />
          {/* Top thin accent bar */}
          <rect x={x + 6} y={y + 4} width={w - 12} height={3.5} rx={1.75} fill={color} opacity={0.75} pointerEvents="none" />
          {/* Tiny core dots at bottom-right */}
          {w >= 76 && h >= 44 && (
            <g transform={`translate(${x + w - 22}, ${y + h - 10})`} pointerEvents="none" opacity={0.55}>
              {[0, 6, 12].map((dx) => (
                <rect key={dx} x={dx} y={0} width={3.5} height={3.5} rx={1} fill={color} />
              ))}
            </g>
          )}
        </g>
      )}

      {kind === "process" && (
        <g>
          <rect x={x} y={y} width={w} height={h} rx={11} fill={fillBg} stroke={stroke} strokeWidth={strokeW} strokeDasharray={dash} />
          <rect x={x} y={y} width={w} height={h} rx={11} fill={`${color}12`} stroke="none" pointerEvents="none" />
          <rect x={x + 8} y={y + 1} width={Math.max(16, w - 16)} height={3} rx={1.5} fill={color} opacity={0.7} pointerEvents="none" />
        </g>
      )}

      {kind === "token" && (
        <g>
          <rect x={x} y={y} width={w} height={h} rx={7} fill={`${color}22`} stroke={stroke} strokeWidth={strokeW} strokeDasharray={dash} />
          <line x1={x + 5} y1={y + 2} x2={x + w - 5} y2={y + 2} stroke="rgba(255,255,255,0.2)" strokeWidth={1} pointerEvents="none" />
        </g>
      )}

      {kind === "metric" && (
        <g>
          <rect x={x} y={y} width={w} height={h} rx={10} fill={fillBg} stroke={stroke} strokeWidth={strokeW} />
          <rect x={x} y={y} width={4} height={h} rx={2} fill={color} pointerEvents="none" />
        </g>
      )}

      {kind === "badge" && (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={node.label ? h / 2 : 10}
          fill={node.label ? fillBg : "transparent"}
          stroke={node.label ? `${color}aa` : selected ? "#ffffff" : `${color}88`}
          strokeWidth={node.label ? strokeW : selected ? 2.2 : 1.2}
          strokeDasharray={dash}
        />
      )}

      {/* Label text */}
      <g pointerEvents="none">
        {lines.map((line, i) => (
          <text
            key={i}
            x={cx + (kind === "user" && w >= 134 ? 10 : 0)}
            y={textStartY + i * (mainSize + 2.5)}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={mainSize}
            fontWeight={kind === "metric" ? 800 : 700}
            fontFamily={
              kind === "metric" || kind === "token" || kind === "badge"
                ? "ui-monospace, SFMono-Regular, Menlo, monospace"
                : '"Avenir Next", "Segoe UI", system-ui, sans-serif'
            }
            fill={kind === "badge" ? color : "#f1f6ff"}
          >
            {line}
          </text>
        ))}
        {subLines.map((line, i) => (
          <text
            key={i}
            x={cx + (kind === "user" && w >= 134 ? 10 : 0)}
            y={textStartY + lines.length * (mainSize + 2.5) + 1 + i * 12.5}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={10.2}
            fontWeight={500}
            fontFamily='"Avenir Next", "Segoe UI", system-ui, sans-serif'
            fill="#9fb2cf"
          >
            {line}
          </text>
        ))}
      </g>
    </g>
  );
}

function GroupBox({ group, accent }: { group: FlowGroup; accent: string }) {
  const color = resolveTone(group.tone, accent);
  const bg =
    group.style === "bad"
      ? "rgba(251,113,133,0.045)"
      : group.style === "good"
        ? "rgba(52,211,153,0.045)"
        : group.style === "warn"
          ? "rgba(251,191,36,0.045)"
          : group.style === "lane"
            ? "rgba(148,167,196,0.035)"
            : `${color}0a`;
  const stroke =
    group.style === "bad"
      ? "rgba(251,113,133,0.34)"
      : group.style === "good"
        ? "rgba(52,211,153,0.34)"
        : group.style === "warn"
          ? "rgba(251,191,36,0.32)"
          : `${color}42`;

  return (
    <g pointerEvents="none">
      <rect
        x={group.x}
        y={group.y}
        width={group.w}
        height={group.h}
        rx={14}
        fill={bg}
        stroke={stroke}
        strokeWidth={1.2}
        strokeDasharray={group.style === "lane" ? "none" : "6 4"}
      />
      <text
        x={group.x + 12}
        y={group.y + 16}
        fontSize={10}
        fontWeight={800}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        letterSpacing="0.12em"
        fill={group.style === "bad" ? "#fb7185" : group.style === "good" ? "#34d399" : group.style === "warn" ? "#fbbf24" : color}
      >
        {group.label.toUpperCase()}
      </text>
      {group.sub && (
        <text
          x={group.x + group.w - 12}
          y={group.y + 16}
          textAnchor="end"
          fontSize={9.5}
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          fill="#8094b4"
        >
          {group.sub}
        </text>
      )}
    </g>
  );
}

function VisualPrimitive({ v, accent }: { v: FlowVisual; accent: string }) {
  const toneColor = (t: Tone | "dim" | "white" | undefined) => {
    if (!t) return accent;
    if (t === "dim") return "#8da2c2";
    if (t === "white") return "#e8f1ff";
    return resolveTone(t, accent);
  };

  switch (v.type) {
    case "rect":
      return (
        <rect
          x={v.x}
          y={v.y}
          width={v.w}
          height={v.h}
          rx={v.rx ?? 6}
          fill={v.fill ?? "rgba(148,167,196,0.08)"}
          stroke={v.stroke ?? "rgba(148,167,196,0.22)"}
          strokeWidth={1.1}
          strokeDasharray={v.dashed ? "4 3" : undefined}
          opacity={v.opacity ?? 1}
          pointerEvents="none"
        />
      );
    case "text":
      return (
        <text
          x={v.x}
          y={v.y}
          textAnchor={v.align ?? "start"}
          dominantBaseline="central"
          fontSize={v.size ?? 11}
          fontWeight={v.weight ?? 600}
          fontFamily={v.mono ? "ui-monospace, SFMono-Regular, Menlo, monospace" : '"Avenir Next", "Segoe UI", system-ui, sans-serif'}
          fill={toneColor(v.tone)}
          opacity={v.opacity ?? 1}
          pointerEvents="none"
        >
          {v.text}
        </text>
      );
    case "line":
      return (
        <line
          x1={v.x1}
          y1={v.y1}
          x2={v.x2}
          y2={v.y2}
          stroke={toneColor(v.tone)}
          strokeWidth={v.width ?? 1.2}
          strokeDasharray={v.dashed ? "5 4" : undefined}
          opacity={v.opacity ?? 0.6}
          pointerEvents="none"
        />
      );
    case "bracket": {
      const h = v.height ?? 10;
      const dir = v.flip ? -1 : 1;
      const c = toneColor(v.tone);
      const mid = (v.x1 + v.x2) / 2;
      return (
        <g pointerEvents="none">
          <path
            d={`M ${v.x1} ${v.y - dir * h} L ${v.x1} ${v.y} L ${v.x2} ${v.y} L ${v.x2} ${v.y - dir * h}`}
            fill="none"
            stroke={c}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x={mid - Math.max(24, v.label.length * 3.4 + 8)}
            y={v.y + (v.flip ? -22 : 4)}
            width={Math.max(48, v.label.length * 6.8 + 16)}
            height={17}
            rx={8.5}
            fill="#070d1b"
            stroke={`${c}66`}
            strokeWidth={1}
          />
          <text
            x={mid}
            y={v.y + (v.flip ? -13 : 13)}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={9.5}
            fontWeight={800}
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fill={c}
          >
            {v.label}
          </text>
        </g>
      );
    }
    case "bar": {
      const c = toneColor(v.tone);
      const fillW = Math.max(2, (Math.max(0, Math.min(100, v.pct)) / 100) * v.w);
      return (
        <g pointerEvents="none">
          {v.label && (
            <text x={v.x} y={v.y - 6} fontSize={10} fontWeight={600} fill="#9fb2cf">
              {v.label}
            </text>
          )}
          {v.value && (
            <text
              x={v.x + v.w}
              y={v.y - 6}
              textAnchor="end"
              fontSize={10}
              fontWeight={700}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill={c}
            >
              {v.value}
            </text>
          )}
          <rect x={v.x} y={v.y} width={v.w} height={v.h} rx={v.h / 2} fill="rgba(148,167,196,0.14)" />
          <rect x={v.x} y={v.y} width={fillW} height={v.h} rx={v.h / 2} fill={c} />
        </g>
      );
    }
    case "cells": {
      const gap = v.gap ?? 3;
      return (
        <g pointerEvents="none">
          {v.colLabels?.map((cl, c) => (
            <text
              key={`cl-${c}`}
              x={v.x + c * (v.cellW + gap) + v.cellW / 2}
              y={v.y - 7}
              textAnchor="middle"
              fontSize={9}
              fontWeight={700}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill="#8094b4"
            >
              {cl}
            </text>
          ))}
          {v.rowLabels?.map((rl, r) => (
            <text
              key={`rl-${r}`}
              x={v.x - 6}
              y={v.y + r * (v.cellH + gap) + v.cellH / 2}
              textAnchor="end"
              dominantBaseline="central"
              fontSize={9.5}
              fontWeight={700}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill="#9fb2cf"
            >
              {rl}
            </text>
          ))}
          {Array.from({ length: v.rows }).map((_, r) =>
            Array.from({ length: v.cols }).map((__, c) => {
              const idx = r * v.cols + c;
              const cell = v.data[idx];
              const cx = v.x + c * (v.cellW + gap);
              const cy = v.y + r * (v.cellH + gap);
              const isEmpty = !cell || cell === "empty";
              const isIdle = cell === "idle";
              const fill = isEmpty
                ? "rgba(148,167,196,0.06)"
                : isIdle
                  ? "rgba(251,113,133,0.12)"
                  : `${toneColor(cell)}3a`;
              const stroke = isEmpty
                ? "rgba(148,167,196,0.16)"
                : isIdle
                  ? "rgba(251,113,133,0.55)"
                  : toneColor(cell);
              const lbl = v.labels?.[idx];
              return (
                <g key={`${r}-${c}`}>
                  <rect
                    x={cx}
                    y={cy}
                    width={v.cellW}
                    height={v.cellH}
                    rx={4}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={1}
                    strokeDasharray={isIdle ? "3 2" : undefined}
                  />
                  {lbl && (
                    <text
                      x={cx + v.cellW / 2}
                      y={cy + v.cellH / 2}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={9}
                      fontWeight={700}
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      fill={isIdle ? "#fb7185" : "#eef4ff"}
                    >
                      {lbl}
                    </text>
                  )}
                </g>
              );
            }),
          )}
        </g>
      );
    }
    case "dots": {
      const cFill = toneColor(v.tone);
      const cEmpty = v.emptyTone ? toneColor(v.emptyTone) : "rgba(148,167,196,0.18)";
      const cellW = v.w / v.cols;
      const cellH = v.h / v.rows;
      const r = Math.min(cellW, cellH) * 0.3;
      return (
        <g pointerEvents="none">
          {Array.from({ length: v.rows * v.cols }).map((_, i) => {
            const row = Math.floor(i / v.cols);
            const col = i % v.cols;
            return (
              <circle
                key={i}
                cx={v.x + col * cellW + cellW / 2}
                cy={v.y + row * cellH + cellH / 2}
                r={r}
                fill={i < v.filled ? cFill : cEmpty}
                opacity={i < v.filled ? 0.92 : 0.45}
              />
            );
          })}
        </g>
      );
    }
    case "noise": {
      const rand = seededRandom(v.seed);
      const c = toneColor(v.tone);
      const count = 42;
      return (
        <g pointerEvents="none">
          <rect x={v.x} y={v.y} width={v.w} height={v.h} rx={8} fill="#081020" stroke={`${c}66`} strokeWidth={1.2} />
          {/* Emerging clean landscape/star shape underneath noise */}
          <g opacity={Math.max(0.05, 1 - v.level)}>
            <circle cx={v.x + v.w * 0.72} cy={v.y + v.h * 0.3} r={v.h * 0.14} fill="#fbbf24" />
            <path
              d={`M ${v.x + 6} ${v.y + v.h - 6} L ${v.x + v.w * 0.36} ${v.y + v.h * 0.38} L ${v.x + v.w * 0.62} ${v.y + v.h * 0.66} L ${v.x + v.w * 0.8} ${v.y + v.h * 0.48} L ${v.x + v.w - 6} ${v.y + v.h - 6} Z`}
              fill={c}
            />
          </g>
          {/* Random noise flecks proportional to level */}
          {Array.from({ length: Math.round(count * v.level) }).map((_, i) => {
            const nx = v.x + 5 + rand() * (v.w - 14);
            const ny = v.y + 5 + rand() * (v.h - 14);
            const palette = ["#e8f1ff", "#94a7c4", c, "#a78bfa", "#fb7185"];
            const fill = palette[Math.floor(rand() * palette.length)]!;
            return <rect key={i} x={nx} y={ny} width={4.5} height={4.5} rx={1} fill={fill} opacity={0.45 + v.level * 0.45} />;
          })}
        </g>
      );
    }
  }
}

export function FlowCanvas({
  diagram,
  color,
  activeStage,
  compact = false,
}: {
  diagram: FlowDiagramDef;
  color: string;
  activeStage?: number;
  compact?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const [animating, setAnimating] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  // Reset selected node whenever diagram changes
  useEffect(() => {
    setSelectedId(null);
    setHoveredId(null);
  }, [diagram.title]);

  // Close expand modal with Escape
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  const nodeMap = useMemo(() => new Map(diagram.nodes.map((n) => [n.id, n])), [diagram.nodes]);
  const focusId = hoveredId ?? selectedId;
  const focusNode = focusId ? nodeMap.get(focusId) : undefined;

  const related = useMemo(() => {
    if (!focusId) return null;
    const nodeIds = new Set<string>([focusId]);
    const edgeIdx = new Set<number>();
    diagram.edges.forEach((e, i) => {
      if (e.from === focusId || e.to === focusId) {
        nodeIds.add(e.from);
        nodeIds.add(e.to);
        edgeIdx.add(i);
      }
    });
    return { nodeIds, edgeIdx };
  }, [focusId, diagram.edges]);

  const isFlowLive = animating && !reducedMotion;

  // Unique marker colors used in this diagram
  const markerColors = useMemo(() => {
    const set = new Set<string>([color]);
    for (const e of diagram.edges) set.add(resolveTone(e.tone, color));
    return [...set];
  }, [diagram.edges, color]);

  const renderSvg = (inModal: boolean) => (
    <svg
      viewBox={`0 0 ${diagram.width} ${diagram.height}`}
      className="block w-full select-none"
      style={{ maxHeight: inModal ? "74vh" : compact ? "380px" : "430px", height: "auto" }}
      role="img"
      aria-label={`${diagram.title}: ${diagram.subtitle}`}
      onClick={() => setSelectedId(null)}
    >
      <defs>
        <pattern id={`dotgrid-${uid}-${inModal ? "m" : "i"}`} width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.05" fill="rgba(148,167,196,0.14)" />
        </pattern>
        {markerColors.map((hex) => {
          const mid = `${uid}-${inModal ? "m" : "i"}-${hex.replace("#", "")}`;
          return (
            <g key={mid}>
              <marker id={`arr-${mid}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                <path d="M 0 1.2 L 9.2 5 L 0 8.8 L 2.2 5 z" fill={hex} />
              </marker>
            </g>
          );
        })}
      </defs>

      {/* Draw.io dotted canvas */}
      <rect
        x={0}
        y={0}
        width={diagram.width}
        height={diagram.height}
        rx={12}
        fill={`url(#dotgrid-${uid}-${inModal ? "m" : "i"})`}
      />

      {/* Zone / swimlane groups */}
      {diagram.groups?.map((g, i) => (
        <GroupBox key={i} group={g} accent={color} />
      ))}

      {/* Custom architectural visuals (grids, bars, brackets, noise) */}
      {diagram.visuals?.map((v, i) => (
        <VisualPrimitive key={i} v={v} accent={color} />
      ))}

      {/* Edges (lines + animated flow dots) */}
      {diagram.edges.map((edge, i) => {
        const built = buildEdgePath(edge, nodeMap);
        if (!built) return null;
        const hex = resolveTone(edge.tone, color);
        const mid = `${uid}-${inModal ? "m" : "i"}-${hex.replace("#", "")}`;
        const edgeFocused = related ? related.edgeIdx.has(i) : activeStage !== undefined ? edge.stage === activeStage : true;
        const edgeDim = related ? !edgeFocused : activeStage !== undefined && edge.stage !== undefined && edge.stage !== activeStage;
        const sw = edgeFocused && (related || activeStage !== undefined) ? 2.4 : edge.emphasis === "strong" ? 2.2 : edge.emphasis === "muted" ? 1.2 : 1.7;
        const showFlow = isFlowLive && edge.flow !== false && !edgeDim;
        const dur = `${(edgeFocused && related ? 1.5 : 2.5) / (edge.speed ?? 1)}s`;
        const arrowEnd = edge.arrow === false ? undefined : `url(#arr-${mid})`;
        const arrowStart = edge.both ? `url(#arr-${mid})` : undefined;
        const pathId = `ep-${uid}-${inModal ? "m" : "i"}-${i}`;

        return (
          <g
            key={i}
            style={{
              opacity: edgeDim ? 0.22 : 1,
              transition: "opacity 180ms ease",
            }}
          >
            {/* subtle halo behind strong/focused edges */}
            {(edgeFocused && related) || edge.emphasis === "strong" ? (
              <path d={built.d} fill="none" stroke={hex} strokeWidth={sw + 4} opacity={0.14} strokeLinecap="round" strokeLinejoin="round" />
            ) : null}

            <path
              id={pathId}
              d={built.d}
              fill="none"
              stroke={hex}
              strokeWidth={sw}
              strokeDasharray={edge.dashed ? "5 4" : showFlow ? "7 5" : undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
              markerEnd={arrowEnd}
              markerStart={arrowStart}
              className={showFlow ? "flow-edge-active" : undefined}
            />

            {/* Traveling glowing pulse dot */}
            {showFlow && (
              <circle r={edge.emphasis === "strong" || (edgeFocused && related) ? 3.8 : 3.1} fill="#ffffff" style={{ filter: `drop-shadow(0 0 5px ${hex})` }}>
                <animateMotion dur={dur} repeatCount="indefinite" path={built.d} />
              </circle>
            )}
          </g>
        );
      })}

      {/* Nodes */}
      {diagram.nodes.map((node) => {
        const hex = resolveTone(node.tone, color);
        const isStageActive = activeStage !== undefined && node.stage === activeStage;
        const isSelected = focusId === node.id || isStageActive;
        const dimmed = related
          ? !related.nodeIds.has(node.id)
          : activeStage !== undefined && node.stage !== undefined && node.stage !== activeStage;
        return (
          <NodeShape
            key={node.id}
            node={node}
            color={hex}
            selected={isSelected}
            dimmed={dimmed}
            onEnter={() => setHoveredId(node.id)}
            onLeave={() => setHoveredId((prev) => (prev === node.id ? null : prev))}
            onClick={() => setSelectedId((prev) => (prev === node.id ? null : node.id))}
          />
        );
      })}

      {/* Edge label pills rendered on top layer so no node ever clips them */}
      {diagram.edges.map((edge, i) => {
        if (!edge.label) return null;
        const built = buildEdgePath(edge, nodeMap);
        if (!built) return null;
        const hex = resolveTone(edge.tone, color);
        const edgeFocused = related ? related.edgeIdx.has(i) : activeStage !== undefined ? edge.stage === activeStage : true;
        const edgeDim = related ? !edgeFocused : activeStage !== undefined && edge.stage !== undefined && edge.stage !== activeStage;
        const pillW = Math.max(34, edge.label.length * 6.5 + 14);
        return (
          <g
            key={`lbl-${i}`}
            transform={`translate(${built.labelPt[0]}, ${built.labelPt[1]})`}
            pointerEvents="none"
            style={{ opacity: edgeDim ? 0.2 : 1, transition: "opacity 180ms ease" }}
          >
            <rect
              x={-pillW / 2}
              y={-9.5}
              width={pillW}
              height={19}
              rx={9.5}
              fill="#070d1b"
              stroke={`${hex}88`}
              strokeWidth={1}
            />
            <text
              y={0.5}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={9.6}
              fontWeight={700}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill={edge.tone === "rose" ? "#fda4af" : edge.tone === "emerald" ? "#6ee7b7" : edge.tone === "amber" ? "#fde68a" : "#dbeafe"}
            >
              {edge.label}
            </text>
          </g>
        );
      })}
    </svg>
  );

  const toolbar = (inModal: boolean) => (
    <div className="border-b border-white/[0.08] px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em]"
              style={{ background: `${color}22`, color, border: `1px solid ${color}55` }}
            >
              Visual flow
            </span>
            <h2 className="text-[15px] font-extrabold leading-snug text-white sm:text-[16px]">{diagram.title}</h2>
          </div>
          <p className="mt-1 text-[12.5px] leading-snug text-[var(--dim)]">{diagram.subtitle}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAnimating((a) => !a)}
            aria-pressed={!animating}
            className="rounded-lg border border-white/10 bg-white/[0.06] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--dim)] transition-colors hover:text-white"
          >
            {isFlowLive ? "⏸ Flow" : "▶ Flow"}
          </button>
          {!inModal ? (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="rounded-lg border border-white/10 bg-white/[0.06] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--dim)] transition-colors hover:text-white"
              aria-label="Expand diagram full screen"
            >
              ⤢ Expand
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 font-mono text-[11px] font-bold text-white hover:bg-white/20"
              aria-label="Close expanded diagram"
            >
              ✕ Close
            </button>
          )}
        </div>
      </div>

      {/* Slim legend row below header so title/subtitle never truncate */}
      {diagram.legend && diagram.legend.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {diagram.legend.map((l) => {
            const hex = resolveTone(l.tone, color);
            return (
              <span key={l.label} className="flex items-center gap-1.5 font-mono text-[10.5px] text-[var(--dim)]">
                <span
                  className="inline-block h-2.5 w-2.5"
                  style={{
                    background: l.kind === "dashed" ? "transparent" : `${hex}44`,
                    border: `1.5px ${l.kind === "dashed" ? "dashed" : "solid"} ${hex}`,
                    borderRadius: l.kind === "cylinder" ? "3px" : "2px",
                    transform: l.kind === "diamond" ? "rotate(45deg) scale(0.8)" : undefined,
                  }}
                />
                {l.label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );

  const inspector = (
    <div
      className="flex min-h-[48px] flex-wrap items-center gap-2.5 border-t border-white/[0.08] bg-[#080f1e]/90 px-4 py-2.5 sm:px-5"
      aria-live="polite"
    >
      {focusNode ? (
        <>
          <span
            className="shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-extrabold tracking-[0.12em]"
            style={{
              background: `${resolveTone(focusNode.tone, color)}24`,
              color: resolveTone(focusNode.tone, color),
              border: `1px solid ${resolveTone(focusNode.tone, color)}55`,
            }}
          >
            {kindBadgeLabel(focusNode.kind)}
          </span>
          <span className="shrink-0 text-[13.5px] font-extrabold text-white">
            {focusNode.label.replace(/\n/g, " ")}
          </span>
          <span className="text-[13.5px] leading-snug text-[#cbd8ec]">— {focusNode.explain}</span>
          {selectedId && (
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="ml-auto shrink-0 font-mono text-[11px] text-[var(--dim)] underline decoration-dotted hover:text-white"
            >
              clear
            </button>
          )}
        </>
      ) : (
        <p className="flex items-center gap-2 text-[12.5px] text-[var(--dim)]">
          <span style={{ color }} aria-hidden="true">
            ◈
          </span>
          <span>
            <strong className="text-[#dce7f7]">Tip:</strong> hover or click any box, diamond, or cylinder above to highlight its connections and see what it means.
          </span>
        </p>
      )}
    </div>
  );

  return (
    <>
      <section
        aria-label={`Visual architecture diagram: ${diagram.title}`}
        className="flow-shell overflow-hidden rounded-3xl border bg-[#060c18] shadow-[0_24px_60px_-34px_rgba(0,0,0,0.9)]"
        style={{ borderColor: `${color}40` }}
      >
        {toolbar(false)}
        <div className="overflow-x-auto px-2 py-2.5 sm:px-4 sm:py-3">{renderSvg(false)}</div>
        {inspector}
      </section>

      {expanded && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Expanded diagram: ${diagram.title}`}
          onClick={() => setExpanded(false)}
        >
          <div
            className="flex max-h-[94vh] w-full max-w-[1440px] flex-col overflow-hidden rounded-3xl border bg-[#060c18] shadow-2xl"
            style={{ borderColor: `${color}66` }}
            onClick={(e) => e.stopPropagation()}
          >
            {toolbar(true)}
            <div className="flex-1 overflow-auto px-3 py-3 sm:px-6">{renderSvg(true)}</div>
            {inspector}
          </div>
        </div>
      )}
    </>
  );
}
