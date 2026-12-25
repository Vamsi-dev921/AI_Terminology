export type FlowNodeKind =
  | "process"
  | "io"
  | "decision"
  | "storage"
  | "gpu"
  | "user"
  | "token"
  | "metric"
  | "start"
  | "end"
  | "badge";

export type AnchorSide = "top" | "right" | "bottom" | "left";

export type Tone = "accent" | "cyan" | "violet" | "amber" | "rose" | "emerald" | "sky" | "muted";

export interface FlowNode {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: FlowNodeKind;
  label: string;
  sub?: string;
  tone?: Tone;
  /** Optional stage index (for highlighting active stage in the Lifecycle view) */
  stage?: number;
  /** Optional small top-left/top tag shown above or inside node (e.g. "STEP 1", "70B") */
  tag?: string;
  /** Plain-English explanation shown when hovering or clicking this node */
  explain: string;
  /** Optional dimmed visual state (e.g. dropped/wasted item) */
  dashed?: boolean;
  /** Override font size if needed */
  fontSize?: number;
}

export interface FlowEdge {
  id?: string;
  /** Either node id + anchor, or explicit coordinates */
  from: string;
  fromSide?: AnchorSide;
  fromOffset?: number; // -0.5..0.5 along side
  to: string;
  toSide?: AnchorSide;
  toOffset?: number;
  /** Optional explicit SVG path waypoints [x,y] between start and end */
  via?: [number, number][];
  /** Routing style when no explicit path is supplied */
  route?: "straight" | "elbow" | "curve";
  /** Label rendered as a clean pill along the edge */
  label?: string;
  /** Override label position [x,y] */
  labelAt?: [number, number];
  /** Visual role tone */
  tone?: Tone;
  /** Dashed connector (e.g. lookup, fallback, cache reference, boundary) */
  dashed?: boolean;
  /** Bidirectional arrowheads */
  both?: boolean;
  /** Animate flowing signal dot along the connector */
  flow?: boolean;
  /** Animation speed multiplier (1 = default ~2.4s) */
  speed?: number;
  /** Emphasis */
  emphasis?: "normal" | "strong" | "muted";
  /** Associated lifecycle stage */
  stage?: number;
  /** Draw arrowhead at end (default true) */
  arrow?: boolean;
}

export interface FlowGroup {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string;
  tone?: Tone;
  style?: "zone" | "lane" | "warn" | "good" | "bad";
}

export type FlowVisual =
  | {
      type: "rect";
      x: number;
      y: number;
      w: number;
      h: number;
      rx?: number;
      fill?: string;
      stroke?: string;
      dashed?: boolean;
      opacity?: number;
    }
  | {
      type: "text";
      x: number;
      y: number;
      text: string;
      size?: number;
      weight?: number;
      tone?: Tone | "dim" | "white";
      align?: "start" | "middle" | "end";
      mono?: boolean;
      opacity?: number;
    }
  | {
      type: "line";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      tone?: Tone | "dim";
      dashed?: boolean;
      width?: number;
      opacity?: number;
    }
  | {
      type: "bracket";
      x1: number;
      x2: number;
      y: number;
      height?: number;
      flip?: boolean; // true = points downward
      label: string;
      tone?: Tone;
    }
  | {
      type: "bar";
      x: number;
      y: number;
      w: number;
      h: number;
      pct: number; // 0..100
      tone: Tone;
      label?: string;
      value?: string;
    }
  | {
      type: "cells";
      x: number;
      y: number;
      cols: number;
      rows: number;
      cellW: number;
      cellH: number;
      gap?: number;
      /** Flat row-major array of cell tones (null/empty = blank slot) */
      data: (Tone | "empty" | "idle" | null)[];
      /** Optional single-character/short labels per cell */
      labels?: (string | null)[];
      rowLabels?: string[];
      colLabels?: string[];
    }
  | {
      type: "dots";
      x: number;
      y: number;
      w: number;
      h: number;
      cols: number;
      rows: number;
      filled: number;
      tone: Tone;
      emptyTone?: Tone;
    }
  | {
      type: "noise";
      x: number;
      y: number;
      w: number;
      h: number;
      level: number; // 0 (clean shape) .. 1 (pure noise)
      seed: number;
      tone: Tone;
    };

export interface FlowDiagramDef {
  width: number;
  height: number;
  title: string;
  subtitle: string;
  legend?: { label: string; tone: Tone; kind?: "box" | "diamond" | "cylinder" | "dashed" }[];
  groups?: FlowGroup[];
  visuals?: FlowVisual[];
  nodes: FlowNode[];
  edges: FlowEdge[];
}
