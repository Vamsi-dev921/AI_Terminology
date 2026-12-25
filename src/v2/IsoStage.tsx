import { useId, useMemo } from "react";
import type { IsoEntity, IsoLink, IsoTone } from "./types";

interface PaletteStops {
  top: string;
  left: string;
  right: string;
  stroke: string;
  pillBg: string;
  pillText: string;
  dot: string;
}

const LIGHT_PALETTE: Record<IsoTone, PaletteStops> = {
  sky: {
    top: "#dbeeff",
    left: "#bad8f5",
    right: "#9ec4ea",
    stroke: "#1f3246",
    pillBg: "#dbeeff",
    pillText: "#16466d",
    dot: "#25689e",
  },
  amber: {
    top: "#fee9cc",
    left: "#f6cf99",
    right: "#ebb774",
    stroke: "#462f12",
    pillBg: "#fee9cc",
    pillText: "#7c4709",
    dot: "#b36a14",
  },
  sage: {
    top: "#daf2e6",
    left: "#b3e0c9",
    right: "#93ceb0",
    stroke: "#163b2a",
    pillBg: "#daf2e6",
    pillText: "#17573b",
    dot: "#2d8a61",
  },
  lavender: {
    top: "#ece4fb",
    left: "#d2c3ee",
    right: "#b9a6e0",
    stroke: "#2d2148",
    pillBg: "#ece4fb",
    pillText: "#47317c",
    dot: "#664ca8",
  },
  rose: {
    top: "#fbe0e5",
    left: "#f2bcc6",
    right: "#e59aa8",
    stroke: "#4b1c25",
    pillBg: "#fbe0e5",
    pillText: "#7f2333",
    dot: "#b84255",
  },
  slate: {
    top: "#ede5da",
    left: "#d8cec0",
    right: "#c3b7a7",
    stroke: "#2f2a24",
    pillBg: "#ede5da",
    pillText: "#494138",
    dot: "#706558",
  },
};

const DARK_PALETTE: Record<IsoTone, PaletteStops> = {
  sky: {
    top: "#334d66",
    left: "#24374a",
    right: "#1b2b3b",
    stroke: "#8ec5f4",
    pillBg: "#20364c",
    pillText: "#a9d4f7",
    dot: "#6cb8f2",
  },
  amber: {
    top: "#5c462b",
    left: "#45331f",
    right: "#352616",
    stroke: "#f0b159",
    pillBg: "#49341d",
    pillText: "#fbd192",
    dot: "#f0b159",
  },
  sage: {
    top: "#294d3d",
    left: "#1e3a2e",
    right: "#162c22",
    stroke: "#6ed8a6",
    pillBg: "#1b3a2d",
    pillText: "#9beac4",
    dot: "#5fd19d",
  },
  lavender: {
    top: "#433661",
    left: "#32284a",
    right: "#271f3b",
    stroke: "#c0aef5",
    pillBg: "#33274f",
    pillText: "#d9cdfa",
    dot: "#b49ef0",
  },
  rose: {
    top: "#5a2e36",
    left: "#432128",
    right: "#34191e",
    stroke: "#f090a0",
    pillBg: "#472129",
    pillText: "#f8bac4",
    dot: "#ee8293",
  },
  slate: {
    top: "#3e3932",
    left: "#2f2b25",
    right: "#25211d",
    stroke: "#b5a898",
    pillBg: "#302b25",
    pillText: "#d9cfc2",
    dot: "#9e9385",
  },
};

function isoDiamond(cx: number, cy: number, rx: number, ry: number): string {
  return `${cx},${cy - ry} ${cx + rx},${cy} ${cx},${cy + ry} ${cx - rx},${cy}`;
}

function drawIsoBox(cx: number, cy: number, rx: number, ry: number, height: number) {
  const top = isoDiamond(cx, cy - height, rx, ry);
  const left = `${cx - rx},${cy - height} ${cx},${cy + ry - height} ${cx},${cy + ry} ${cx - rx},${cy}`;
  const right = `${cx},${cy + ry - height} ${cx + rx},${cy - height} ${cx + rx},${cy} ${cx},${cy + ry}`;
  return { top, left, right };
}

