import { LEVEL1_FLOWS } from "./lessons/level1";
import { LEVEL2_FLOWS } from "./lessons/level2";
import { LEVEL3_FLOWS } from "./lessons/level3";
import { LEVEL4_FLOWS } from "./lessons/level4";
import { BONUS_FLOWS } from "./lessons/bonus";
import type { FlowDiagramDef } from "./types";

export const FLOW_DIAGRAMS: Record<string, FlowDiagramDef> = {
  ...LEVEL1_FLOWS,
  ...LEVEL2_FLOWS,
  ...LEVEL3_FLOWS,
  ...LEVEL4_FLOWS,
  ...BONUS_FLOWS,
};

export { FlowCanvas } from "./FlowCanvas";
export { LIFECYCLE_FLOW } from "./lifecycle";
export type { FlowDiagramDef } from "./types";
