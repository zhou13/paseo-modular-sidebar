import { useSettings, type PluginSurfaceProps } from "@getpaseo/plugin/client";
import { Icon, SettingsAction, SettingsCard, SettingsSection, SettingsSwitch } from "@getpaseo/plugin/client/ui";
import { useState, type ReactNode } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import {
  activeHighlightLabels, activeHighlightModes, activeLayout, cardFieldLabels, cardFields, cardModeLabels, cardModes,
  cards, defaultCardSettings, editCustom, effectiveFieldOrder, fieldAlignFor, fieldAlignLabels, fieldColors,
  fieldRowFor, itemsOnRow, labelLimits, layoutItemLabels, moveFieldInLayout, resetFieldConfig, rowCountOptions,
  setFieldFormat, setFieldRow, setRowCount, titleLineOptions, titleLinesFor, toggleField, type CardField,
  type CardSettings, type FieldAlign, type LayoutItem, type RowCount,
} from "../shared/cards";
import {
  activeFieldParts, fieldPartSpecs, formatTemplateText, isDefaultFieldParts, moveFieldPart, toggleFieldPart,
  type FieldPartSpec,
} from "../shared/field-format";
import { effectiveGroupSpacing, GROUP_METRICS, groupSpacingLabels, groupSpacingModes } from "../shared/group-header";
import { identityText, isDarkSurface } from "../shared/identity-colors";
import { Segmented } from "./segmented";
import { Button } from "./controls";
import { preferences } from "../shared/organization";
import {
  chipOrder, defaultToolbarHidden, defaultToolbarLabels, hiddenToolbarItems, isToolbarDefault, moveChip, toggleToolbarItem,
  toolbarButtons, toolbarItemIcons, toolbarItemLabels, type ToolbarChip,
} from "../shared/toolbar";
import { WorkspaceCardView } from "./card";
import { sampleCard } from "./card-sample";
import type { Theme } from "./controls";
import { font } from "./typography";
import { useQueuedSave } from "./queued-save";
import { useBracketShortcuts } from "./paseo-shortcuts";
import { useDragDrop } from "./drag";

const mono = Platform.select({ ios: "Menlo", android: "monospace", default: "ui-monospace, SFMono-Regular, Menlo, monospace" });

// A settings row whose control sits beside the label on wide screens and below it on phones.
function Row({ theme, compact, title, hint, children }: { theme: Theme; compact: boolean; title: string; hint?: string; children: ReactNode }) {
  return <View style={{ flexDirection: compact ? "column" : "row", alignItems: compact ? "stretch" : "center", gap: 10, paddingVertical: 12 }}>
    <View style={{ flex: compact ? undefined : 1, gap: 3 }}>
      <Text style={{ color: theme.colors.foreground, fontSize: font.md }}>{title}</Text>
      {hint ? <Text style={{ color: theme.colors.foregroundMuted, fontSize: font.sm }}>{hint}</Text> : null}
    </View>
    {children}
  </View>;
}

// Merged toolbar chip control in settings: click toggles visibility, drag reorders among chips.
function DraggableToolbarChip({ theme, chip, order, on, disabled, onToggle, onReorder }: {
  theme: Theme; chip: ToolbarChip; order: readonly ToolbarChip[]; on: boolean; disabled: boolean;
  onToggle: () => void; onReorder: (next: ToolbarChip[]) => void;
}) {
  const dnd = useDragDrop({
    payload: disabled ? null : { kind: "chip", id: chip },
    label: toolbarItemLabels[chip],
    axis: "x",
    decide: disabled ? undefined : (payload, ratio) => payload.kind === "chip" && payload.id !== chip ? (ratio < 0.5 ? "before" : "after") : null,
    onDrop: (payload, position) => {
      if (payload.kind === "chip" && position !== "inside") onReorder(moveChip(order, payload.id as ToolbarChip, chip, position));
    },
  });
  return <View ref={dnd.ref} testID={`settings-toolbar-chip-${chip}`} style={{ position: "relative" }}>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on}
      accessibilityLabel={`Toolbar ${toolbarItemLabels[chip]}`} disabled={disabled} onPress={onToggle}
      style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1,
        opacity: disabled ? 0.45 : 1,
        borderColor: on ? theme.colors.accent : theme.colors.border, backgroundColor: on ? theme.colors.surface2 : "transparent" }}>
      {on ? <Icon name="Check" size={font.sm} color={theme.colors.accent} /> : null}
      <Icon name={toolbarItemIcons[chip]} size={font.sm} color={on ? theme.colors.foreground : theme.colors.foregroundMuted} />
      <Text style={{ color: on ? theme.colors.foreground : theme.colors.foregroundMuted, fontSize: font.sm }}>{toolbarItemLabels[chip]}</Text>
    </Pressable>
    {dnd.position === "before" || dnd.position === "after" ? <View testID="settings-chip-drop-line" pointerEvents="none"
      style={{ position: "absolute", top: 2, bottom: 2, width: 2, borderRadius: 1, backgroundColor: theme.colors.accent,
        ...(dnd.position === "before" ? { left: -5 } : { right: -5 }) }} /> : null}
  </View>;
}

