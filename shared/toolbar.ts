// The toolbar chips, in their default order.
export const toolbarChips = ["search", "filters", "saved", "view", "group", "sort"] as const;
export type ToolbarChip = typeof toolbarChips[number];

// The optional icon buttons beside the chips.
export const toolbarButtons = ["history", "collapseAll"] as const;
export type ToolbarButton = typeof toolbarButtons[number];

// Every customizable toolbar item: chips first, then icon buttons. The ⋯ menu always stays visible.
export const toolbarItems = [...toolbarChips, ...toolbarButtons] as const;
export type ToolbarItem = typeof toolbarItems[number];

// By default, Back & forward and Collapse all stay hidden, and chips render icon-only for a compact single-line bar.
export const defaultToolbarHidden: readonly ToolbarItem[] = ["history", "collapseAll"];
export const defaultToolbarLabels = false;

export const toolbarItemLabels: Record<ToolbarItem, string> = {
  search: "Search",
  filters: "Filters",
  saved: "Saved",
  view: "View",
  group: "Group",
  sort: "Sort",
  history: "Back & forward",
  collapseAll: "Collapse all",
};

export const toolbarItemIcons: Record<ToolbarItem, string> = {
  search: "Search",
  filters: "ListFilter",
  saved: "Bookmark",
  view: "LayoutList",
  group: "Layers",
  sort: "ArrowUpDown",
  history: "ArrowLeft",
  collapseAll: "ChevronsDownUp",
};

// A saved order with unknown chips dropped and any missing ones added at the end, so new chips always appear.
export function chipOrder(saved: readonly string[]): ToolbarChip[] {
  const known = saved.filter((chip): chip is ToolbarChip => (toolbarChips as readonly string[]).includes(chip));
  const seen = new Set(known);
  return [...seen, ...toolbarChips.filter((chip) => !seen.has(chip))];
}

// Moves a chip before or after another in the toolbar.
export function moveChip(order: readonly string[], chip: ToolbarChip, target: ToolbarChip, position: "before" | "after"): ToolbarChip[] {
  const list = chipOrder(order);
  if (chip === target) return list;
  const rest = list.filter((item) => item !== chip);
  const index = rest.indexOf(target);
  rest.splice(position === "before" ? index : index + 1, 0, chip);
  return rest;
}

// Moves a chip one step earlier (-1) or later (+1) in the order.
export function shiftChip(order: readonly string[], chip: ToolbarChip, direction: -1 | 1): ToolbarChip[] {
  const list = chipOrder(order);
  const index = list.indexOf(chip);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= list.length) return list;
  [list[index], list[target]] = [list[target], list[index]];
  return list;
}

// Normalizes saved hidden item IDs, dropping unknown entries and duplicates in canonical order.
export function hiddenToolbarItems(saved: readonly string[]): ToolbarItem[] {
  const set = new Set(saved);
  return toolbarItems.filter((item) => set.has(item));
}

// Toggles whether a toolbar item is hidden.
export function toggleToolbarItem(hidden: readonly string[], item: ToolbarItem): ToolbarItem[] {
  const current = hiddenToolbarItems(hidden);
  return current.includes(item) ? current.filter((entry) => entry !== item) : hiddenToolbarItems([...current, item]);
}

// Visible chips in the user's chosen order.
export function visibleChips(order: readonly string[], hidden: readonly string[]): ToolbarChip[] {
  const hiddenSet = new Set(hiddenToolbarItems(hidden));
  return chipOrder(order).filter((chip) => !hiddenSet.has(chip));
}

// True when every toolbar setting matches its default (default chip order, Back & forward + Collapse all hidden, icon-only).
export function isToolbarDefault(order: readonly string[], hidden: readonly string[], labels: boolean): boolean {
  if (labels !== defaultToolbarLabels) return false;
  const normalizedHidden = hiddenToolbarItems(hidden);
  if (normalizedHidden.length !== defaultToolbarHidden.length
    || normalizedHidden.some((item, index) => item !== defaultToolbarHidden[index])) return false;
  const normalized = chipOrder(order);
  return normalized.every((chip, index) => chip === toolbarChips[index]);
}

// How many chips fit on a line beside icon buttons `iconsWidth` wide; the rest wrap below. Until every width is known
// (before the first layout; an undefined icons width), all chips count as fitting.
export function firstLineCount(chipWidths: readonly (number | undefined)[], rowWidth: number, iconsWidth: number | undefined, gap: number): number {
  if (!rowWidth || iconsWidth === undefined || chipWidths.some((width) => width === undefined)) return chipWidths.length;
  const room = rowWidth - iconsWidth - (iconsWidth > 0 ? gap : 0);
  let used = 0, fit = 0;
  for (const width of chipWidths as number[]) {
    const next = fit ? used + gap + width : width;
    if (next > room) break;
    used = next; fit++;
  }
  return fit;
}
