// Group header heights and spacing presets, for pinning headers under one another:
// in Normal spacing, a top-level header is 42px (a 28px line, 6px padding above and below, a 1px border)
// and a subgroup's is about a fifth shorter, 34px (a 24px line, 4px padding).
export const groupSpacingModes = ["compact", "normal", "relaxed"] as const;
export type GroupSpacing = typeof groupSpacingModes[number];
export const groupSpacingLabels: Record<GroupSpacing, string> = {
  compact: "Compact",
  normal: "Normal",
  relaxed: "Relaxed",
};

export const GROUP_HEADER = { height: 42, line: 28, padding: 6 };
export const SUBGROUP_HEADER = { height: 34, line: 24, padding: 4 };

export type GroupHeaderSize = { height: number; line: number; padding: number };

export const GROUP_METRICS: Record<GroupSpacing, {
  header: GroupHeaderSize;
  subgroup: GroupHeaderSize;
  indent: number;
  rowPaddingY: number;
  rowMarginY: number;
  groupGap: number;
}> = {
  compact: {
    header: { height: 28, line: 20, padding: 3 },
    subgroup: { height: 24, line: 18, padding: 2 },
    indent: 8,
    rowPaddingY: 4,
    rowMarginY: 0,
    groupGap: 2,
  },
  normal: {
    header: GROUP_HEADER,
    subgroup: SUBGROUP_HEADER,
    indent: 10,
    rowPaddingY: 7,
    rowMarginY: 1,
    groupGap: 6,
  },
  relaxed: {
    header: { height: 48, line: 30, padding: 8 },
    subgroup: { height: 40, line: 26, padding: 6 },
    indent: 12,
    rowPaddingY: 9,
    rowMarginY: 2,
    groupGap: 12,
  },
};

// Compact view always tightens group headers and spacing to Compact; other views use the device's chosen spacing.
export function effectiveGroupSpacing(chosen: GroupSpacing, cardMode: string): GroupSpacing {
  return cardMode === "compact" ? "compact" : chosen;
}

// Where a header at this depth pins: below its top-level ancestor's header and every subgroup header between.
export function stickyTop(depth: number, spacing?: GroupSpacing): number {
  const metrics = (spacing && GROUP_METRICS[spacing]) || GROUP_METRICS.normal;
  return depth <= 0 ? 0 : metrics.header.height + (depth - 1) * metrics.subgroup.height;
}