function EntityGlyph({
  ent,
  p,
  theme,
  uid,
}: {
  ent: IsoEntity;
  p: PaletteStops;
  theme: "light" | "dark";
  uid: string;
}) {
  const { x, y, kind } = ent;
  const rx = (ent.w ?? 1) * (kind === "server" ? 50 : kind === "crowd" ? 66 : kind === "token" ? 36 : 56);
  const ry = (ent.w ?? 1) * (kind === "server" ? 26 : kind === "crowd" ? 32 : kind === "token" ? 18 : 28);
  const h = (ent.h ?? 1) * (kind === "server" ? 44 : kind === "db" ? 46 : kind === "router" ? 24 : kind === "token" ? 14 : 16);
  const textMain = theme === "dark" ? "#f4ede3" : "#1f1b16";
  const textSub = theme === "dark" ? "#bfb4a5" : "#5e5347";
  const gradTop = `url(#${uid}-${ent.tone}-t)`;
  const gradLeft = `url(#${uid}-${ent.tone}-l)`;
  const gradRight = `url(#${uid}-${ent.tone}-r)`;

  if (kind === "panel") {
    const pw = (ent.w ?? 1) * 184;
    const ph = (ent.h ?? 1) * (36 + (ent.lines?.length ?? 1) * 17);
    const px = x - pw / 2;
    const py = y - ph / 2;
    return (
      <g
        className={ent.isNew ? "v2-ent-enter" : undefined}
        opacity={ent.faded ? 0.55 : 1}
      >
        <rect
          x={px + 3}
          y={py + 3}
          width={pw}
          height={ph}
          rx={10}
          fill={theme === "dark" ? "rgba(0,0,0,0.42)" : "rgba(31,27,22,0.16)"}
        />
        <rect
          x={px}
          y={py}
          width={pw}
          height={ph}
          rx={10}
          fill={theme === "dark" ? "#2d2822" : "#fbf6ef"}
          stroke={p.stroke}
          strokeWidth={1.3}
          strokeDasharray={ent.faded ? "4 3" : undefined}
        />
        <rect x={px} y={py} width={pw} height={6} rx={3} fill={p.dot} />
        <text
          x={px + 12}
          y={py + 22}
          fontSize={9.5}
          fontWeight={800}
          fontFamily='ui-monospace, "SF Mono", Menlo, monospace'
          letterSpacing="0.08em"
          fill={p.dot}
        >
          {ent.label.toUpperCase()}
        </text>
        {ent.lines?.map((ln, idx) => (
          <text
            key={idx}
            x={px + 12}
            y={py + 40 + idx * 16}
            fontSize={10.5}
            fontWeight={600}
            fontFamily='ui-monospace, "SF Mono", Menlo, monospace'
            fill={textMain}
          >
            {ln}
          </text>
        ))}
      </g>
    );
  }

  const box = drawIsoBox(x, y, rx, ry, h);
  const labelY = y + ry + 16;

  return (
    <g
      className={ent.isNew ? "v2-ent-enter" : undefined}
      opacity={ent.faded ? 0.45 : 1}
    >
      {/* Ground soft contact shadow */}
      <ellipse
        cx={x}
        cy={y + 6}
        rx={rx * 0.92}
        ry={ry * 0.84}
        fill={theme === "dark" ? "rgba(0,0,0,0.34)" : "rgba(31,27,22,0.11)"}
      />

      {kind === "db" ? (
        <g>
          <path
            d={`M ${x - rx * 0.78} ${y - h} L ${x - rx * 0.78} ${y} A ${rx * 0.78} ${ry * 0.78} 0 0 0 ${x + rx * 0.78} ${y} L ${x + rx * 0.78} ${y - h} Z`}
            fill={gradLeft}
            stroke={p.stroke}
            strokeWidth={1.3}
            strokeDasharray={ent.faded ? "4 3" : undefined}
          />
          <path
            d={`M ${x} ${y - h + ry * 0.78} L ${x} ${y + ry * 0.78} A ${rx * 0.78} ${ry * 0.78} 0 0 0 ${x + rx * 0.78} ${y} L ${x + rx * 0.78} ${y - h} A ${rx * 0.78} ${ry * 0.78} 0 0 1 ${x} ${y - h + ry * 0.78} Z`}
            fill={gradRight}
            stroke="none"
          />
          {/* horizontal memory rings */}
          {[0.38, 0.7].map((t) => (
            <path
              key={t}
              d={`M ${x - rx * 0.78} ${y - h * t} A ${rx * 0.78} ${ry * 0.78} 0 0 0 ${x + rx * 0.78} ${y - h * t}`}
              fill="none"
              stroke={p.stroke}
              strokeWidth={1}
              opacity={0.35}
            />
          ))}
          <ellipse
            cx={x}
            cy={y - h}
            rx={rx * 0.78}
            ry={ry * 0.78}
            fill={gradTop}
            stroke={p.stroke}
            strokeWidth={1.3}
          />
          {/* inner disk line */}
          <ellipse
            cx={x}
            cy={y - h}
            rx={rx * 0.42}
            ry={ry * 0.42}
            fill="none"
            stroke={p.stroke}
            strokeWidth={1}
            opacity={0.32}
          />
        </g>
      ) : (
        <g>
          <polygon points={box.left} fill={gradLeft} stroke={p.stroke} strokeWidth={1.3} strokeLinejoin="round" strokeDasharray={ent.faded ? "4 3" : undefined} />
          <polygon points={box.right} fill={gradRight} stroke={p.stroke} strokeWidth={1.3} strokeLinejoin="round" strokeDasharray={ent.faded ? "4 3" : undefined} />
          <polygon points={box.top} fill={gradTop} stroke={p.stroke} strokeWidth={1.3} strokeLinejoin="round" strokeDasharray={ent.faded ? "4 3" : undefined} />

          {/* Details per kind */}
          {kind === "server" && (
            <g opacity={0.65} pointerEvents="none">
              {[0.32, 0.54, 0.76].map((t) => (
                <line
                  key={t}
                  x1={x + 8}
                  y1={y + ry * 0.45 - h * t}
                  x2={x + rx * 0.72}
                  y2={y + ry * 0.1 - h * t}
                  stroke={p.stroke}
                  strokeWidth={1.5}
                  strokeLinecap="round"
                />
              ))}
              {/* top chip grid */}
              <polygon
                points={isoDiamond(x, y - h, rx * 0.42, ry * 0.42)}
                fill="none"
                stroke={p.stroke}
                strokeWidth={1.1}
                opacity={0.55}
              />
            </g>
          )}

          {kind === "router" && (
            <g pointerEvents="none">
              <circle cx={x} cy={y - h} r={6} fill={p.dot} />
              <line x1={x - 16} y1={y - h} x2={x + 16} y2={y - h} stroke={p.stroke} strokeWidth={1.2} />
              <line x1={x} y1={y - h - 9} x2={x} y2={y - h + 9} stroke={p.stroke} strokeWidth={1.2} />
            </g>
          )}

          {kind === "crowd" && (
            <g pointerEvents="none">
              {[
                [-20, -4],
                [0, -10],
                [20, -4],
                [-10, 5],
                [12, 5],
              ].map(([dx, dy], i) => (
                <g key={i} transform={`translate(${x + dx!}, ${y - h + dy!})`}>
                  <ellipse cx={0} cy={1} rx={4.5} ry={2.4} fill="rgba(31,27,22,0.18)" />
                  <path d="M -4 0 C -4 -6, 4 -6, 4 0 Z" fill={p.dot} stroke={p.stroke} strokeWidth={0.9} />
                  <circle cx={0} cy={-8} r={3.1} fill={theme === "dark" ? "#f4ede3" : "#fbf6ef"} stroke={p.stroke} strokeWidth={0.9} />
                </g>
              ))}
            </g>
          )}

          {kind === "slab" && (
            <g pointerEvents="none" opacity={0.8}>
              <rect
                x={x - 14}
                y={y - h - 14}
                width={28}
                height={18}
                rx={3}
                fill={theme === "dark" ? "#1f1c18" : "#fbf6ef"}
                stroke={p.stroke}
                strokeWidth={1.2}
              />
              <line x1={x - 9} y1={y - h - 8} x2={x + 9} y2={y - h - 8} stroke={p.dot} strokeWidth={1.5} strokeLinecap="round" />
              <line x1={x - 9} y1={y - h - 3} x2={x + 3} y2={y - h - 3} stroke={p.stroke} strokeWidth={1.2} opacity={0.5} strokeLinecap="round" />
            </g>
          )}
        </g>
      )}

      {/* Optional utilization bar on server/db */}
      {typeof ent.util === "number" && (
        <g transform={`translate(${x - 32}, ${y - h - ry - 12})`}>
          <rect width={64} height={9} rx={4.5} fill={theme === "dark" ? "#191612" : "#fbf6ef"} stroke={p.stroke} strokeWidth={1} />
          <rect
            x={1.5}
            y={1.5}
            width={Math.max(4, (Math.min(100, Math.max(0, ent.util)) / 100) * 61)}
            height={6}
            rx={3}
            fill={ent.util >= 85 ? "#d94f63" : ent.util >= 55 ? "#d98a2b" : "#2d8a61"}
          />
          <text
            x={32}
            y={-4}
            textAnchor="middle"
            fontSize={8.5}
            fontWeight={800}
            fontFamily='ui-monospace, "SF Mono", Menlo, monospace'
            fill={ent.util >= 85 ? "#d94f63" : textMain}
          >
            {ent.util}%
          </text>
        </g>
      )}

      {/* Optional floating pill badge above entity */}
      {ent.pill && (
        <g transform={`translate(${x}, ${y - h - ry - (typeof ent.util === "number" ? 41 : 16)})`}>
          <rect
            x={-Math.max(26, ent.pill.length * 3.45 + 9)}
            y={-10}
            width={Math.max(52, ent.pill.length * 6.9 + 18)}
            height={20}
            rx={10}
            fill={p.pillBg}
            stroke={p.dot}
            strokeWidth={1.15}
          />
          <text
            y={0.5}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={9.5}
            fontWeight={800}
            fontFamily='ui-monospace, "SF Mono", Menlo, monospace'
            fill={p.pillText}
          >
            {ent.pill}
          </text>
        </g>
      )}

      {/* Entity label underneath */}
      <text
        x={x}
        y={labelY}
        textAnchor="middle"
        fontSize={11.5}
        fontWeight={800}
        fontFamily='"Avenir Next", "Inter", system-ui, sans-serif'
        fill={textMain}
      >
        {ent.label}
      </text>
      {ent.sub && (
        <text
          x={x}
          y={labelY + 13}
          textAnchor="middle"
          fontSize={9.5}
          fontWeight={600}
          fontFamily='ui-monospace, "SF Mono", Menlo, monospace'
          fill={textSub}
        >
          {ent.sub}
        </text>
      )}
    </g>
  );
}