// A draggable layout chip (Title or any enabled field) inside a line's Left or Right slot.
function DraggableFieldChip({ theme, dark, item, disabled, onReorder, onRemove }: {
  theme: Theme; dark: boolean; item: LayoutItem; disabled: boolean;
  onReorder: (dragged: LayoutItem, position: "before" | "after") => void; onRemove?: () => void;
}) {
  const dnd = useDragDrop({
    payload: disabled ? null : { kind: "cardField", field: item },
    label: layoutItemLabels[item],
    axis: "x",
    decide: disabled ? undefined : (payload, ratio) => payload.kind === "cardField" && payload.field !== item ? (ratio < 0.5 ? "before" : "after") : null,
    onDrop: (payload, position) => {
      if (payload.kind === "cardField" && position !== "inside") onReorder(payload.field as LayoutItem, position);
    },
  });
  const color = item === "title" ? undefined : fieldColors[item];
  return <View ref={dnd.ref} testID={`row-field-chip-${item}`} style={{ position: "relative" }}>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 8, paddingRight: onRemove ? 4 : 8, paddingVertical: 3,
      borderRadius: 999, borderWidth: 1, opacity: disabled ? 0.45 : 1,
      borderColor: theme.colors.border, backgroundColor: theme.colors.surface2 }}>
      {color ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: identityText(color, dark) }} /> : null}
      <Text style={{ color: theme.colors.foreground, fontSize: font.xs, fontWeight: item === "title" ? "600" : "400" }}>
        {layoutItemLabels[item]}
      </Text>
      {onRemove ? <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${layoutItemLabels[item]}`}
        disabled={disabled} onPress={onRemove} style={{ padding: 2 }}>
        <Icon name="X" size={font.xs} color={theme.colors.foregroundMuted} />
      </Pressable> : null}
    </View>
    {dnd.position === "before" || dnd.position === "after" ? <View testID="field-chip-drop-line" pointerEvents="none"
      style={{ position: "absolute", top: 2, bottom: 2, width: 2, borderRadius: 1, backgroundColor: theme.colors.accent,
        ...(dnd.position === "before" ? { left: -4 } : { right: -4 }) }} /> : null}
  </View>;
}

// One side (Left or Right) of a line in Row layout: click to target it for new fields, or drop a dragged chip here.
function RowSlotDropZone({ theme, row, align, selected, disabled, onSelect, onDropField, children, empty }: {
  theme: Theme; row: RowCount; align: FieldAlign; selected: boolean; disabled: boolean;
  onSelect: () => void; onDropField: (item: LayoutItem) => void; children: ReactNode; empty: boolean;
}) {
  const dnd = useDragDrop({
    payload: null,
    label: `Line ${row} ${fieldAlignLabels[align]}`,
    decide: disabled ? undefined : (payload) => payload.kind === "cardField" ? "inside" : null,
    onDrop: (payload) => { if (payload.kind === "cardField") onDropField(payload.field as LayoutItem); },
  });
  const highlighted = dnd.position === "inside";
  return <View ref={dnd.ref} testID={`row-layout-line-${row}-${align}`} style={{ flex: 1, minWidth: 110, borderRadius: 6, borderWidth: 1,
    borderStyle: empty && !highlighted && !selected ? "dashed" : "solid",
    borderColor: highlighted || selected ? theme.colors.accent : theme.colors.border,
    backgroundColor: highlighted ? theme.colors.surface2 : theme.colors.surface0,
    paddingHorizontal: 8, paddingVertical: 6, gap: 5 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Select line ${row} ${align}`} accessibilityState={{ selected }}
      onPress={onSelect} style={{ flexDirection: "row", alignItems: "center", justifyContent: align === "right" ? "flex-end" : "flex-start", gap: 6 }}>
      <Text style={{ color: selected ? theme.colors.accent : theme.colors.foregroundMuted, fontSize: font.xs - 1, fontWeight: "600" }}>
        {fieldAlignLabels[align]}{selected ? " · target" : ""}
      </Text>
    </Pressable>
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: align === "right" ? "flex-end" : "flex-start",
      gap: 5, minHeight: 22 }}>
      {children}
      {empty ? <Text style={{ color: theme.colors.foregroundMuted, fontSize: font.xs - 1 }}>Drop here</Text> : null}
    </View>
  </View>;
}

