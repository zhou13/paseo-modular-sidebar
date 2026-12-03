import { describe, expect, it } from "vitest";
import {
  activeLayout, cardFields, cardPresets, cards, cardSettingsSchema, defaultCardSettings, editCustom, effectiveCard,
  fieldAlignFor, fieldRowFor, itemsOnRow, limitLabels, moveFieldInLayout, resetFieldConfig,
  setFieldFormat, setFieldRow, setRowCount, toggleField,
} from "../shared/cards";

describe("card settings", () => {
  it("defaults to Custom with the former Standard fields", () => {
    const settings = defaultCardSettings();
    expect(settings.mode).toBe("custom");
    expect(activeLayout(settings).fields).toContain("model");
    expect(activeLayout(settings).fields).not.toContain("subtasks");
    expect(settings.minimalOnPhones).toBe(true);
    expect(activeLayout(settings)).toMatchObject({
      rowCount: 4, fieldRows: {}, fieldAlign: {}, fieldOrder: [], fieldFormats: {}, leadingIcon: true, activeHighlight: "border",
    });
  });
  it("switches between Compact, Simple, Full and Custom without losing the custom fields", () => {
    const custom = toggleField(defaultCardSettings(), "subtasks");
    const full = { ...custom, mode: "full" as const };
    expect(activeLayout(full)).toEqual({
      fields: [...cardFields], labelLimit: "all", rowCount: 4, fieldRows: {}, fieldAlign: {}, fieldOrder: [],
      fieldFormats: {}, leadingIcon: true, activeHighlight: "border",
    });
    expect(activeLayout({ ...custom, mode: "simple" })).toEqual({
      fields: [...cardPresets.simple.fields], labelLimit: "1", rowCount: 4, fieldRows: {}, fieldAlign: {}, fieldOrder: [],
      fieldFormats: {}, leadingIcon: true, activeHighlight: "border",
    });
    expect(activeLayout({ ...custom, mode: "compact" })).toEqual({
      fields: ["links"], labelLimit: "1", rowCount: 1, fieldRows: { links: 1 },
      fieldAlign: {}, fieldOrder: [], fieldFormats: { links: ["pr_icon", "ci_icon"] },
      leadingIcon: false, activeHighlight: "fill",
    });
    expect(activeLayout({ ...full, mode: "custom" }).fields).toContain("subtasks");
  });
  it("edits Custom starting from the fields on screen", () => {
    const fromFull = toggleField({ ...defaultCardSettings(), mode: "full" }, "model");
    expect(fromFull.mode).toBe("custom");
    expect(fromFull.custom.fields).toEqual(cardFields.filter((field) => field !== "model"));
    const limited = editCustom({ ...defaultCardSettings(), mode: "simple" }, (layout) => ({ ...layout, labelLimit: "2" }));
    expect(limited).toMatchObject({ mode: "custom", custom: { fields: [...cardPresets.simple.fields], labelLimit: "2" } });
  });
  it("keeps fields in display order and drops unknown or broken values", () => {
    expect(cardSettingsSchema.parse({ custom: { fields: ["lastActivity", "contextRing", "branch"] } }).custom.fields).toEqual(["branch", "lastActivity"]);
    expect(cardSettingsSchema.parse({ mode: "huge", custom: "broken", minimalOnPhones: "yes" })).toEqual(defaultCardSettings());
    expect(cardSettingsSchema.parse({ custom: { rowCount: 99, fieldRows: { host: 1, branch: 9, bogey: 2 }, activeHighlight: "neon" } }).custom)
      .toMatchObject({ rowCount: 4, fieldRows: { host: 1 }, activeHighlight: "border" });
  });
  it("configures row count, left/right alignment, ordering, formats and migrates v1 card settings", async () => {
    expect(cards.version).toBe(2);
    const v1 = { mode: "custom", custom: { fields: ["host", "branch"], labelLimit: "2" }, minimalOnPhones: false };
    const migratedV1 = await cards.migrate!(v1, 1) as ReturnType<typeof defaultCardSettings>;
    expect(migratedV1.custom).toEqual({
      fields: ["host", "branch"], labelLimit: "2", rowCount: 4, fieldRows: {}, fieldAlign: {}, fieldOrder: [],
      fieldFormats: {}, leadingIcon: true, activeHighlight: "border",
    });

    let next = setRowCount(defaultCardSettings(), 1);
    expect(next.custom.rowCount).toBe(1);
    expect(effectiveCard(next, false, "3").titleLines).toBe("1");
    next = setFieldRow(next, "host", 1, "left");
    next = setFieldRow(next, "links", 1, "right");
    expect(fieldAlignFor(next.custom.fieldAlign, "host", 1)).toBe("left");
    expect(itemsOnRow(next.custom.fields, next.custom.fieldRows, 1, { fieldAlign: next.custom.fieldAlign, align: "left" })).toEqual(["title", "host"]);
    expect(itemsOnRow(next.custom.fields, next.custom.fieldRows, 1, { fieldAlign: next.custom.fieldAlign, align: "right" })).toEqual(["links", "lastActivity"]);
    // Move host after links on line 1 right, then format links to just pr_icon.
    next = moveFieldInLayout(next, "host", "links", "after");
    expect(itemsOnRow(next.custom.fields, next.custom.fieldRows, 1, {
      fieldAlign: next.custom.fieldAlign, align: "right", fieldOrder: next.custom.fieldOrder,
    })).toEqual(["links", "host", "lastActivity"]);
    next = setFieldRow(next, "branch", 2, "right");
    expect(fieldAlignFor(next.custom.fieldAlign, "branch", 2)).toBe("right");
    next = setFieldFormat(next, "links", ["pr_icon"]);
    expect(next.custom.fieldFormats.links).toEqual(["pr_icon"]);
    next = resetFieldConfig(next, "links");
    expect(next.custom.fieldFormats.links).toBeUndefined();
    // Resetting a field's config keeps its row and alignment untouched.
    expect(fieldRowFor(next.custom.fieldRows, "links")).toBe(1);
    expect(fieldAlignFor(next.custom.fieldAlign, "links", 1)).toBe("right");
    // Turning on a field in 1-line mode places it on line 1 so it is immediately visible.
    next = setRowCount(next, 1);
    next = toggleField(next, "subtasks");
    expect(fieldRowFor(next.custom.fieldRows, "subtasks")).toBe(1);
    // Title defaults to Line 1 Left and can be moved to another side or row, clamped when rowCount shrinks.
    expect(fieldRowFor({}, "title")).toBe(1);
    expect(fieldAlignFor({}, "title", 1)).toBe("left");
    next = setFieldRow(next, "title", 2, "right");
    expect(fieldRowFor(next.custom.fieldRows, "title")).toBe(2);
    expect(fieldAlignFor(next.custom.fieldAlign, "title", 2)).toBe("right");
    next = setRowCount(next, 1);
    expect(fieldRowFor(next.custom.fieldRows, "title")).toBe(1);
  });
  it("uses the Compact card on phones (Android and iOS) by default, unless disabled", () => {
    const settings = { ...defaultCardSettings(), mode: "full" as const };
    expect(effectiveCard(settings, true, "2", "android").mode).toBe("compact");
    expect([...effectiveCard(settings, true, "2", "android").fields]).toEqual([...cardPresets.compact.fields]);
    expect(effectiveCard(settings, true, "2", "ios").mode).toBe("compact");
    // Desktop/web always respects the chosen View even in a narrow (compact) window.
    expect(effectiveCard(settings, true, "2", "web").mode).toBe("full");
    expect(effectiveCard(settings, false, "2", "web").fields.has("model")).toBe(true);
    expect(effectiveCard({ ...settings, minimalOnPhones: false }, true, "2", "android").fields.has("model")).toBe(true);
  });
  it("keeps Compact and Simple titles to one line while Full and Custom use the chosen title lines", () => {
    const settings = defaultCardSettings();
    expect(effectiveCard({ ...settings, mode: "compact" }, false, "3").titleLines).toBe("1");
    expect(effectiveCard({ ...settings, mode: "compact" }, false, "3").activeHighlight).toBe("fill");
    expect(effectiveCard({ ...settings, mode: "simple" }, false, "3").titleLines).toBe("1");
    expect(effectiveCard({ ...settings, mode: "full" }, false, "3").titleLines).toBe("3");
    expect(effectiveCard(settings, false, "all").titleLines).toBe("all");
    expect(effectiveCard({ ...settings, minimalOnPhones: true }, true, "3", "android").titleLines).toBe("1");
  });
  it("limits labels and counts the rest", () => {
    expect(limitLabels(["a", "b", "c"], "2")).toEqual({ shown: ["a", "b"], hidden: 1 });
    expect(limitLabels(["a", "b"], "all")).toEqual({ shown: ["a", "b"], hidden: 0 });
  });
});