function linkPath(from: IsoEntity, to: IsoEntity, arc = 0): { d: string; mx: number; my: number } {
  const x1 = from.x;
  const y1 = from.y - (from.kind === "server" ? 18 : 6);
  const x2 = to.x;
  const y2 = to.y - (to.kind === "server" ? 18 : 6);
  if (Math.abs(arc) < 1) {
    return {
      d: `M ${x1} ${y1} L ${x2} ${y2}`,
      mx: (x1 + x2) / 2,
      my: (y1 + y2) / 2,
    };
  }
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2 + arc;
  const mx = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
  const my = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
  return { d: `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`, mx, my };
}

export function IsoStage({
  entities,
  links,
  legend,
  theme,
  playing,
  replayKey,
}: {
  entities: IsoEntity[];
  links: IsoLink[];
  legend?: { label: string; tone: IsoTone }[];
  theme: "light" | "dark";
  playing: boolean;
  replayKey: number;
}) {
  const uid = useId().replace(/:/g, "");
  const palette = theme === "dark" ? DARK_PALETTE : LIGHT_PALETTE;
  const entMap = useMemo(() => new Map(entities.map((e) => [e.id, e])), [entities]);

  // Paint entities back-to-front by Y coordinate so isometric overlap looks naturally 3D
  const sortedEntities = useMemo(() => [...entities].sort((a, b) => a.y - b.y), [entities]);

  return (
    <div className="relative flex h-full w-full flex-col justify-center">
      <svg
        key={replayKey}
        viewBox="0 0 760 400"
        className="block h-full max-h-[430px] w-full select-none"
        role="img"
        aria-label="Interactive isometric lesson diagram"
      >
        <defs>
          {(Object.keys(palette) as IsoTone[]).map((tone) => {
            const p = palette[tone];
            return (
              <g key={tone}>
                <linearGradient id={`${uid}-${tone}-t`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={p.top} />
                  <stop offset="100%" stopColor={p.left} />
                </linearGradient>
                <linearGradient id={`${uid}-${tone}-l`} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={p.left} />
                  <stop offset="100%" stopColor={p.right} />
                </linearGradient>
                <linearGradient id={`${uid}-${tone}-r`} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={p.right} />
                  <stop offset="100%" stopColor={p.stroke} stopOpacity="0.45" />
                </linearGradient>
              </g>
            );
          })}
          <pattern id={`${uid}-floor`} width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.2" fill={theme === "dark" ? "rgba(243,236,226,0.1)" : "rgba(31,27,22,0.13)"} />
          </pattern>
        </defs>

        {/* Subtle technical dot paper background */}
        <rect x="0" y="0" width="760" height="400" rx="14" fill={`url(#${uid}-floor)`} />

        {/* Subtle isometric horizon diamonds for spatial grounding */}
        <g opacity={theme === "dark" ? 0.08 : 0.06} pointerEvents="none">
          <polygon points={isoDiamond(380, 224, 340, 152)} fill="none" stroke={theme === "dark" ? "#f3ece2" : "#1f1b16"} strokeWidth="1" strokeDasharray="5 5" />
          <polygon points={isoDiamond(380, 224, 220, 98)} fill="none" stroke={theme === "dark" ? "#f3ece2" : "#1f1b16"} strokeWidth="1" strokeDasharray="4 6" />
        </g>

        {/* Layer 1: Links */}
        <g>
          {links.map((lk) => {
            const from = entMap.get(lk.from);
            const to = entMap.get(lk.to);
            if (!from || !to) return null;
            const p = palette[lk.tone ?? "slate"];
            const { d } = linkPath(from, to, lk.arc ?? 0);
            const isFlowing = playing && lk.flow !== false;
            return (
              <g key={lk.id}>
                <path
                  d={d}
                  fill="none"
                  stroke={p.dot}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeDasharray={lk.dashed ? "6 5" : isFlowing ? "8 5" : undefined}
                  className={isFlowing ? "v2-link-flow" : undefined}
                  opacity={lk.dashed ? 0.8 : 0.92}
                />
                {isFlowing && (
                  <circle r={4.2} fill={p.dot} stroke={theme === "dark" ? "#1f1c18" : "#fbf6ef"} strokeWidth={1.3}>
                    <animateMotion dur="2.1s" repeatCount="indefinite" path={d} />
                  </circle>
                )}
                {isFlowing && lk.back && (
                  <circle r={3.6} fill={theme === "dark" ? "#f3ece2" : "#1f1b16"}>
                    <animateMotion dur="2.4s" begin="0.8s" repeatCount="indefinite" path={d} keyPoints="1;0" keyTimes="0;1" calcMode="linear" />
                  </circle>
                )}
              </g>
            );
          })}
        </g>

        {/* Layer 2: 3D Isometric Entities */}
        <g>
          {sortedEntities.map((ent) => (
            <EntityGlyph
              key={ent.id}
              ent={ent}
              p={palette[ent.tone]}
              theme={theme}
              uid={uid}
            />
          ))}
        </g>

        {/* Layer 3: Link label pills on top */}
        <g pointerEvents="none">
          {links.map((lk) => {
            if (!lk.label) return null;
            const from = entMap.get(lk.from);
            const to = entMap.get(lk.to);
            if (!from || !to) return null;
            const p = palette[lk.tone ?? "slate"];
            const { mx, my } = linkPath(from, to, lk.arc ?? 0);
            const w = Math.max(44, lk.label.length * 6.1 + 14);
            return (
              <g key={`lbl-${lk.id}`} transform={`translate(${mx}, ${my - 10})`}>
                <rect
                  x={-w / 2}
                  y={-9.5}
                  width={w}
                  height={19}
                  rx={9.5}
                  fill={theme === "dark" ? "#28241f" : "#fbf6ef"}
                  stroke={p.dot}
                  strokeWidth={1.15}
                />
                <text
                  y={0.5}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={9}
                  fontWeight={800}
                  fontFamily='ui-monospace, "SF Mono", Menlo, monospace'
                  fill={p.pillText}
                >
                  {lk.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Bottom-left color legend */}
      {legend && legend.length > 0 && (
        <div className="pointer-events-none absolute bottom-2 left-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-[var(--v2-border-soft)] bg-[var(--v2-surface)]/90 px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--v2-muted)] backdrop-blur-sm">
          {legend.map((item) => (
            <span key={item.label} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-[var(--v2-border)]" style={{ background: palette[item.tone].top }} />
              {item.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