// A draggable + toggleable part chip inside a field's format editor (e.g. {pr_icon}, {pr_link}, {ci_icon}).
function DraggablePartChip({ theme, field, part, on, disabled, onToggle, onReorder }: {
  theme: Theme; field: CardField; part: FieldPartSpec; on: boolean; disabled: boolean;
  onToggle: () => void; onReorder: (draggedPart: string, position: "before" | "after") => void;
}) {
  const dnd = useDragDrop({
    payload: disabled || !on ? null : { kind: "fieldPart", field, part: part.id },
    label: part.label,
    axis: "x",
    decide: disabled || !on ? undefined : (payload, ratio) =>
      payload.kind === "fieldPart" && payload.field === field && payload.part !== part.id ? (ratio < 0.5 ? "before" : "after") : null,
    onDrop: (payload, position) => {
      if (payload.kind === "fieldPart" && payload.field === field && position !== "inside") onReorder(payload.part, position);
    },
  });
  return <View ref={dnd.ref} testID={`field-part-${field}-${part.id}`} style={{ position: "relative" }}>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on}
      accessibilityLabel={`${cardFieldLabels[field]} part ${part.label}`} disabled={disabled} onPress={onToggle}
      style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1,
        opacity: disabled ? 0.45 : 1,
        borderColor: on ? theme.colors.accent : theme.colors.border,
        backgroundColor: on ? theme.colors.surface2 : "transparent" }}>
      {on ? <Icon name="Check" size={font.xs} color={theme.colors.accent} /> : null}
      <Text style={{ color: on ? theme.colors.foreground : theme.colors.foregroundMuted, fontSize: font.xs }}>{part.label}</Text>
      <Text style={{ color: theme.colors.foregroundMuted, fontSize: font.xs - 1, fontFamily: mono }}>{part.token}</Text>
    </Pressable>
    {dnd.position === "before" || dnd.position === "after" ? <View testID="part-chip-drop-line" pointerEvents="none"
      style={{ position: "absolute", top: 2, bottom: 2, width: 2, borderRadius: 1, backgroundColor: theme.colors.accent,
        ...(dnd.position === "before" ? { left: -4 } : { right: -4 }) }} /> : null}
  </View>;
}

