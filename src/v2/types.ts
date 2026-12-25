export type IsoTone = "sky" | "amber" | "sage" | "lavender" | "rose" | "slate";

export type IsoKind = "slab" | "server" | "db" | "router" | "crowd" | "token" | "panel";

export interface IsoEntity {
  id: string;
  kind: IsoKind;
  /** Center X, Y inside the 760x420 SVG canvas */
  x: number;
  y: number;
  /** Optional width/height scale (default 1) */
  w?: number;
  h?: number;
  tone: IsoTone;
  label: string;
  sub?: string;
  /** Optional small floating pill badge above entity */
  pill?: string;
  pillTone?: IsoTone;
  /** Optional live utilization bar (0..100) for server nodes */
  util?: number;
  /** Optional lines of text inside panel cards */
  lines?: string[];
  /** Optional dashed/faded state (e.g. cached, dropped, idle) */
  faded?: boolean;
  /** Mark as newly introduced on this step for entrance animation */
  isNew?: boolean;
}

export interface IsoLink {
  id: string;
  from: string;
  to: string;
  tone?: IsoTone;
  label?: string;
  dashed?: boolean;
  /** Animate forward packet dot */
  flow?: boolean;
  /** Animate return response dot */
  back?: boolean;
  /** Optional vertical arc bend in px (negative curves upward) */
  arc?: number;
  /** Mark as newly introduced on this step */
  isNew?: boolean;
}

export interface IsoMetric {
  label: string;
  value: string;
  state?: "default" | "changed" | "good" | "bad";
}

export interface IsoDiffItem {
  kind: "+" | "~" | "-";
  text: string;
}

export type StepCategory = "PROBLEM" | "CONCEPT" | "MECHANISM" | "NUMBERS" | "TRADE-OFF" | "CHECK" | "RECAP";

export interface V2Step {
  title: string;
  category: StepCategory;
  body: string;
  callout?: {
    label: "KEY IDEA" | "ANALOGY" | "WATCH OUT" | "ANCHOR MATH";
    tone: "amber" | "sky" | "rose" | "sage";
    text: string;
  };
  /** Optional extra bullet list (used on trade-offs) */
  bullets?: string[];
  /** Render the lesson's interactive check question inside the rail */
  isCheck?: boolean;
  /** Render the lesson's connected topics inside the rail */
  isRecap?: boolean;
  /** Git-style delta list showing what changed on the canvas */
  diff: IsoDiffItem[];
  /** Top HUD metric chips */
  metrics: IsoMetric[];
  /** Isometric scene snapshot for this step */
  entities: IsoEntity[];
  links: IsoLink[];
  /** Optional legend overrides */
  legend?: { label: string; tone: IsoTone }[];
}

export interface V2LessonScript {
  id: string;
  objectives: string[];
  steps: V2Step[];
}
