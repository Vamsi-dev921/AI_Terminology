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
  accent: string;
}

const LIGHT_PALETTE: Record<IsoTone, PaletteStops> = {
  sky: {
    top: "#e2f0ff",
    left: "#b7d7f7",
    right: "#8eb9e6",
    stroke: "#1c2f42",
    pillBg: "#dceeff",
    pillText: "#134269",
    dot: "#25689e",
    accent: "#3b87c4",
  },
  amber: {
    top: "#ffedd4",
    left: "#f6ce96",
    right: "#e3aa61",
    stroke: "#422c10",
    pillBg: "#feebd0",
    pillText: "#734007",
    dot: "#b36a14",
    accent: "#d18423",
  },
  sage: {
    top: "#def5e9",
    left: "#aedfc7",
    right: "#82c5a4",
    stroke: "#143727",
    pillBg: "#d8f2e4",
    pillText: "#145236",
    dot: "#2d8a61",
    accent: "#38a374",
  },
  lavender: {
    top: "#efe7fd",
    left: "#d0bfed",
    right: "#ae96db",
    stroke: "#291e43",
    pillBg: "#ece3fa",
    pillText: "#432c75",
    dot: "#664ca8",
    accent: "#7d60c2",
  },
  rose: {
    top: "#fce3e8",
    left: "#f1b8c3",
    right: "#df8e9e",
    stroke: "#461922",
    pillBg: "#fbe0e5",
    pillText: "#781f2f",
    dot: "#b84255",
    accent: "#d15468",
  },
  slate: {
    top: "#f0e9df",
    left: "#d6cbbd",
    right: "#bcae9d",
    stroke: "#2b2620",
    pillBg: "#eee6db",
    pillText: "#423a32",
    dot: "#706558",
    accent: "#877a6b",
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
    accent: "#6cb8f2",
  },
  amber: {
    top: "#5c462b",
    left: "#45331f",
    right: "#352616",
    stroke: "#f0b159",
    pillBg: "#49341d",
    pillText: "#fbd192",
    dot: "#f0b159",
    accent: "#f0b159",
  },
  sage: {
    top: "#294d3d",
    left: "#1e3a2e",
    right: "#162c22",
    stroke: "#6ed8a6",
    pillBg: "#1b3a2d",
    pillText: "#9beac4",
    dot: "#5fd19d",
    accent: "#5fd19d",
  },
  lavender: {
    top: "#433661",
    left: "#32284a",
    right: "#271f3b",
    stroke: "#c0aef5",
    pillBg: "#33274f",
    pillText: "#d9cdfa",
    dot: "#b49ef0",
    accent: "#b49ef0",
  },
  rose: {
    top: "#5a2e36",
    left: "#432128",
    right: "#34191e",
    stroke: "#f090a0",
    pillBg: "#472129",
    pillText: "#f8bac4",
    dot: "#ee8293",
    accent: "#ee8293",
  },
  slate: {
    top: "#3e3932",
    left: "#2f2b25",
    right: "#25211d",
    stroke: "#b5a898",
    pillBg: "#302b25",
    pillText: "#d9cfc2",
    dot: "#9e9385",
    accent: "#9e9385",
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

/* ---------- Distinct, recognizable 3D isometric illustrations ---------- */

/** Client laptop sitting on an isometric base pad */
function LaptopGlyph({
  x,
  y,
  scale,
  p,
  theme,
  gradTop,
  gradLeft,
  gradRight,
  faded,
}: {
  x: number;
  y: number;
  scale: number;
  p: PaletteStops;
  theme: "light" | "dark";
  gradTop: string;
  gradLeft: string;
  gradRight: string;
  faded?: boolean;
}) {
  const rx = 50 * scale;
  const ry = 25 * scale;
  const baseH = 9 * scale;
  const base = drawIsoBox(x, y, rx, ry, baseH);
  const screenBg = theme === "dark" ? "#191c22" : "#fbf8f3";
  const dash = faded ? "4 3" : undefined;

  // Isometric laptop tilted screen rising from back-left edge
  const sx = x - 18 * scale;
  const sy = y - baseH - 2 * scale;
  const screenW = 36 * scale;
  const screenH = 29 * scale;
  const skewY = -12 * scale;

  return (
    <g>
      <polygon points={base.left} fill={gradLeft} stroke={p.stroke} strokeWidth={1.3} strokeLinejoin="round" strokeDasharray={dash} />
      <polygon points={base.right} fill={gradRight} stroke={p.stroke} strokeWidth={1.3} strokeLinejoin="round" strokeDasharray={dash} />
      <polygon points={base.top} fill={gradTop} stroke={p.stroke} strokeWidth={1.3} strokeLinejoin="round" strokeDasharray={dash} />

      {/* Keyboard deck shadow */}
      <polygon
        points={isoDiamond(x + 2 * scale, y - baseH - 1 * scale, 26 * scale, 12 * scale)}
        fill={theme === "dark" ? "#2c3138" : "#e5ddd2"}
        stroke={p.stroke}
        strokeWidth={1.1}
      />
      {/* Tiny keyboard row lines */}
      {[-4, 0, 4].map((o) => (
        <line
          key={o}
          x1={x - 10 * scale + o * scale}
          y1={y - baseH + 1 * scale + o * 0.55 * scale}
          x2={x + 12 * scale + o * scale}
          y2={y - baseH - 7 * scale + o * 0.55 * scale}
          stroke={p.stroke}
          strokeWidth={1.2}
          opacity={0.45}
          strokeLinecap="round"
        />
      ))}

      {/* Laptop lid / screen bezel (angled 3D quad) */}
      <g>
        <path
          d={`M ${sx} ${sy} L ${sx + screenW} ${sy + skewY} L ${sx + screenW} ${sy + skewY - screenH} L ${sx} ${sy - screenH} Z`}
          fill={p.dot}
          stroke={p.stroke}
          strokeWidth={1.35}
          strokeLinejoin="round"
        />
        {/* Inner display */}
        <path
          d={`M ${sx + 3 * scale} ${sy - 3 * scale} L ${sx + screenW - 3 * scale} ${sy + skewY - 3 * scale} L ${sx + screenW - 3 * scale} ${sy + skewY - screenH + 4 * scale} L ${sx + 3 * scale} ${sy - screenH + 4 * scale} Z`}
          fill={screenBg}
          stroke={p.stroke}
          strokeWidth={0.9}
        />
        {/* Prompt / text lines on screen */}
        <line x1={sx + 7 * scale} y1={sy - 20 * scale} x2={sx + 25 * scale} y2={sy - 26 * scale} stroke={p.dot} strokeWidth={2.2} strokeLinecap="round" />
        <line x1={sx + 7 * scale} y1={sy - 14 * scale} x2={sx + 21 * scale} y2={sy - 18.5 * scale} stroke={p.stroke} strokeWidth={1.6} opacity={0.55} strokeLinecap="round" />
        <line x1={sx + 7 * scale} y1={sy - 9 * scale} x2={sx + 16 * scale} y2={sy - 12 * scale} stroke={p.accent} strokeWidth={1.6} strokeLinecap="round" />
      </g>
    </g>
  );
}

/** Real 3D GPU accelerator card / chip with gold pins, silicon die, & cooling fans */
function GpuGlyph({
  x,
  y,
  scale,
  p,
  theme,
  gradTop,
  gradLeft,
  gradRight,
  faded,
}: {
  x: number;
  y: number;
  scale: number;
  p: PaletteStops;
  theme: "light" | "dark";
  gradTop: string;
  gradLeft: string;
  gradRight: string;
  faded?: boolean;
}) {
  const rx = 56 * scale;
  const ry = 27 * scale;
  const h = 24 * scale;
  const base = drawIsoBox(x, y, rx, ry, h);
  const dash = faded ? "4 3" : undefined;
  const darkMetal = theme === "dark" ? "#1e1b17" : "#2f2a24";
  const goldPin = "#e0a938";

  // Silicon die raised slightly on top center
  const die = drawIsoBox(x, y - h - 2 * scale, 22 * scale, 11 * scale, 6 * scale);

  return (
    <g>
      {/* PCIe gold edge connector pins sticking out front-left */}
      {[-0.65, -0.45, -0.25, -0.05].map((t) => {
        const px = x + t * rx;
        const py = y + (1 + t) * ry;
        return (
          <line
            key={t}
            x1={px - 2 * scale}
            y1={py + 1 * scale}
            x2={px - 2 * scale}
            y2={py + 6.5 * scale}
            stroke={goldPin}
            strokeWidth={2.4 * scale}
            strokeLinecap="round"
          />
        );
      })}

      {/* Main GPU card housing */}
      <polygon points={base.left} fill={gradLeft} stroke={p.stroke} strokeWidth={1.35} strokeLinejoin="round" strokeDasharray={dash} />
      <polygon points={base.right} fill={gradRight} stroke={p.stroke} strokeWidth={1.35} strokeLinejoin="round" strokeDasharray={dash} />
      <polygon points={base.top} fill={gradTop} stroke={p.stroke} strokeWidth={1.35} strokeLinejoin="round" strokeDasharray={dash} />

      {/* Cooling exhaust grille fins on right side face */}
      {[0.22, 0.42, 0.62, 0.8].map((t) => (
        <line
          key={t}
          x1={x + rx * t}
          y1={y + ry * (1 - t) - 4 * scale}
          x2={x + rx * t}
          y2={y + ry * (1 - t) - h + 4 * scale}
          stroke={p.stroke}
          strokeWidth={1.5}
          opacity={0.45}
          strokeLinecap="round"
        />
      ))}

      {/* Power / status LED strip on front-left */}
      <circle cx={x - rx * 0.72} cy={y + ry * 0.28 - h * 0.52} r={2.8 * scale} fill="#38b87c" stroke={p.stroke} strokeWidth={0.8} />
      <circle cx={x - rx * 0.56} cy={y + ry * 0.44 - h * 0.52} r={2.4 * scale} fill="#f0b159" stroke={p.stroke} strokeWidth={0.8} />

      {/* Twin heatsink / cooling fan rings on top face */}
      {[-22, 22].map((dx) => (
        <g key={dx} transform={`translate(${x + dx * scale}, ${y - h + (dx < 0 ? 4 : -4) * scale})`}>
          <ellipse cx={0} cy={0} rx={12 * scale} ry={6.5 * scale} fill={darkMetal} opacity={0.22} stroke={p.stroke} strokeWidth={1.1} />
          <ellipse cx={0} cy={0} rx={7 * scale} ry={3.8 * scale} fill="none" stroke={p.stroke} strokeWidth={0.9} opacity={0.55} />
          <circle cx={0} cy={0} r={2.1 * scale} fill={p.dot} />
        </g>
      ))}

      {/* Central raised silicon GPU compute die */}
      <g>
        <polygon points={die.left} fill={p.dot} stroke={p.stroke} strokeWidth={1.15} strokeLinejoin="round" />
        <polygon points={die.right} fill={darkMetal} opacity={0.85} stroke={p.stroke} strokeWidth={1.15} strokeLinejoin="round" />
        <polygon points={die.top} fill={theme === "dark" ? "#3b352d" : "#fbf6ef"} stroke={p.stroke} strokeWidth={1.15} strokeLinejoin="round" />
        {/* Tiny tensor core matrix dots on die */}
        <polygon points={isoDiamond(x, y - h - 8 * scale, 10 * scale, 5 * scale)} fill={p.dot} opacity={0.85} />
      </g>
    </g>
  );
}

/** Multi-platter 3D database cylinder with stacked rims, disk sheen & LED dots */
function DatabaseGlyph({
  x,
  y,
  scale,
  p,
  theme,
  gradTop,
  gradLeft,
  gradRight,
  faded,
}: {
  x: number;
  y: number;
  scale: number;
  p: PaletteStops;
  theme: "light" | "dark";
  gradTop: string;
  gradLeft: string;
  gradRight: string;
  faded?: boolean;
}) {
  const rx = 42 * scale;
  const ry = 17 * scale;
  const discH = 16 * scale;
  const dash = faded ? "4 3" : undefined;
  const layers = [0, 1, 2];

  return (
    <g>
      {layers.map((i) => {
        const ly = y - i * (discH + 1.5 * scale);
        const isTop = i === layers.length - 1;
        return (
          <g key={i}>
            {/* Cylinder slice body */}
            <path
              d={`M ${x - rx} ${ly - discH} L ${x - rx} ${ly} A ${rx} ${ry} 0 0 0 ${x + rx} ${ly} L ${x + rx} ${ly - discH} Z`}
              fill={gradLeft}
              stroke={p.stroke}
              strokeWidth={1.3}
              strokeDasharray={dash}
            />
            {/* Right-side shadow wrap */}
            <path
              d={`M ${x} ${ly - discH + ry} L ${x} ${ly + ry} A ${rx} ${ry} 0 0 0 ${x + rx} ${ly} L ${x + rx} ${ly - discH} A ${rx} ${ry} 0 0 1 ${x} ${ly - discH + ry} Z`}
              fill={gradRight}
              opacity={0.72}
              stroke="none"
            />
            {/* Specular front highlight streak */}
            <path
              d={`M ${x - rx * 0.55} ${ly - discH + ry * 0.62} L ${x - rx * 0.55} ${ly + ry * 0.62}`}
              stroke={theme === "dark" ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.55)"}
              strokeWidth={3.2 * scale}
              strokeLinecap="round"
            />
            {/* Status LED on front-left of each platter */}
            <circle
              cx={x - rx * 0.3}
              cy={ly - discH * 0.42 + ry * 0.85}
              r={2.4 * scale}
              fill={i === 2 ? "#38b87c" : p.dot}
              stroke={p.stroke}
              strokeWidth={0.75}
            />
            {/* Platter lid */}
            <ellipse
              cx={x}
              cy={ly - discH}
              rx={rx}
              ry={ry}
              fill={isTop ? gradTop : gradLeft}
              stroke={p.stroke}
              strokeWidth={1.3}
              strokeDasharray={dash}
            />
            {isTop && (
              <g pointerEvents="none">
                <ellipse cx={x} cy={ly - discH} rx={rx * 0.62} ry={ry * 0.62} fill="none" stroke={p.stroke} strokeWidth={1} opacity={0.35} />
                <ellipse cx={x} cy={ly - discH} rx={rx * 0.28} ry={ry * 0.28} fill={p.dot} opacity={0.28} stroke={p.stroke} strokeWidth={0.9} />
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Real isometric network / gating router puck with 4-way switch arrows & antennas */
function RouterGlyph({
  x,
  y,
  scale,
  p,
  theme,
  gradTop,
  gradLeft,
  gradRight,
  faded,
}: {
  x: number;
  y: number;
  scale: number;
  p: PaletteStops;
  theme: "light" | "dark";
  gradTop: string;
  gradLeft: string;
  gradRight: string;
  faded?: boolean;
}) {
  const rx = 44 * scale;
  const ry = 21 * scale;
  const h = 20 * scale;
  const dash = faded ? "4 3" : undefined;
  const topY = y - h;

  return (
    <g>
      {/* Twin tiny rear antennas */}
      {[-16, 16].map((dx) => (
        <g key={dx}>
          <line
            x1={x + dx * scale}
            y1={topY - 8 * scale}
            x2={x + dx * scale}
            y2={topY - 26 * scale}
            stroke={p.stroke}
            strokeWidth={2.2 * scale}
            strokeLinecap="round"
          />
          <circle cx={x + dx * scale} cy={topY - 27 * scale} r={2.8 * scale} fill={p.dot} stroke={p.stroke} strokeWidth={0.9} />
        </g>
      ))}

      {/* Cylindrical puck body */}
      <path
        d={`M ${x - rx} ${topY} L ${x - rx} ${y} A ${rx} ${ry} 0 0 0 ${x + rx} ${y} L ${x + rx} ${topY} Z`}
        fill={gradLeft}
        stroke={p.stroke}
        strokeWidth={1.35}
        strokeDasharray={dash}
      />
      <path
        d={`M ${x} ${topY + ry} L ${x} ${y + ry} A ${rx} ${ry} 0 0 0 ${x + rx} ${y} L ${x + rx} ${topY} A ${rx} ${ry} 0 0 1 ${x} ${topY + ry} Z`}
        fill={gradRight}
        opacity={0.75}
      />

      {/* Front RJ45 port indicators */}
      {[-18, -6, 6].map((dx) => (
        <rect
          key={dx}
          x={x + dx * scale}
          y={y - 7 * scale + Math.abs(dx) * 0.08 * scale}
          width={6 * scale}
          height={5 * scale}
          rx={1.2}
          fill={theme === "dark" ? "#1f1c18" : "#2d2822"}
          opacity={0.72}
        />
      ))}

      {/* Top ellipse */}
      <ellipse cx={x} cy={topY} rx={rx} ry={ry} fill={gradTop} stroke={p.stroke} strokeWidth={1.35} strokeDasharray={dash} />

      {/* Crisp 4-way routing arrows icon on top */}
      <g stroke={p.dot} strokeWidth={2.2 * scale} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <line x1={x - 19 * scale} y1={topY} x2={x + 19 * scale} y2={topY} />
        <polyline points={`${x + 13 * scale},${topY - 4 * scale} ${x + 19 * scale},${topY} ${x + 13 * scale},${topY + 4 * scale}`} />
        <polyline points={`${x - 13 * scale},${topY - 4 * scale} ${x - 19 * scale},${topY} ${x - 13 * scale},${topY + 4 * scale}`} />
        <line x1={x} y1={topY - 10 * scale} x2={x} y2={topY + 10 * scale} />
        <polyline points={`${x - 4.5 * scale},${topY - 6 * scale} ${x},${topY - 10 * scale} ${x + 4.5 * scale},${topY - 6 * scale}`} />
        <polyline points={`${x - 4.5 * scale},${topY + 6 * scale} ${x},${topY + 10 * scale} ${x + 4.5 * scale},${topY + 6 * scale}`} />
      </g>
    </g>
  );
}

/** Discrete beveled LEGO-like token / page tile */
function TokenGlyph({
  x,
  y,
  w,
  h,
  p,
  theme,
  gradTop,
  gradLeft,
  gradRight,
  faded,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  p: PaletteStops;
  theme: "light" | "dark";
  gradTop: string;
  gradLeft: string;
  gradRight: string;
  faded?: boolean;
}) {
  const rx = 40 * w;
  const ry = 19 * w;
  const height = 16 * h;
  const box = drawIsoBox(x, y, rx, ry, height);
  const dash = faded ? "4 3" : undefined;

  return (
    <g>
      <polygon points={box.left} fill={gradLeft} stroke={p.stroke} strokeWidth={1.3} strokeLinejoin="round" strokeDasharray={dash} />
      <polygon points={box.right} fill={gradRight} stroke={p.stroke} strokeWidth={1.3} strokeLinejoin="round" strokeDasharray={dash} />
      <polygon points={box.top} fill={gradTop} stroke={p.stroke} strokeWidth={1.3} strokeLinejoin="round" strokeDasharray={dash} />
      {/* Subtle inner tile studs / segmentation notch */}
      <g opacity={0.55} pointerEvents="none">
        {[-0.36, 0, 0.36].map((t) => (
          <ellipse
            key={t}
            cx={x + t * rx}
            cy={y - height - t * ry * 0.16}
            rx={6 * Math.min(w, 1.3)}
            ry={3 * Math.min(w, 1.3)}
            fill={theme === "dark" ? "#f4ede3" : p.dot}
            opacity={0.4}
            stroke={p.stroke}
            strokeWidth={0.85}
          />
        ))}
      </g>
    </g>
  );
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
  const scale = ent.w ?? 1;
  const textMain = theme === "dark" ? "#f4ede3" : "#1f1b16";
  const textSub = theme === "dark" ? "#bfb4a5" : "#5e5347";
  const gradTop = `url(#${uid}-${ent.tone}-t)`;
  const gradLeft = `url(#${uid}-${ent.tone}-l)`;
  const gradRight = `url(#${uid}-${ent.tone}-r)`;

  if (kind === "panel") {
    const pw = (ent.w ?? 1) * 196;
    const ph = (ent.h ?? 1) * (36 + (ent.lines?.length ?? 1) * 17);
    const px = x - pw / 2;
    const py = y - ph / 2;
    return (
      <g className={ent.isNew ? "v2-ent-enter" : undefined} opacity={ent.faded ? 0.55 : 1}>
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
          strokeWidth={1.35}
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

  const ry = (ent.w ?? 1) * (kind === "crowd" ? 32 : 27);
  const topClearance =
    kind === "db"
      ? 52 * scale + ry
      : kind === "slab"
        ? 44 * scale + ry * 0.65
        : kind === "router"
          ? 48 * scale + ry * 0.55
          : kind === "server"
            ? 36 * scale + ry * 0.9
            : 24 * (ent.h ?? 1) + ry;

  const labelY = y + ry + (kind === "server" ? 19 : 16);

  return (
    <g className={ent.isNew ? "v2-ent-enter" : undefined} opacity={ent.faded ? 0.52 : 1}>
      {/* Contact shadow */}
      <ellipse
        cx={x}
        cy={y + 7}
        rx={(kind === "server" ? 54 : kind === "crowd" ? 66 : 46) * scale}
        ry={(kind === "crowd" ? 30 : 22) * scale}
        fill={theme === "dark" ? "rgba(0,0,0,0.34)" : "rgba(31,27,22,0.12)"}
      />

      {kind === "db" && (
        <DatabaseGlyph
          x={x}
          y={y}
          scale={scale}
          p={p}
          theme={theme}
          gradTop={gradTop}
          gradLeft={gradLeft}
          gradRight={gradRight}
          faded={ent.faded}
        />
      )}

      {kind === "server" && (
        <GpuGlyph
          x={x}
          y={y}
          scale={scale}
          p={p}
          theme={theme}
          gradTop={gradTop}
          gradLeft={gradLeft}
          gradRight={gradRight}
          faded={ent.faded}
        />
      )}

      {kind === "router" && (
        <RouterGlyph
          x={x}
          y={y}
          scale={scale}
          p={p}
          theme={theme}
          gradTop={gradTop}
          gradLeft={gradLeft}
          gradRight={gradRight}
          faded={ent.faded}
        />
      )}

      {kind === "slab" && (
        <LaptopGlyph
          x={x}
          y={y}
          scale={scale}
          p={p}
          theme={theme}
          gradTop={gradTop}
          gradLeft={gradLeft}
          gradRight={gradRight}
          faded={ent.faded}
        />
      )}

      {kind === "token" && (
        <TokenGlyph
          x={x}
          y={y}
          w={ent.w ?? 1}
          h={ent.h ?? 1}
          p={p}
          theme={theme}
          gradTop={gradTop}
          gradLeft={gradLeft}
          gradRight={gradRight}
          faded={ent.faded}
        />
      )}

      {kind === "crowd" && (() => {
        const rx = 66 * scale;
        const cry = 32 * scale;
        const h = 14 * scale;
        const box = drawIsoBox(x, y, rx, cry, h);
        return (
          <g>
            <polygon points={box.left} fill={gradLeft} stroke={p.stroke} strokeWidth={1.3} strokeLinejoin="round" />
            <polygon points={box.right} fill={gradRight} stroke={p.stroke} strokeWidth={1.3} strokeLinejoin="round" />
            <polygon points={box.top} fill={gradTop} stroke={p.stroke} strokeWidth={1.3} strokeLinejoin="round" />
            {[
              [-28, -5],
              [-10, -12],
              [12, -11],
              [28, -3],
              [-16, 6],
              [4, 8],
              [22, 6],
            ].map(([dx, dy], i) => (
              <g key={i} transform={`translate(${x + dx! * scale}, ${y - h + dy! * scale})`}>
                <ellipse cx={0} cy={1} rx={4.5} ry={2.2} fill="rgba(31,27,22,0.18)" />
                <path d="M -4.2 0 C -4.2 -7.5, 4.2 -7.5, 4.2 0 Z" fill={p.dot} stroke={p.stroke} strokeWidth={0.9} />
                <circle cx={0} cy={-9.5} r={3.2} fill={theme === "dark" ? "#f4ede3" : "#fbf6ef"} stroke={p.stroke} strokeWidth={0.9} />
              </g>
            ))}
          </g>
        );
      })()}

      {/* Utilization bar on GPU/DB */}
      {typeof ent.util === "number" && (
        <g transform={`translate(${x - 32}, ${y - topClearance - 2})`}>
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
            y={-4.5}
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

      {/* Floating pill badge above entity (generous clearance above util bar) */}
      {ent.pill && (
        <g transform={`translate(${x}, ${y - topClearance - (typeof ent.util === "number" ? 30 : 8)})`}>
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
  const y1 = from.y - (from.kind === "server" || from.kind === "db" ? 16 : 6);
  const x2 = to.x;
  const y2 = to.y - (to.kind === "server" || to.kind === "db" ? 16 : 6);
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
                  <circle r={3.6} opacity={0} fill={theme === "dark" ? "#f3ece2" : "#1f1b16"}>
                    <animate attributeName="opacity" from="1" to="1" begin="0.8s" fill="freeze" dur="0.01s" />
                    <animateMotion dur="2.4s" begin="0.8s" repeatCount="indefinite" path={d} keyPoints="1;0" keyTimes="0;1" calcMode="linear" />
                  </circle>
                )}
              </g>
            );
          })}
        </g>

        {/* Layer 2: Detailed 3D Isometric Entities */}
        <g>
          {sortedEntities.map((ent) => (
            <EntityGlyph key={ent.id} ent={ent} p={palette[ent.tone]} theme={theme} uid={uid} />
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
        <div className="pointer-events-none absolute bottom-2 left-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-[var(--v2-border-soft)] bg-[var(--v2-surface)]/92 px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--v2-muted)] backdrop-blur-sm">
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
