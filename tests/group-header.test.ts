import { expect, it } from "vitest";
import { effectiveGroupSpacing, GROUP_HEADER, GROUP_METRICS, groupSpacingModes, stickyTop, SUBGROUP_HEADER } from "../shared/group-header";

it("makes subgroup headers about a fifth shorter, and pins each header below the ones above it", () => {
  expect(SUBGROUP_HEADER.height / GROUP_HEADER.height).toBeCloseTo(0.8, 1);
  // Each height is its line, its padding above and below, and a 1px border top and bottom.
  for (const header of [GROUP_HEADER, SUBGROUP_HEADER]) expect(header.line + header.padding * 2 + 2).toBe(header.height);
  expect([0, 1, 2, 3].map(stickyTop)).toEqual([0, 42, 76, 110]);
  for (const mode of groupSpacingModes) {
    const metrics = GROUP_METRICS[mode];
    for (const header of [metrics.header, metrics.subgroup]) expect(header.line + header.padding * 2 + 2).toBe(header.height);
  }
  expect([0, 1, 2].map((depth) => stickyTop(depth, "compact"))).toEqual([0, 28, 52]);
  expect([0, 1, 2].map((depth) => stickyTop(depth, "relaxed"))).toEqual([0, 48, 88]);
  expect(effectiveGroupSpacing("normal", "compact")).toBe("compact");
  expect(effectiveGroupSpacing("relaxed", "compact")).toBe("compact");
  expect(effectiveGroupSpacing("relaxed", "custom")).toBe("relaxed");
});
