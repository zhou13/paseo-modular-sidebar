import { expect, it } from "vitest";
import {
  chipOrder, defaultToolbarHidden, defaultToolbarLabels, firstLineCount, hiddenToolbarItems, isToolbarDefault, moveChip, shiftChip,
  toggleToolbarItem, toolbarChips, toolbarItems, visibleChips,
} from "../shared/toolbar";
import { preferences, preferencesSchema } from "../shared/organization";

it("keeps a saved chip order, dropping unknown chips and adding missing ones at the end", () => {
  expect(chipOrder([])).toEqual([...toolbarChips]);
  expect(chipOrder(["sort", "bogus", "search", "sort"])).toEqual(["sort", "search", "filters", "saved", "view", "group"]);
});

it("moves a chip before or after another, or shifts it one step", () => {
  expect(moveChip([], "sort", "search", "before")).toEqual(["sort", "search", "filters", "saved", "view", "group"]);
  expect(moveChip([], "search", "sort", "after")).toEqual(["filters", "saved", "view", "group", "sort", "search"]);
  expect(moveChip([], "filters", "saved", "after")).toEqual(["search", "saved", "filters", "view", "group", "sort"]);
  expect(moveChip([], "view", "view", "before")).toEqual([...toolbarChips]);
  expect(shiftChip([], "search", -1)).toEqual([...toolbarChips]);
  expect(shiftChip([], "sort", 1)).toEqual([...toolbarChips]);
  expect(shiftChip([], "filters", -1)).toEqual(["filters", "search", "saved", "view", "group", "sort"]);
  expect(shiftChip([], "filters", 1)).toEqual(["search", "saved", "filters", "view", "group", "sort"]);
});

it("normalizes hidden toolbar items, toggles them, filters visible chips, and detects default state", () => {
  expect(hiddenToolbarItems(["bogus", "sort", "search", "sort"])).toEqual(["search", "sort"]);
  expect(toggleToolbarItem([], "filters")).toEqual(["filters"]);
  expect(toggleToolbarItem(["filters", "history"], "filters")).toEqual(["history"]);
  expect(visibleChips(["sort", "search"], ["filters", "saved", "history"])).toEqual(["sort", "search", "view", "group"]);
  expect(isToolbarDefault([], defaultToolbarHidden, defaultToolbarLabels)).toBe(true);
  expect(isToolbarDefault([...toolbarChips], ["collapseAll", "history"], false)).toBe(true);
  expect(isToolbarDefault(["sort"], defaultToolbarHidden, false)).toBe(false);
  expect(isToolbarDefault([], ["search"], false)).toBe(false);
  expect(isToolbarDefault([], [], false)).toBe(false);
  expect(isToolbarDefault([], defaultToolbarHidden, true)).toBe(false);
  expect(toolbarItems).toContain("history");
  expect(toolbarItems).toContain("collapseAll");
});

it("remembers the chip order, hidden items and labels on the device, with icon-only chips and optional icon buttons hidden by default", async () => {
  expect(preferences.version).toBeGreaterThanOrEqual(5);
  expect(preferencesSchema.parse({})).toMatchObject({ toolbarOrder: [], toolbarHidden: ["history", "collapseAll"], toolbarLabels: false, stickyHeaders: true, linksInPaseo: true });
  expect(preferencesSchema.parse({ stickyHeaders: false }).stickyHeaders).toBe(false);
  expect(preferencesSchema.parse({ stickyHeaders: "yes" }).stickyHeaders).toBe(true);
  expect(preferencesSchema.parse({ toolbarLabels: "nope", toolbarOrder: "bad", toolbarHidden: "bad" })).toMatchObject({ toolbarOrder: [], toolbarHidden: ["history", "collapseAll"], toolbarLabels: false });
  const migrated = await preferences.migrate!({ collapsed: ["x"], groupColorFill: "header" }, 3) as Record<string, unknown>;
  expect(migrated).toMatchObject({ collapsed: ["x"], groupColorFill: "header", toolbarHidden: ["history", "collapseAll"], toolbarLabels: false });
});

it("fits as many chips beside the icon buttons as there is room for, and wraps the rest below", () => {
  // With a 320px toolbar and 72px of icons, the first three chips fit (238px <= 244px); the fourth would need 308px.
  expect(firstLineCount([80, 70, 80, 66, 70], 320, 72, 4)).toBe(3);
  expect(firstLineCount([60, 60], 320, 72, 4)).toBe(2);
  // Before the first layout, every chip stays on the first line so each can be measured.
  expect(firstLineCount([80, undefined, 80], 320, 72, 4)).toBe(3);
  expect(firstLineCount([80, 80], 0, 72, 4)).toBe(2);
  expect(firstLineCount([80, 80], 320, undefined, 4)).toBe(2);
  // A single chip wider than the remaining room wraps below instead of crowding the icons.
  expect(firstLineCount([180], 200, 72, 4)).toBe(0);
});
