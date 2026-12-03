import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";
import { normalizeFieldFormats, type FieldFormats } from "./field-format";
import type { IdentityColor } from "./identity-colors";

export type { FieldFormats } from "./field-format";

// Card fields in display order. Paseo exposes no context usage or plan data to plugins, so those are absent.
export const cardFields = [
  "host", "agentBrand", "model", "thinking", "project", "projectIcon", "workspaceName", "branch", "gitStatus",
  "folder", "fullPath", "labels", "links", "notes", "subtasks", "timer", "lastActivity",
] as const;
export type CardField = typeof cardFields[number];
export const cardFieldLabels: Record<CardField, string> = {
  host: "Host", agentBrand: "Agent brand mark", model: "Model", thinking: "Thinking level", project: "Project", projectIcon: "Project icon",
  workspaceName: "Workspace name", branch: "Branch", gitStatus: "Git status", folder: "Folder", fullPath: "Full path",
  labels: "Labels", links: "Linked PRs and issues", notes: "Notes", subtasks: "Subtask summary",
  timer: "Timer / finished at", lastActivity: "Last activity",
};

// Every field that renders on one of the workspace card's lines (projectIcon controls the leading icon beside the title).
export const rowAssignableFields: readonly CardField[] = cardFields.filter((field) => field !== "projectIcon");
// Title is always present on a row and can be positioned on any line/side alongside other fields.
export type LayoutItem = CardField | "title";
export const layoutItems: readonly LayoutItem[] = ["title", ...rowAssignableFields];
export const layoutItemLabels: Record<LayoutItem, string> = { ...cardFieldLabels, title: "Title" };

// Each field's color on the card, from Paseo's identity palette. Labels use their own label colors.
export const fieldColors: Partial<Record<CardField | "issues", IdentityColor>> = {
  host: "blue", project: "emerald", projectIcon: "emerald", workspaceName: "emerald", agentBrand: "violet", model: "violet", thinking: "violet",
  branch: "sky", gitStatus: "sky", folder: "amber", fullPath: "amber", subtasks: "teal", links: "indigo", issues: "pink",
  timer: "orange",
};
// Last activity and notes stay grey, like the time in Paseo's own list.

export const rowCountOptions = [1, 2, 3, 4] as const;
export type RowCount = typeof rowCountOptions[number];
export const fieldAlignments = ["left", "right"] as const;
export type FieldAlign = typeof fieldAlignments[number];
export const fieldAlignLabels: Record<FieldAlign, string> = { left: "Left", right: "Right" };
export const activeHighlightModes = ["fill", "border"] as const;
export type ActiveHighlightMode = typeof activeHighlightModes[number];
export const activeHighlightLabels: Record<ActiveHighlightMode, string> = { fill: "Fill", border: "Border" };
export const labelLimits = ["1", "2", "3", "all"] as const;
export type LabelLimit = typeof labelLimits[number];
export const titleLineOptions = ["1", "2", "3", "4", "all"] as const;
export type TitleLines = typeof titleLineOptions[number];

// Natural line for each layout item when no explicit row assignment is stored.
export function defaultFieldRow(field: LayoutItem): RowCount {
  if (field === "title" || field === "lastActivity") return 1;
  if (field === "labels") return 3;
  if (field === "notes") return 4;
  return 2;
}

// Title sits on the left by default; other Line 1 fields sit on the right; detail lines sit on the left.
export function defaultFieldAlign(field: LayoutItem, row: RowCount): FieldAlign {
  if (field === "title") return "left";
  return row === 1 ? "right" : "left";
}

export function fieldRowFor(fieldRows: Partial<Record<LayoutItem, RowCount>> | undefined, field: LayoutItem): RowCount {
  const chosen = fieldRows?.[field];
  return chosen === 1 || chosen === 2 || chosen === 3 || chosen === 4 ? chosen : defaultFieldRow(field);
}