export function CardSettingsScreen({ theme, layout: surface }: Pick<PluginSurfaceProps, "theme" | "layout">) {
  const compact = surface.compact;
  const settings = useSettings(cards);
  const device = useSettings(preferences);
  const { values: prefs, update: updatePrefs } = useQueuedSave(device);
  const dark = isDarkSurface(theme.colors.surface0);
  const brackets = useBracketShortcuts();
  const [error, setError] = useState<string | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [targetSlot, setTargetSlot] = useState<{ row: RowCount; align: FieldAlign }>({ row: 2, align: "left" });
  const [previewActive, setPreviewActive] = useState(true);
  if (settings.status !== "ready") return <Text style={{ color: theme.colors.foregroundMuted, fontSize: font.md, padding: 16 }}>
    {settings.status === "loading" ? "Loading row settings…" : settings.error}</Text>;
  const values = settings.values;
  const layout = activeLayout(values);
  const activeTargetRow: RowCount = targetSlot.row > layout.rowCount ? layout.rowCount : targetSlot.row;
  const activeTargetAlign: FieldAlign = targetSlot.row > layout.rowCount ? (layout.rowCount === 1 ? "right" : "left") : targetSlot.align;
  const chosenTitleLines = prefs ? prefs.titleLines : "2";
  const titleLines = titleLinesFor(values.mode, chosenTitleLines, layout.rowCount);
  const groupSpacing = effectiveGroupSpacing(prefs ? prefs.groupSpacing : "normal", values.mode);
  const metrics = GROUP_METRICS[groupSpacing];
  const busy = settings.saving;
  const save = (next: CardSettings) => { setError(null); void settings.save(next, settings.revision).then((ok) => { if (!ok) setError(settings.saveError ?? "Couldn't save. Reload and try again."); }); };
  const fields = new Set(layout.fields);
  const activeRows = rowCountOptions.filter((row) => row <= layout.rowCount);
  const toolbarOrder = chipOrder(prefs ? prefs.toolbarOrder : []);
  const toolbarHidden = hiddenToolbarItems(prefs ? prefs.toolbarHidden : defaultToolbarHidden);
  const toolbarHiddenSet = new Set(toolbarHidden);
  const toolbarLabels = prefs ? prefs.toolbarLabels : defaultToolbarLabels;
  const toolbarIsDefault = isToolbarDefault(toolbarOrder, toolbarHidden, toolbarLabels);

  // Configurable fields currently added to the card, in display order.
  const configurableFields = effectiveFieldOrder(layout.fieldOrder).filter((item): item is CardField => {
    if (item === "title" || !fields.has(item)) return false;
    return fieldPartSpecs[item].length > 1 || item === "host" || item === "labels";
  });

  return <View style={{ gap: 16 }}>
    <SettingsSection title="Rows">
      <SettingsCard>
        <View style={{ paddingHorizontal: 16 }}>
          <Row theme={theme} compact={compact} title="View" hint="Compact (1-line), Simple and Full are presets; Custom keeps your own layout. Also switchable from the sidebar.">
            <Segmented theme={theme} label="View" disabled={busy} value={values.mode}
              options={cardModes.map((value) => ({ value, label: cardModeLabels[value] }))} onChange={(mode) => save({ ...values, mode })} />
          </Row>
          <View style={{ height: 1, backgroundColor: theme.colors.border }} />
          <Row theme={theme} compact={compact} title="Active row highlight"
            hint="How the open workspace is highlighted, following your Paseo theme. Compact defaults to Fill.">
            <Segmented theme={theme} label="Active row highlight" disabled={busy} value={layout.activeHighlight}
              options={activeHighlightModes.map((value) => ({ value, label: activeHighlightLabels[value] }))}
              onChange={(activeHighlight) => save(editCustom(values, (current) => ({ ...current, activeHighlight })))} />
          </Row>
          <View style={{ height: 1, backgroundColor: theme.colors.border }} />
          <Row theme={theme} compact={compact} title="Lines per item"
            hint="Set how many lines each workspace uses (1 for a compact single-line list, up to 4). Changing this switches to Custom.">
            <Segmented theme={theme} label="Lines per item" disabled={busy} value={String(layout.rowCount)}
              options={rowCountOptions.map((value) => ({ value: String(value), label: String(value) }))}
              onChange={(next) => save(setRowCount(values, Number(next) as RowCount))} />
          </Row>
          <View style={{ height: 1, backgroundColor: theme.colors.border }} />
          <View style={{ paddingVertical: 12, gap: 10 }}>
            <View style={{ gap: 3 }}>
              <Text style={{ color: theme.colors.foreground, fontSize: font.md }}>Row layout</Text>
              <Text style={{ color: theme.colors.foregroundMuted, fontSize: font.sm }}>
                Drag Title or any field between lines and Left / Right slots, or drag onto another chip to reorder.
              </Text>
            </View>
            <View style={{ gap: 8 }}>
              {activeRows.map((row) => {
                const leftItems = itemsOnRow(layout.fields, layout.fieldRows, row, { fieldAlign: layout.fieldAlign, align: "left", fieldOrder: layout.fieldOrder, rowCount: layout.rowCount });
                const rightItems = itemsOnRow(layout.fields, layout.fieldRows, row, { fieldAlign: layout.fieldAlign, align: "right", fieldOrder: layout.fieldOrder, rowCount: layout.rowCount });
                const renderChip = (item: LayoutItem) => (
                  <DraggableFieldChip key={item} theme={theme} dark={dark} item={item} disabled={busy}
                    onReorder={(dragged, position) => save(moveFieldInLayout(values, dragged, item, position))}
                    onRemove={item === "title" ? undefined : () => save(toggleField(values, item))} />
                );
                return <View key={row} testID={`row-layout-line-${row}`} style={{ borderRadius: 8, borderWidth: 1,
                  borderColor: theme.colors.border, backgroundColor: theme.colors.surface1, padding: 8, gap: 6 }}>
                  <Text style={{ color: theme.colors.foregroundMuted, fontSize: font.xs, fontWeight: "600" }}>Line {row}</Text>
                  <View style={{ flexDirection: compact ? "column" : "row", alignItems: "stretch", gap: 6 }}>
                    <RowSlotDropZone theme={theme} row={row} align="left"
                      selected={activeTargetRow === row && activeTargetAlign === "left"} disabled={busy}
                      onSelect={() => setTargetSlot({ row, align: "left" })}
                      onDropField={(item) => save(setFieldRow(values, item, row, "left"))}
                      empty={leftItems.length === 0}>
                      {leftItems.map(renderChip)}
                    </RowSlotDropZone>
                    <RowSlotDropZone theme={theme} row={row} align="right"
                      selected={activeTargetRow === row && activeTargetAlign === "right"} disabled={busy}
                      onSelect={() => setTargetSlot({ row, align: "right" })}
                      onDropField={(item) => save(setFieldRow(values, item, row, "right"))}
                      empty={rightItems.length === 0}>
                      {rightItems.map(renderChip)}
                    </RowSlotDropZone>
                  </View>
                </View>;
              })}
            </View>
            <View style={{ gap: 3, paddingTop: 2 }}>
              <Text style={{ color: theme.colors.foreground, fontSize: font.md }}>Fields</Text>
              <Text style={{ color: theme.colors.foregroundMuted, fontSize: font.sm }}>
                Click a field to turn it on (added to Line {activeTargetRow} {fieldAlignLabels[activeTargetAlign]}) or off. Options for enabled fields appear below automatically.
              </Text>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {cardFields.map((field) => {
                const on = fields.has(field);
                const assignedRow = field === "projectIcon" ? null : fieldRowFor(layout.fieldRows, field);
                const assignedAlign = assignedRow !== null ? fieldAlignFor(layout.fieldAlign, field, assignedRow) : null;
                const hiddenByRowCount = on && assignedRow !== null && assignedRow > layout.rowCount;
                return <Pressable key={field} accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on}
                  accessibilityLabel={cardFieldLabels[field]} disabled={busy}
                  onPress={() => save(toggleField(values, field, activeTargetRow, activeTargetAlign))}
                  style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1,
                    opacity: hiddenByRowCount ? 0.55 : 1,
                    borderColor: on ? theme.colors.accent : theme.colors.border, backgroundColor: on ? theme.colors.surface2 : "transparent" }}>
                  {on ? <Icon name="Check" size={font.sm} color={theme.colors.accent} /> : null}
                  {fieldColors[field] ? <View style={{ width: 8, height: 8, borderRadius: 4,
                    backgroundColor: identityText(fieldColors[field]!, dark) }} /> : null}
                  <Text style={{ color: on ? theme.colors.foreground : theme.colors.foregroundMuted, fontSize: font.sm }}>{cardFieldLabels[field]}</Text>
                  {on && assignedRow !== null && assignedAlign ? <Text style={{ color: theme.colors.foregroundMuted, fontSize: font.xs }}>
                    L{assignedRow}{assignedAlign === "right" ? "R" : "L"}
                  </Text> : null}
                </Pressable>;
              })}
            </View>
            <View style={{ borderWidth: 1, borderColor: theme.colors.border, borderRadius: 10, overflow: "hidden" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8,
                borderBottomWidth: 1, borderBottomColor: theme.colors.border }}>
                <Text style={{ color: theme.colors.foreground, fontSize: font.sm, fontWeight: "600" }}>Row preview</Text>
                <Text style={{ color: theme.colors.accent, backgroundColor: theme.colors.surface2, fontSize: font.xs, paddingHorizontal: 6,
                  paddingVertical: 2, borderRadius: 4 }}>Sample</Text>
                <View style={{ flex: 1 }} />
                <Pressable accessibilityRole="switch" accessibilityState={{ checked: previewActive }} aria-checked={previewActive}
                  accessibilityLabel="Preview active row" onPress={() => setPreviewActive((current) => !current)}
                  style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999,
                    borderWidth: 1, borderColor: previewActive ? theme.colors.accent : theme.colors.border,
                    backgroundColor: previewActive ? theme.colors.surface2 : "transparent" }}>
                  <Text style={{ color: previewActive ? theme.colors.foreground : theme.colors.foregroundMuted, fontSize: font.xs }}>
                    {previewActive ? "Active" : "Inactive"}
                  </Text>
                </Pressable>
              </View>
              <View accessibilityLabel="Row preview" style={{ padding: compact ? 10 : 20, backgroundColor: theme.colors.surface0, alignItems: "center" }}>
                <View style={{ width: "100%", maxWidth: 380 }}>
                  <WorkspaceCardView theme={theme} model={sampleCard(Date.now())} fields={fields} labelLimit={layout.labelLimit}
                    titleLines={titleLines} rowCount={layout.rowCount} fieldRows={layout.fieldRows}
                    fieldAlign={layout.fieldAlign} fieldOrder={layout.fieldOrder} fieldFormats={layout.fieldFormats}
                    leadingIcon={layout.leadingIcon} activeHighlight={layout.activeHighlight} active={previewActive}
                    rowPaddingY={metrics.rowPaddingY} rowMarginY={metrics.rowMarginY}
                    projectIcon={<View style={{ width: font.md, height: font.md, borderRadius: 3, backgroundColor: theme.colors.accent,
                      alignItems: "center", justifyContent: "center" }}>
                      <Text style={{ color: theme.colors.accentForeground, fontSize: font.xs - 2, fontWeight: "700" }}>B</Text>
                    </View>} />
                </View>
              </View>
            </View>
          </View>
        </View>
      </SettingsCard>
      {/* Automatic per-field options: always shows Title, plus every currently added field that has options. */}
      <SettingsCard>
        <View testID="field-config-title" style={{ paddingHorizontal: 16 }}>
          <View style={{ paddingTop: 12, paddingBottom: 4 }}>
            <Text style={{ color: theme.colors.foreground, fontSize: font.md, fontWeight: "600" }}>Title</Text>
          </View>
          <Row theme={theme} compact={compact} title="Title lines"
            hint={values.mode === "compact" || values.mode === "simple" || layout.rowCount === 1
              ? "Compact, Simple, and 1-line rows always show one line. Saved on this device only."
              : "Saved on this device only."}>
            <Segmented theme={theme} label="Title lines" disabled={!prefs} value={chosenTitleLines}
              options={titleLineOptions.map((value) => ({ value, label: value === "all" ? "All" : value }))}
              onChange={(next) => updatePrefs((current) => ({ ...current, titleLines: next }))} />
          </Row>
        </View>
        <View style={{ height: 1, backgroundColor: theme.colors.border, marginHorizontal: 16 }} />
        <SettingsSwitch label="Show leading icon"
          hint="Show the project icon, agent mark or status ring beside the title. Turn off (along with Project icon) for a clean text-only left edge."
          value={layout.leadingIcon || fields.has("projectIcon")} disabled={busy}
          onValueChange={(next) => save(editCustom(values, (current) => ({
            ...current,
            leadingIcon: next,
            fields: next ? current.fields : current.fields.filter((field) => field !== "projectIcon"),
          })))} />
      </SettingsCard>
      {configurableFields.map((field) => {
        const specs = fieldPartSpecs[field];
        const activeParts = activeFieldParts(layout.fieldFormats, field);
        const activeSet = new Set(activeParts);
        const orderedSpecs: FieldPartSpec[] = [
          ...activeParts.map((id) => specs.find((spec) => spec.id === id)).filter((spec): spec is FieldPartSpec => Boolean(spec)),
          ...specs.filter((spec) => !activeSet.has(spec.id)),
        ];
        const templateText = formatTemplateText(field, activeParts);
        const partsCustomized = !isDefaultFieldParts(field, activeParts);
        const labelLimitCustomized = field === "labels" && layout.labelLimit !== defaultCardSettings().custom.labelLimit;
        const hostHideLocalCustomized = field === "host" && Boolean(prefs && !prefs.hideLocalHost);
        const customized = partsCustomized || labelLimitCustomized || hostHideLocalCustomized;
        return <SettingsCard key={field}>
          <View testID={`field-config-${field}`} style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap", flex: 1 }}>
                {fieldColors[field] ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: identityText(fieldColors[field]!, dark) }} /> : null}
                <Text style={{ color: theme.colors.foreground, fontSize: font.md, fontWeight: "600" }}>{cardFieldLabels[field]}</Text>
                {specs.length > 1 ? <View testID={`field-format-template-${field}`} style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6,
                  backgroundColor: theme.colors.surface0, borderWidth: 1, borderColor: theme.colors.border }}>
                  <Text style={{ color: theme.colors.foregroundMuted, fontSize: font.xs, fontFamily: mono }}>
                    {templateText || "(empty)"}
                  </Text>
                </View> : null}
              </View>
              {customized ? <Button theme={theme} label="Reset" accessibilityLabel={`Reset ${cardFieldLabels[field]} format`} disabled={busy}
                onPress={() => {
                  if (partsCustomized || labelLimitCustomized) save(resetFieldConfig(values, field));
                  if (hostHideLocalCustomized) updatePrefs((current) => ({ ...current, hideLocalHost: true }));
                }} /> : null}
            </View>
            {specs.length > 1 ? <View style={{ gap: 6 }}>
              <Text style={{ color: theme.colors.foregroundMuted, fontSize: font.xs }}>
                Click to enable or disable parts. Drag active parts to reorder.
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {orderedSpecs.map((part) => (
                  <DraggablePartChip key={part.id} theme={theme} field={field} part={part} on={activeSet.has(part.id)} disabled={busy}
                    onToggle={() => save(setFieldFormat(values, field, toggleFieldPart(activeParts, part.id, field)))}
                    onReorder={(draggedPart, position) => save(setFieldFormat(values, field, moveFieldPart(activeParts, draggedPart, part.id, position)))} />
                ))}
              </View>
            </View> : null}
            {field === "labels" ? <>
              <View style={{ height: 1, backgroundColor: theme.colors.border }} />
              <Row theme={theme} compact={compact} title="Labels shown">
                <Segmented theme={theme} label="Labels shown" disabled={busy} value={layout.labelLimit}
                  options={labelLimits.map((value) => ({ value, label: value === "all" ? "All" : value }))}
                  onChange={(labelLimit) => save(editCustom(values, (current) => ({ ...current, labelLimit })))} />
              </Row>
            </> : null}
          </View>
          {field === "host" ? <>
            <View style={{ height: 1, backgroundColor: theme.colors.border, marginHorizontal: 16 }} />
            <SettingsSwitch label="Hide local"
              hint="Hide the host on workspaces running on this computer. Saved on this device only."
              value={prefs ? prefs.hideLocalHost : true} disabled={!prefs}
              onValueChange={(hideLocalHost) => updatePrefs((current) => ({ ...current, hideLocalHost }))} />
          </> : null}
        </SettingsCard>;
      })}
      <SettingsCard>
        <SettingsSwitch label="Use the Compact view on phones" hint="Phones (Android and iOS) use the Compact view whatever you pick above."
          value={values.minimalOnPhones} disabled={busy} onValueChange={(minimalOnPhones) => save({ ...values, minimalOnPhones })} />
      </SettingsCard>
      <SettingsCard>
        <SettingsAction label="Reset row settings" hint="Only settings in this section will be restored." actionLabel="Reset rows"
          disabled={busy || confirmingReset} error={error} onPress={() => setConfirmingReset(true)} />
        {confirmingReset ? <View accessibilityRole="alert" style={{ gap: 10, paddingHorizontal: 16, paddingBottom: 16 }}>
          <Text style={{ color: theme.colors.foreground, fontSize: font.md, fontWeight: "600" }}>Are you sure?</Text>
          <Text style={{ color: theme.colors.foregroundMuted, fontSize: font.sm }}>
            This restores the view, your Custom fields and row layout, labels shown, title lines on this device and the phone setting to their defaults. It can't be undone.
          </Text>
          <View style={{ flexDirection: "row", gap: 8, justifyContent: "flex-end" }}>
            <Button theme={theme} label="Cancel" accessibilityLabel="Cancel reset" onPress={() => setConfirmingReset(false)} />
            <Button theme={theme} label="Reset" accessibilityLabel="Confirm reset" primary disabled={busy} onPress={() => {
              setConfirmingReset(false);
              save(defaultCardSettings());
              updatePrefs((current) => ({ ...current, titleLines: "2" }));
            }} />
          </View>
        </View> : null}
      </SettingsCard>
    </SettingsSection>
    <SettingsSection title="Toolbar">
      <SettingsCard>
        <View style={{ paddingHorizontal: 16 }}>
          <View style={{ paddingVertical: 12, gap: 10 }}>
            <View style={{ gap: 3 }}>
              <Text style={{ color: theme.colors.foreground, fontSize: font.md }}>Buttons</Text>
              <Text style={{ color: theme.colors.foregroundMuted, fontSize: font.sm }}>
                Click to show or hide a button. Drag chips to reorder them (also works in the sidebar). The ⋯ menu always stays visible. Saved on this device only.
              </Text>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {toolbarOrder.map((chip) => (
                <DraggableToolbarChip key={chip} theme={theme} chip={chip} order={toolbarOrder} on={!toolbarHiddenSet.has(chip)}
                  disabled={!prefs}
                  onToggle={() => updatePrefs((current) => ({ ...current, toolbarHidden: toggleToolbarItem(current.toolbarHidden, chip) }))}
                  onReorder={(next) => updatePrefs((current) => ({ ...current, toolbarOrder: next }))} />
              ))}
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 2 }}>
              {toolbarButtons.map((item) => {
                const on = !toolbarHiddenSet.has(item);
                return <Pressable key={item} accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on}
                  accessibilityLabel={`Toolbar ${toolbarItemLabels[item]}`} disabled={!prefs}
                  onPress={() => updatePrefs((current) => ({ ...current, toolbarHidden: toggleToolbarItem(current.toolbarHidden, item) }))}
                  style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1,
                    opacity: !prefs ? 0.45 : 1,
                    borderColor: on ? theme.colors.accent : theme.colors.border, backgroundColor: on ? theme.colors.surface2 : "transparent" }}>
                  {on ? <Icon name="Check" size={font.sm} color={theme.colors.accent} /> : null}
                  <Icon name={toolbarItemIcons[item]} size={font.sm} color={on ? theme.colors.foreground : theme.colors.foregroundMuted} />
                  <Text style={{ color: on ? theme.colors.foreground : theme.colors.foregroundMuted, fontSize: font.sm }}>{toolbarItemLabels[item]}</Text>
                </Pressable>;
              })}
            </View>
          </View>
        </View>
      </SettingsCard>
      <SettingsCard>
        <SettingsSwitch label="Show button labels"
          hint="Show text labels beside toolbar icons. Off leaves icon-only buttons with hover hints. Saved on this device only."
          value={toolbarLabels} disabled={!prefs}
          onValueChange={(next) => updatePrefs((current) => ({ ...current, toolbarLabels: next }))} />
      </SettingsCard>
      <SettingsCard>
        <SettingsAction label="Reset toolbar" hint="Restore the default toolbar buttons, order, and icon-only style."
          actionLabel="Reset toolbar" disabled={!prefs || toolbarIsDefault}
          onPress={() => updatePrefs((current) => ({ ...current, toolbarOrder: [], toolbarHidden: [...defaultToolbarHidden], toolbarLabels: defaultToolbarLabels }))} />
      </SettingsCard>
    </SettingsSection>
    <SettingsSection title="Groups">
      <SettingsCard>
        <SettingsSwitch label="Sticky group headers"
          hint="A group's header stays at the top of the sidebar while you scroll through its workspaces. Saved on this device only."
          value={prefs ? prefs.stickyHeaders : true} disabled={!prefs}
          onValueChange={(stickyHeaders) => updatePrefs((current) => ({ ...current, stickyHeaders }))} />
      </SettingsCard>
      <SettingsCard>
        <View style={{ paddingHorizontal: 16 }}>
          <Row theme={theme} compact={compact} title="Group spacing"
            hint="Controls group header height, subgroup indentation, row padding, and spacing between groups. Compact view uses Compact spacing automatically. Saved on this device only.">
            <Segmented theme={theme} label="Group spacing" disabled={!prefs} value={groupSpacing}
              options={groupSpacingModes.map((value) => ({ value, label: groupSpacingLabels[value] }))}
              onChange={(next) => {
                updatePrefs((current) => ({ ...current, groupSpacing: next }));
                if (values.mode === "compact" && next !== "compact") save(editCustom(values, (current) => current));
              }} />
          </Row>
          <View style={{ height: 1, backgroundColor: theme.colors.border }} />
          <Row theme={theme} compact={compact} title="Group colors"
            hint="Pick a group's color with Edit group in its ⋯ menu. Color its header and every workspace in it, or just its header. Saved on this device only.">
            <Segmented theme={theme} label="Group colors" disabled={!prefs} value={prefs ? prefs.groupColorFill : "group"}
              options={[{ value: "group" as const, label: "Header and workspaces" }, { value: "header" as const, label: "Header" }]}
              onChange={(groupColorFill) => updatePrefs((current) => ({ ...current, groupColorFill }))} />
          </Row>
        </View>
      </SettingsCard>
    </SettingsSection>
    <SettingsSection title="Links">
      <SettingsCard>
        <SettingsSwitch label="Open links in Paseo browser tabs"
          hint="In the desktop app, PRs and issues open as a browser tab in their workspace. Off, they open in your default browser. Saved on this device only."
          value={prefs ? prefs.linksInPaseo : true} disabled={!prefs}
          onValueChange={(linksInPaseo) => updatePrefs((current) => ({ ...current, linksInPaseo }))} />
      </SettingsCard>
    </SettingsSection>
    {brackets.available ? <SettingsSection title="Back and forward">
      <SettingsCard>
        <SettingsSwitch label="Back and forward with ⌘[ and ⌘]"
          hint="Paseo uses ⌘[ and ⌘] for Previous and Next workspace. Turn this on to use them for back and forward through the workspaces you've opened instead, even while you type. To use your mouse's side buttons, set them to send ⌘[ and ⌘] in the mouse's software. Off gives the keys back to Paseo. This changes Paseo's Settings → Shortcuts."
          value={brackets.freed} onValueChange={brackets.setFreed} />
      </SettingsCard>
    </SettingsSection> : null}
  </View>;
}