export function fieldAlignFor(
  fieldAlign: Partial<Record<LayoutItem, FieldAlign>> | undefined,
  field: LayoutItem,
  row: RowCount,
): FieldAlign {
  const chosen = fieldAlign?.[field];
  return chosen === "left" || chosen === "right" ? chosen : defaultFieldAlign(field, row);
}

// Full ordered list of layout items, putting any custom-ordered items in their chosen order first.
export function effectiveFieldOrder(fieldOrder: readonly LayoutItem[] | undefined): LayoutItem[] {
  const seen = new Set<LayoutItem>();
  const out: LayoutItem[] = [];
  for (const item of fieldOrder ?? []) {
    if (layoutItems.includes(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  for (const item of layoutItems) {
    if (!seen.has(item)) out.push(item);
  }
  return out;
}

// Enabled items (including Title) assigned to a specific row (1..4), optionally filtered by left/right side.
export function itemsOnRow(
  fields: ReadonlySet<CardField> | readonly CardField[],
  fieldRows: Partial<Record<LayoutItem, RowCount>> | undefined,
  row: RowCount,
  options?: { fieldAlign?: Partial<Record<LayoutItem, FieldAlign>>; align?: FieldAlign; fieldOrder?: readonly LayoutItem[]; rowCount?: RowCount },
): LayoutItem[] {
  const has = fields instanceof Set ? (field: CardField) => fields.has(field) : (field: CardField) => (fields as readonly CardField[]).includes(field);
  const ordered = effectiveFieldOrder(options?.fieldOrder);
  const maxRow = options?.rowCount ?? 4;
  return ordered.filter((item) => {
    if (item !== "title" && !has(item)) return false;
    const itemRow = item === "title" ? (Math.min(fieldRowFor(fieldRows, "title"), maxRow) as RowCount) : fieldRowFor(fieldRows, item);
    if (itemRow !== row) return false;
    if (options?.align && fieldAlignFor(options.fieldAlign, item, itemRow) !== options.align) return false;
    return true;
  });
}

// Compact, Simple and Full are fixed presets; Custom is the user's own layout, kept while they switch modes.
export const cardModes = ["compact", "simple", "full", "custom"] as const;
export type CardMode = typeof cardModes[number];
export const cardModeLabels: Record<CardMode, string> = { compact: "Compact", simple: "Simple", full: "Full", custom: "Custom" };
export type FieldRows = Partial<Record<LayoutItem, RowCount>>;
export type FieldAlignMap = Partial<Record<LayoutItem, FieldAlign>>;
export type CardLayout = {
  fields: CardField[];
  labelLimit: LabelLimit;
  rowCount: RowCount;
  fieldRows: FieldRows;
  fieldAlign: FieldAlignMap;
  fieldOrder: LayoutItem[];
  fieldFormats: FieldFormats;
  leadingIcon: boolean;
  activeHighlight: ActiveHighlightMode;
};

// Field lists are always kept in display order.
const inOrder = (fields: readonly CardField[]) => cardFields.filter((field) => fields.includes(field));
export const cardPresets: Record<Exclude<CardMode, "custom">, {
  fields: readonly CardField[];
  labelLimit: LabelLimit;
  rowCount: RowCount;
  fieldRows: FieldRows;
  fieldAlign: FieldAlignMap;
  fieldOrder: readonly LayoutItem[];
  fieldFormats: FieldFormats;
  leadingIcon: boolean;
  activeHighlight: ActiveHighlightMode;
}> = {
  compact: {
    fields: inOrder(["links"]),
    labelLimit: "1",
    rowCount: 1,
    fieldRows: { links: 1 },
    fieldAlign: {},
    fieldOrder: [],
    fieldFormats: { links: ["pr_icon", "ci_icon"] },
    leadingIcon: false,
    activeHighlight: "fill",
  },
  simple: {
    fields: inOrder(["host", "projectIcon", "project", "labels", "links", "lastActivity"]),
    labelLimit: "1",
    rowCount: 4,
    fieldRows: {},
    fieldAlign: {},
    fieldOrder: [],
    fieldFormats: {},
    leadingIcon: true,
    activeHighlight: "border",
  },
  full: {
    fields: cardFields,
    labelLimit: "all",
    rowCount: 4,
    fieldRows: {},
    fieldAlign: {},
    fieldOrder: [],
    fieldFormats: {},
    leadingIcon: true,
    activeHighlight: "border",
  },
};
const defaultCustom = (): CardLayout => ({
  fields: inOrder(["host", "agentBrand", "model", "projectIcon", "project", "branch", "gitStatus", "labels", "links", "notes", "lastActivity"]),
  labelLimit: "3",
  rowCount: 4,
  fieldRows: {},
  fieldAlign: {},
  fieldOrder: [],
  fieldFormats: {},
  leadingIcon: true,
  activeHighlight: "border",
});

function normalizeFieldRows(fieldRows: FieldRows): FieldRows {
  const next: FieldRows = {};
  for (const item of layoutItems) {
    const row = fieldRows[item];
    if ((row === 1 || row === 2 || row === 3 || row === 4) && row !== defaultFieldRow(item)) next[item] = row;
  }
  return next;
}
function normalizeFieldAlign(fieldAlign: FieldAlignMap, fieldRows: FieldRows): FieldAlignMap {
  const next: FieldAlignMap = {};
  for (const item of layoutItems) {
    const align = fieldAlign[item];
    const row = fieldRowFor(fieldRows, item);
    if ((align === "left" || align === "right") && align !== defaultFieldAlign(item, row)) next[item] = align;
  }
  return next;
}
function normalizeFieldOrder(fieldOrder: readonly LayoutItem[]): LayoutItem[] {
  const valid: LayoutItem[] = [];
  for (const item of fieldOrder) {
    if (layoutItems.includes(item) && !valid.includes(item)) valid.push(item);
  }
  const full = effectiveFieldOrder(valid);
  return full.every((item, index) => item === layoutItems[index]) ? [] : valid;
}

const fieldsSchema = z.array(z.string()).transform((fields) => cardFields.filter((field) => fields.includes(field)));
const rowCountSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).catch(4).default(4);
const fieldRowsSchema = z.record(z.string(), z.unknown()).transform((entries) => {
  const valid: FieldRows = {};
  for (const item of layoutItems) {
    const value = entries[item];
    if ((value === 1 || value === 2 || value === 3 || value === 4) && value !== defaultFieldRow(item)) valid[item] = value;
  }
  return valid;
}).catch({}).default({});
const fieldAlignSchema = z.record(z.string(), z.unknown()).transform((entries) => {
  const valid: FieldAlignMap = {};
  for (const item of layoutItems) {
    const value = entries[item];
    if (value === "left" || value === "right") valid[item] = value;
  }
  return valid;
}).catch({}).default({});
const fieldOrderSchema = z.array(z.string()).transform((entries) =>
  normalizeFieldOrder(entries.filter((entry): entry is LayoutItem => layoutItems.includes(entry as LayoutItem))),
).catch([]).default([]);
const fieldFormatsSchema = z.record(z.string(), z.unknown()).transform((entries) =>
  normalizeFieldFormats(entries as FieldFormats),
).catch({}).default({});

const layoutSchema = z.object({
  fields: fieldsSchema.catch(() => defaultCustom().fields),
  labelLimit: z.enum(labelLimits).catch("3"),
  rowCount: rowCountSchema,
  fieldRows: fieldRowsSchema,
  fieldAlign: fieldAlignSchema,
  fieldOrder: fieldOrderSchema,
  fieldFormats: fieldFormatsSchema,
  leadingIcon: z.boolean().catch(true).default(true),
  activeHighlight: z.enum(activeHighlightModes).catch("border").default("border"),
}).transform((layout) => ({
  ...layout,
  fieldAlign: normalizeFieldAlign(layout.fieldAlign, layout.fieldRows),
}));
export const cardSettingsSchema = z.object({
  mode: z.enum(cardModes).catch("custom").default("custom"),
  custom: layoutSchema.catch(defaultCustom).default(defaultCustom),
  minimalOnPhones: z.boolean().catch(true).default(true),
});
export type CardSettings = z.infer<typeof cardSettingsSchema>;
export const defaultCardSettings = (): CardSettings => cardSettingsSchema.parse({});

// Shared by the installation's clients; title lines are kept per device with the other preferences.
// Version 2 added Compact view, row layout (rowCount, fieldRows, fieldAlign, fieldOrder), fieldFormats, leadingIcon, and activeHighlight.
export const cards = defineSettings({ id: "cards", scope: "host", version: 2, schema: cardSettingsSchema,
  migrate: (values) => cardSettingsSchema.parse(values) });

// The fields, line count, row assignments, alignment, formats and label limit the chosen mode draws.
export function activeLayout(settings: CardSettings): CardLayout {
  if (settings.mode === "custom") return settings.custom;
  const preset = cardPresets[settings.mode];
  return {
    fields: [...preset.fields],
    labelLimit: preset.labelLimit,
    rowCount: preset.rowCount,
    fieldRows: { ...preset.fieldRows },
    fieldAlign: { ...preset.fieldAlign },
    fieldOrder: [...preset.fieldOrder],
    fieldFormats: Object.fromEntries(Object.entries(preset.fieldFormats).map(([k, v]) => [k, [...(v ?? [])]])),
    leadingIcon: preset.leadingIcon,
    activeHighlight: preset.activeHighlight,
  };
}
// Editing any layout property edits Custom, starting from what is on screen.
export function editCustom(settings: CardSettings, edit: (layout: CardLayout) => CardLayout): CardSettings {
  const next = edit(activeLayout(settings));
  const fieldRows = normalizeFieldRows(next.fieldRows);
  return {
    ...settings,
    mode: "custom",
    custom: {
      fields: cardFields.filter((field) => next.fields.includes(field)),
      labelLimit: next.labelLimit,
      rowCount: next.rowCount,
      fieldRows,
      fieldAlign: normalizeFieldAlign(next.fieldAlign, fieldRows),
      fieldOrder: normalizeFieldOrder(next.fieldOrder),
      fieldFormats: normalizeFieldFormats(next.fieldFormats),
      leadingIcon: next.leadingIcon,
      activeHighlight: next.activeHighlight,
    },
  };
}
export function toggleField(settings: CardSettings, field: CardField, targetRow?: RowCount, targetAlign?: FieldAlign): CardSettings {
  return editCustom(settings, (layout) => {
    const enabled = layout.fields.includes(field);
    if (enabled) return { ...layout, fields: layout.fields.filter((item) => item !== field) };
    const nextFields = [...layout.fields, field];
    if (field === "projectIcon") return { ...layout, fields: nextFields, leadingIcon: true };
    const currentRow = fieldRowFor(layout.fieldRows, field);
    const assigned = targetRow ?? (currentRow > layout.rowCount ? layout.rowCount : currentRow);
    const align = targetAlign ?? defaultFieldAlign(field, assigned);
    return {
      ...layout,
      fields: nextFields,
      fieldRows: { ...layout.fieldRows, [field]: assigned },
      fieldAlign: { ...layout.fieldAlign, [field]: align },
    };
  });
}
export function setFieldRow(settings: CardSettings, item: LayoutItem, row: RowCount, align?: FieldAlign): CardSettings {
  if (item === "projectIcon") return settings;
  return editCustom(settings, (layout) => {
    const nextAlign = align ?? defaultFieldAlign(item, row);
    const fields = item === "title" || layout.fields.includes(item) ? layout.fields : [...layout.fields, item];
    return {
      ...layout,
      fields,
      rowCount: row > layout.rowCount ? row : layout.rowCount,
      fieldRows: { ...layout.fieldRows, [item]: row },
      fieldAlign: { ...layout.fieldAlign, [item]: nextAlign },
    };
  });
}
// Moves a dragged layout item (field or Title) into the target item's row and side, placed immediately before or after it.
export function moveFieldInLayout(
  settings: CardSettings,
  dragged: LayoutItem,
  target: LayoutItem,
  position: "before" | "after",
): CardSettings {
  if (dragged === target || dragged === "projectIcon" || target === "projectIcon") return settings;
  return editCustom(settings, (layout) => {
    const row = fieldRowFor(layout.fieldRows, target);
    const align = fieldAlignFor(layout.fieldAlign, target, row);
    const order = effectiveFieldOrder(layout.fieldOrder).filter((item) => item !== dragged);
    const index = order.indexOf(target);
    if (index === -1) return layout;
    order.splice(position === "before" ? index : index + 1, 0, dragged);
    const fields = dragged === "title" || layout.fields.includes(dragged) ? layout.fields : [...layout.fields, dragged];
    return {
      ...layout,
      fields,
      rowCount: row > layout.rowCount ? row : layout.rowCount,
      fieldRows: { ...layout.fieldRows, [dragged]: row },
      fieldAlign: { ...layout.fieldAlign, [dragged]: align },
      fieldOrder: order,
    };
  });
}
export function setFieldFormat(settings: CardSettings, field: CardField, parts: readonly string[]): CardSettings {
  return editCustom(settings, (layout) => ({
    ...layout,
    fieldFormats: { ...layout.fieldFormats, [field]: [...parts] },
  }));
}
export function resetFieldConfig(settings: CardSettings, field: CardField): CardSettings {
  return editCustom(settings, (layout) => {
    const fieldFormats = { ...layout.fieldFormats };
    delete fieldFormats[field];
    return {
      ...layout,
      fieldFormats,
      labelLimit: field === "labels" ? defaultCustom().labelLimit : layout.labelLimit,
    };
  });
}
export function setRowCount(settings: CardSettings, rowCount: RowCount): CardSettings {
  return editCustom(settings, (layout) => {
    const titleRow = fieldRowFor(layout.fieldRows, "title");
    const fieldRows = titleRow > rowCount ? { ...layout.fieldRows, title: rowCount } : layout.fieldRows;
    return { ...layout, rowCount, fieldRows };
  });
}
// What a card draws: phones (Android/iOS or compact layouts) use the Compact view by default when enabled.
// Compact, Simple, and 1-line rows always keep the title to one line; others use the device's Title lines setting.
export function titleLinesFor(mode: CardMode, chosen: TitleLines, rowCount: RowCount = 4): TitleLines {
  return mode === "compact" || mode === "simple" || rowCount === 1 ? "1" : chosen;
}
export function effectiveCard(
  settings: CardSettings,
  compact: boolean,
  titleLines: TitleLines = "2",
  platform?: "ios" | "android" | "web",
): {
  mode: CardMode;
  fields: ReadonlySet<CardField>;
  labelLimit: LabelLimit;
  titleLines: TitleLines;
  rowCount: RowCount;
  fieldRows: FieldRows;
  fieldAlign: FieldAlignMap;
  fieldOrder: LayoutItem[];
  fieldFormats: FieldFormats;
  leadingIcon: boolean;
  activeHighlight: ActiveHighlightMode;
} {
  const onPhone = platform === "android" || platform === "ios";
  const mode = onPhone && settings.minimalOnPhones ? "compact" : settings.mode;
  const layout = activeLayout({ ...settings, mode });
  return {
    mode,
    fields: new Set(layout.fields),
    labelLimit: layout.labelLimit,
    titleLines: titleLinesFor(mode, titleLines, layout.rowCount),
    rowCount: layout.rowCount,
    fieldRows: layout.fieldRows,
    fieldAlign: layout.fieldAlign,
    fieldOrder: layout.fieldOrder,
    fieldFormats: layout.fieldFormats,
    leadingIcon: layout.leadingIcon,
    activeHighlight: layout.activeHighlight,
  };
}
export function limitLabels<T>(labels: readonly T[], limit: LabelLimit): { shown: T[]; hidden: number } {
  const count = limit === "all" ? labels.length : Number(limit);
  return { shown: labels.slice(0, count), hidden: Math.max(0, labels.length - count) };
}
