// A workspace row in the style of Paseo's own list: an icon, a one-line title with its time, then the chosen fields on
// one line joined by "·", labels, and notes. Resting on a field opens every detail beside the row.
import { Icon } from "@getpaseo/plugin/client/ui";
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { formatDuration } from "../shared/activity";
import {
  itemsOnRow, limitLabels, rowCountOptions, type ActiveHighlightMode, type CardField, type FieldAlignMap,
  type FieldFormats, type FieldRows, type LabelLimit, type LayoutItem, type RowCount, type TitleLines,
} from "../shared/cards";
import { activeFieldParts } from "../shared/field-format";
import { identityText, identityTint, isDarkSurface } from "../shared/identity-colors";
import { detailExtras, fieldItems, palette, statusColor, type CardModel, type FieldItem, type Piece } from "./card-fields";
import type { Theme } from "./controls";
import { pascal } from "./lucide";
import { blend, raise } from "../shared/group-colors";
import { CardHoverProvider, Tip, useCardHover, useCardHoverControls } from "./tooltip";
import { useDragging } from "./drag";
import { ARCHIVE_CONFIRM_MS } from "../shared/archive";
import { GlideBar, Glow, Spin } from "./motion";
import { font } from "./typography";
import { canFloat, showFloatingPanel, useRowVisible, type PanelLine } from "./web";

export { displayPath, statusColor, type CardLink, type CardModel } from "./card-fields";

const mono = Platform.select({ ios: "Menlo", android: "monospace", default: "ui-monospace, SFMono-Regular, Menlo, monospace" });
const metaFont = font.sm;
const metaIcon = font.sm;
const separatorGutter = 14;
// The lines under a row's title start this far in from the icon's left edge.
const LINE_INSET = 2;

// What the hover buttons and ⋯ menu can do for a live workspace. The settings preview passes none.
export type CardActions = {
  onArchive: () => void; pinned: boolean; onTogglePin?: () => void;
  onEdit?: () => void; onRename?: () => void; onCopyPath?: () => void; onCopyBranch?: () => void;
};

// React Native Web reports hover in Pressable's style callback; React Native's types do not include it.
const isHovered = (state: object) => Boolean((state as { hovered?: boolean }).hovered);

// Visible timers count up each second and catch up as soon as their row scrolls back into view.
function LiveElapsed({ since, color, visible }: { since: number; color: string; visible: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!visible) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [visible]);
  const elapsed = formatDuration(Math.max(0, now - since));
  return <Text accessibilityLabel={`Running for ${elapsed}`} style={{ color, fontSize: metaFont }}>{elapsed}</Text>;
}

function PieceView({ piece, wrap, visible, underline = false }: { piece: Piece; wrap: boolean; visible: boolean; underline?: boolean }) {
  const dotSize = piece.dotSize ?? 6;
  return <View style={{ flexDirection: "row", alignItems: "center", gap: 3, flexShrink: 1, minWidth: 0 }}>
    {piece.svg ? <Icon icon={{ svg: piece.svg }} size={metaIcon} color={piece.color} />
      : piece.icon ? <Spin on={visible && Boolean(piece.spin)}><Icon name={pascal(piece.icon)} size={metaIcon} color={piece.color} /></Spin> : null}
    {piece.dot ? <View accessibilityLabel={piece.dotLabel} style={{ width: dotSize, height: dotSize, borderRadius: dotSize / 2, backgroundColor: piece.color }} /> : null}
    {piece.liveSince !== undefined ? <LiveElapsed since={piece.liveSince} color={piece.color} visible={visible} />
      : piece.text ? <Text numberOfLines={wrap ? undefined : 1} style={{ color: piece.color, fontSize: metaFont, flexShrink: 1,
        fontWeight: piece.bold ? "600" : "400", fontFamily: piece.mono ? mono : undefined,
        textDecorationLine: underline ? "underline" : "none" }}>{piece.text}</Text> : null}
  </View>;
}

export function FieldView({ item, wrap = false, underline = false, visible = true }: { item: FieldItem; wrap?: boolean; underline?: boolean; visible?: boolean }) {
  const underlineIndex = underline ? item.pieces.findIndex((piece) => Boolean(piece.text)) : -1;
  return <View accessibilityLabel={item.label} style={{ flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1, minWidth: 0,
    flexWrap: wrap ? "wrap" : "nowrap" }}>
    {/* A hovered link underlines its first text piece to show it can be clicked. */}
    {item.pieces.map((piece, index) => <PieceView key={index} piece={piece} wrap={wrap} visible={visible} underline={index === underlineIndex} />)}
  </View>;
}

// Paseo labels keep their color: a faint tint behind text in the label's shade.
// On the open workspace's row, whose background is already surface2, an uncolored chip uses surface1 so it still shows.
function LabelChip({ theme, label, onRaised = false }: { theme: Theme; label: CardModel["labels"][number]; onRaised?: boolean }) {
  const dark = isDarkSurface(theme.colors.surface0);
  const text = label.color ? identityText(label.color, dark) : theme.colors.foreground;
  return <View accessibilityLabel={`Label ${label.name}`} style={{ flexDirection: "row", alignItems: "center", alignSelf: "flex-start",
    maxWidth: "100%", paddingHorizontal: 7, paddingVertical: 1, borderRadius: 999,
    backgroundColor: label.color ? identityTint(label.color) : onRaised ? theme.colors.surface1 : theme.colors.surface2 }}>
    <Text numberOfLines={1} style={{ color: text, fontSize: font.xs }}>{label.name}</Text>
  </View>;
}

function IconButton({ theme, icon, label, onPress, children, danger = false }: {
  theme: Theme; icon?: string; label: string; onPress: () => void; children?: ReactNode; danger?: boolean;
}) {
  const { touch } = useCardHoverControls();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4}
    onHoverIn={() => touch(true)} onHoverOut={() => touch(false)}
    // As tall as the time it replaces, so showing the buttons never changes the row's height.
    style={(state) => ({ height: 20, minWidth: 20, paddingHorizontal: children ? 7 : 0, borderRadius: 6,
      alignItems: "center", justifyContent: "center",
      backgroundColor: danger ? theme.colors.statusDanger : isHovered(state) ? theme.colors.surface2 : "transparent",
      opacity: danger && isHovered(state) ? 0.85 : 1 })}>
    {icon ? <Icon name={icon} size={font.md} color={theme.colors.foregroundMuted} /> : children}
  </Pressable>;
}

export function WorkspaceCardView({ theme, model, fields, labelLimit, titleLines, rowCount = 4, fieldRows, fieldAlign, fieldOrder,
  fieldFormats, leadingIcon = true, activeHighlight = "border", rowPaddingY = 7, rowMarginY = 1, active = false, projectIcon,
  onOpen, onOpenLink, actions, children, nodeRef, dropLine = null, backdrop, surfaceBackground, observeVisibility = false }: {
  theme: Theme; model: CardModel; fields: ReadonlySet<CardField>; labelLimit: LabelLimit; titleLines: TitleLines;
  rowCount?: RowCount; fieldRows?: FieldRows; fieldAlign?: FieldAlignMap; fieldOrder?: readonly LayoutItem[];
  fieldFormats?: FieldFormats; leadingIcon?: boolean; activeHighlight?: ActiveHighlightMode;
  rowPaddingY?: number; rowMarginY?: number;
  active?: boolean; projectIcon?: ReactNode; onOpen?: () => void; onOpenLink?: (url: string) => void; actions?: CardActions; children?: ReactNode;
  // Drag and drop: the row's element for the sidebar to drag and drop on, and where a drop would land.
  nodeRef?: (node: unknown) => void; dropLine?: "before" | "after" | null;
  // The solid color the row sits on when it isn't the sidebar's own, as inside a colored group.
  backdrop?: string;
  // The actual background color of the sidebar list (measured on web), so theme-step highlights remain visible.
  surfaceBackground?: string;
  // The sidebar pauses animation and elapsed time updates for rows outside its viewport.
  observeVisibility?: boolean;
}) {
  const has = (field: CardField) => fields.has(field);
  const { muted } = palette(theme);
  const pointer = useCardHover();
  // No details or hover buttons while something is being dragged.
  const dragging = useDragging() !== null;
  const hover = dragging ? { ...pointer, open: false, pointerInside: false } : pointer;
  // Archive and ⋯ replace the time while the pointer is on the row. Plugins cannot undo an archive, so archive asks to
  // be confirmed: Cancel and a red Archive button replace them for a few seconds, even if the pointer leaves the row.
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  useEffect(() => { if (!hover.pointerInside) setMenuOpen(false); }, [hover.pointerInside]);
  useEffect(() => {
    if (!confirmArchive) return;
    const timer = setTimeout(() => setConfirmArchive(false), ARCHIVE_CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [confirmArchive]);
  const pressArchive = () => { if (confirmArchive) { setConfirmArchive(false); actions?.onArchive(); } else setConfirmArchive(true); };
  const showActions = Boolean(actions) && (hover.pointerInside || menuOpen || confirmArchive);

  // Every detail, one field per line, in the same pieces and colors as the row.
  const detailLines = () => {
    const extras = detailExtras(model, theme);
    const lines: (PanelLine & { pieces: Piece[] })[] = [];
    if (extras.status.text) lines.push({ pieces: [{ icon: extras.status.icon, spin: extras.status.spin, text: extras.status.text, color: extras.status.color }] });
    for (const item of fieldItems(model, theme, { fields: null, full: true, now: Date.now() })) {
      const link = item.link;
      lines.push({ pieces: item.pieces, onOpen: link && onOpenLink ? () => onOpenLink(link.url) : undefined,
        label: link ? `Open ${link.kind === "pr" ? "PR" : "issue"} ${link.repository}#${link.number}` : undefined });
    }
    if (extras.lastActivity) lines.push({ pieces: [extras.lastActivity] });
    return { lines, notes: extras.notes?.text ?? null };
  };
  // On desktop and web the details float beside the row, above the rest of the app, sized to fit everything.
  const rowRef = useRef<View | null>(null);
  const setRow = useCallback((node: View | null) => { rowRef.current = node; nodeRef?.(node); }, [nodeRef]);
  const floating = canFloat();
  useEffect(() => {
    if (!hover.open || !floating || !rowRef.current) return;
    let remove = () => {}, cancelled = false;
    const node = rowRef.current;
    node.measureInWindow((x, y, width, height) => {
      if (cancelled) return;
      const { lines, notes } = detailLines();
      remove = showFloatingPanel({ anchor: { x, y, width, height }, fontSource: node, title: model.title, lines, notes,
        labels: model.labels.map((label) => ({ name: label.name,
          color: label.color ? identityText(label.color, isDarkSurface(theme.colors.surface0)) : theme.colors.foreground,
          background: label.color ? identityTint(label.color) : theme.colors.surface2 })),
        colors: { background: theme.colors.surface1, border: theme.colors.border, foreground: theme.colors.foreground, muted },
        fontSize: { title: font.md, body: font.sm },
        // The pointer on the panel counts as on the row, so it stays open to read and click.
        onPointer: (inside) => { if (inside) hover.enter("panel"); else hover.leave(); } });
    });
    return () => { cancelled = true; remove(); };
  }, [hover.open, floating]);

  const now = Date.now();
  const labelParts = activeFieldParts(fieldFormats, "labels");
  const noteParts = activeFieldParts(fieldFormats, "notes");
  const buildBucketFromFields = (ordered: readonly CardField[]) => {
    const set = new Set(ordered);
    const items = fieldItems(model, theme, { fields: set, full: false, now, includeLastActivity: true, fieldFormats, order: ordered });
    const limited = set.has("labels") ? limitLabels(model.labels, labelLimit) : { shown: [], hidden: 0 };
    const labels = {
      shown: labelParts.includes("chips") ? limited.shown : [],
      hidden: labelParts.includes("overflow") ? limited.hidden : 0,
    };
    const notes = set.has("notes") && model.notes && (noteParts.includes("text") || noteParts.includes("icon"))
      ? { text: noteParts.includes("text") ? model.notes : null, icon: noteParts.includes("icon") } : null;
    const hasContent = items.length > 0 || labels.shown.length > 0 || labels.hidden > 0 || Boolean(notes);
    return { items, labels, notes, hasContent };
  };

  const activeRows = rowCountOptions.filter((row) => row <= rowCount).map((row) => {
    const leftItems = itemsOnRow(fields, fieldRows, row, { fieldAlign, align: "left", fieldOrder, rowCount });
    const rightItems = itemsOnRow(fields, fieldRows, row, { fieldAlign, align: "right", fieldOrder, rowCount });
    const titleInLeft = leftItems.indexOf("title");
    const titleInRight = rightItems.indexOf("title");
    const leftFields = leftItems.filter((item): item is CardField => item !== "title");
    const rightFields = rightItems.filter((item): item is CardField => item !== "title");
    return {
      row,
      titleSide: titleInLeft >= 0 ? "left" as const : titleInRight >= 0 ? "right" as const : null,
      left: buildBucketFromFields(leftFields),
      right: buildBucketFromFields(rightFields),
      leftBeforeTitle: titleInLeft >= 0 ? buildBucketFromFields(leftItems.slice(0, titleInLeft) as CardField[]) : null,
      leftAfterTitle: titleInLeft >= 0 ? buildBucketFromFields(leftItems.slice(titleInLeft + 1) as CardField[]) : null,
      rightBeforeTitle: titleInRight >= 0 ? buildBucketFromFields(rightItems.slice(0, titleInRight) as CardField[]) : null,
      rightAfterTitle: titleInRight >= 0 ? buildBucketFromFields(rightItems.slice(titleInRight + 1) as CardField[]) : null,
    };
  });
  const allItems = activeRows.flatMap(({ left, right }) => [...left.items, ...right.items]);

  // A hovered or open row takes the theme's own surface0 -> surface2/surface1 step over whatever surface it actually
  // sits on (a colored group's tint, or the sidebar's real background when Paseo renders the sidebar on surface1/surface2).
  // Purely derived from Paseo's theme colors, with no hardcoded colors.
  const raised = (target: string) => {
    const surface = backdrop ?? (surfaceBackground && blend(surfaceBackground, []) !== blend(theme.colors.surface0, []) ? surfaceBackground : undefined);
    if (!surface) return target;
    const positiveStep = (to: string) => {
      const overlay = raise(theme.colors.surface0, to, theme.colors.foreground);
      return overlay && !/,\s*0\)$/.test(overlay) ? overlay : null;
    };
    const step = positiveStep(target) ?? positiveStep(theme.colors.border);
    return step ? blend(surface, [step]) : target;
  };
  const activeBackground = raised(theme.colors.surface2);
  const color = statusColor(theme, model.indicator);
  const badge = model.indicator !== "done";
  const running = model.indicator === "running";
  const visible = useRowVisible(rowRef, observeVisibility && (running ||
    allItems.some(({ pieces }) => pieces.some((piece) => piece.spin || piece.liveSince !== undefined))));
  const showLeading = leadingIcon || has("projectIcon");
  const leading = has("projectIcon") && projectIcon ? projectIcon
    : model.agent?.iconSvg ? <Icon icon={{ svg: model.agent.iconSvg }} size={16} color={muted} />
    // A running workspace's ring turns like a spinner, with a gap so the turning shows.
    : <Spin on={running && visible}><View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: color,
      borderTopColor: running ? "transparent" : color }} /></Spin>;
  const verticalPad = rowCount === 1 ? Math.min(rowPaddingY, 5) : rowPaddingY;
  const verticalMargin = rowCount === 1 ? Math.min(rowMarginY, 0) : rowMarginY;
  const renderFieldTip = (item: FieldItem) => item.link
    ? <Tip accessibilityRole="link" accessibilityLabel={`Open ${item.link.kind === "pr" ? "PR" : "issue"} ${item.link.repository}#${item.link.number}`}
      onPress={onOpenLink ? () => onOpenLink(item.link!.url) : undefined}>{(hovered) => <FieldView item={item} underline={hovered} visible={visible} />}</Tip>
    : <Tip onPress={onOpen}><FieldView item={item} visible={visible} /></Tip>;

  const renderInlineBucket = (bucket: ReturnType<typeof buildBucketFromFields>, testID?: string) => (
    <View testID={testID} style={{ flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 0, maxWidth: "55%" }}>
      {bucket.items.map((item) => <View key={item.key} style={{ flexShrink: 1, minWidth: 0 }}>{renderFieldTip(item)}</View>)}
      {bucket.labels.shown.map((label) => <Tip key={label.name} onPress={onOpen}><LabelChip theme={theme} label={label} onRaised={active} /></Tip>)}
      {bucket.labels.hidden ? <Tip onPress={onOpen}>
        <View accessibilityLabel={`${bucket.labels.hidden} more labels`} style={{ paddingHorizontal: 7, paddingVertical: 1, borderRadius: 999, backgroundColor: theme.colors.surface2 }}>
          <Text style={{ color: muted, fontSize: font.xs }}>+{bucket.labels.hidden}</Text>
        </View>
      </Tip> : null}
      {bucket.notes ? <Tip onPress={onOpen}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 3, flexShrink: 1 }}>
          {bucket.notes.icon ? <Icon name="StickyNote" size={metaIcon} color={muted} /> : null}
          {bucket.notes.text ? <Text numberOfLines={1} style={{ color: muted, fontSize: metaFont, flexShrink: 1 }}>{bucket.notes.text}</Text> : null}
        </View>
      </Tip> : null}
    </View>
  );

  const renderDetailBucket = (bucket: ReturnType<typeof buildBucketFromFields>, layer: number, directChild: boolean) => (
    <>
      {/* Each field carries its "·" in a left gutter. The line is shifted left by one gutter and clipped, so the "·"
          before the first field of every wrapped line falls outside it and only separators between fields show. */}
      {bucket.items.length ? <View style={{ overflow: "hidden", zIndex: layer, marginLeft: directChild ? LINE_INSET : 0 }}><View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center",
        rowGap: 2, marginLeft: -separatorGutter }}>
        {bucket.items.map((item) => <View key={item.key} style={{ flexDirection: "row", alignItems: "center", flexShrink: 1, minWidth: 0, maxWidth: "100%",
          paddingLeft: separatorGutter }}>
          <Text accessibilityElementsHidden importantForAccessibility="no" style={{ position: "absolute", left: 0, width: separatorGutter,
            textAlign: "center", color: muted, fontSize: metaFont }}>·</Text>
          {renderFieldTip(item)}
        </View>)}
      </View></View> : null}
      {bucket.labels.shown.length || bucket.labels.hidden ? <View accessibilityLabel="Labels" style={{ flexDirection: "row", flexWrap: "wrap", gap: 5, paddingTop: 1, zIndex: layer, marginLeft: directChild ? LINE_INSET : 0 }}>
        {bucket.labels.shown.map((label) => <Tip key={label.name} onPress={onOpen}><LabelChip theme={theme} label={label} onRaised={active} /></Tip>)}
        {bucket.labels.hidden ? <Tip onPress={onOpen}>
          <View accessibilityLabel={`${bucket.labels.hidden} more labels`} style={{ paddingHorizontal: 7, paddingVertical: 1, borderRadius: 999, backgroundColor: theme.colors.surface2 }}>
            <Text style={{ color: muted, fontSize: font.xs }}>+{bucket.labels.hidden}</Text>
          </View>
        </Tip> : null}
      </View> : null}
      {bucket.notes ? <Tip layer={layer} onPress={onOpen}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: directChild ? LINE_INSET : 0 }}>
          {bucket.notes.icon ? <Icon name="StickyNote" size={metaIcon} color={muted} /> : null}
          {bucket.notes.text ? <Text numberOfLines={3} style={{ color: muted, fontSize: metaFont, lineHeight: 18, flexShrink: 1 }}>{bucket.notes.text}</Text> : null}
        </View>
      </Tip> : null}
    </>
  );

  const renderTitle = (align: "left" | "right") => (
    <Tip layer={5} grow onPress={onOpen} accessibilityRole="button" accessibilityState={{ selected: active }}
      accessibilityLabel={`Open ${model.title}${model.indicatorLabel ? `, ${model.indicatorLabel}` : ""}`}>
      {/* The icon sits inline at the start of the title, so a title on two lines wraps under it. */}
      <Text numberOfLines={rowCount === 1 ? 1 : titleLines === "all" ? undefined : Number(titleLines)}
        // Lines after the first sit 2px in from the icon's edge; the icon is pulled back so the first line doesn't move.
        style={{ color: theme.colors.foreground, fontSize: font.md, lineHeight: 20,
          fontWeight: active ? (activeHighlight === "fill" ? "500" : "600") : "400",
          textAlign: align === "right" ? "right" : "left", paddingLeft: align === "left" ? LINE_INSET : 0 }}>
        {showLeading ? <View style={{ width: 18, height: 20, marginLeft: align === "left" ? -LINE_INSET : 0, marginRight: 5, alignItems: "center", justifyContent: "center", verticalAlign: "top" } as object}>
          {leading}
        </View> : null}{model.title}</Text>
    </Tip>
  );

  const hoverActionsOverlay = showActions ? <View style={{ position: "absolute", right: 0, top: 0, height: 20, flexDirection: "row", alignItems: "center", gap: 4,
    paddingLeft: 6, zIndex: 10, backgroundColor: active ? activeBackground : raised(theme.colors.surface1) }}>
    {confirmArchive ? <>
      <IconButton theme={theme} label="Cancel archive" onPress={() => setConfirmArchive(false)}>
        <Text style={{ color: theme.colors.foregroundMuted, fontSize: font.xs, fontWeight: "500" }}>Cancel</Text>
      </IconButton>
      <IconButton theme={theme} label="Confirm archive" danger onPress={pressArchive}>
        <Text style={{ color: "#FFFFFF", fontSize: font.xs, fontWeight: "600" }}>Archive</Text>
      </IconButton>
    </> : <>
      <IconButton theme={theme} icon="Archive" label="Archive workspace" onPress={pressArchive} />
      <IconButton theme={theme} icon="EllipsisVertical" label="Workspace actions" onPress={() => setMenuOpen((value) => !value)} />
    </>}
  </View> : null;

  return <CardHoverProvider value={hover}><Pressable ref={setRow} testID="workspace-row" onPress={onOpen} accessible={false} focusable={false}
    // Resting anywhere on the row opens its details, like resting on one of its fields.
    onHoverIn={() => hover.enter("row")} onHoverOut={hover.leave}
    // The icon sits beside the title only; the lines below start under the icon, using the row's full width.
    style={{ gap: 3, marginVertical: verticalMargin, paddingVertical: verticalPad, paddingHorizontal: 8, borderRadius: 8,
      zIndex: hover.open || menuOpen ? 1000 : undefined,
      backgroundColor: active ? activeBackground : hover.pointerInside ? raised(theme.colors.surface1) : "transparent" }}>
    {/* Details open downward on phones, so each line is layered above the lines below it. */}
    {activeRows.map(({ row, titleSide, left, right, leftBeforeTitle, leftAfterTitle, rightBeforeTitle, rightAfterTitle }) => {
      const layer = 7 - row;
      if (titleSide) {
        return <View key={row} style={{ zIndex: layer }}>
          <View style={{ flexDirection: "row", alignItems: rowCount === 1 ? "center" : "flex-start", gap: 8, minHeight: 20 }}>
            {titleSide === "left" ? <>
              {leftBeforeTitle?.hasContent ? renderInlineBucket(leftBeforeTitle, `row-${row}-left`) : null}
              {renderTitle("left")}
              {leftAfterTitle?.hasContent ? renderInlineBucket(leftAfterTitle, `row-${row}-left-after`) : null}
              {right.hasContent ? renderInlineBucket(right, `row-${row}-right`) : null}
            </> : <>
              {left.hasContent ? renderInlineBucket(left, `row-${row}-left`) : null}
              {rightBeforeTitle?.hasContent ? renderInlineBucket(rightBeforeTitle, `row-${row}-right-before`) : null}
              {renderTitle("right")}
              {rightAfterTitle?.hasContent ? renderInlineBucket(rightAfterTitle, `row-${row}-right`) : null}
            </>}
            {row === 1 ? hoverActionsOverlay : null}
          </View>
        </View>;
      }
      if (!left.hasContent && !right.hasContent) {
        return row === 1 && hoverActionsOverlay ? <View key={row} style={{ zIndex: layer, minHeight: 20 }}>{hoverActionsOverlay}</View> : null;
      }
      if (!right.hasContent && row !== 1) {
        return <Fragment key={row}>{renderDetailBucket(left, layer, true)}</Fragment>;
      }
      return <View key={row} testID={`row-${row}-split`} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between",
        gap: 8, zIndex: layer, marginLeft: LINE_INSET, position: "relative" }}>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>{left.hasContent ? renderDetailBucket(left, layer, false) : null}</View>
        {right.hasContent ? renderInlineBucket(right, `row-${row}-right`) : null}
        {row === 1 ? hoverActionsOverlay : null}
      </View>;
    })}
    {children}
    {/* The menu and its items count as the row for hover, so moving onto them keeps the menu open. */}
    {actions && menuOpen ? <Pressable accessibilityRole="menu" accessibilityLabel="Workspace actions menu"
      onHoverIn={() => hover.touch(true)} onHoverOut={() => hover.touch(false)}
      style={{ position: "absolute", top: 30, right: 6,
      zIndex: 30, minWidth: 170, padding: 4, borderRadius: 8, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surface1,
      shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8, cursor: "auto" } as object}>
      {[actions.onEdit ? ["Edit details", actions.onEdit] as const : null,
        actions.onRename ? ["Rename…", actions.onRename] as const : null,
        actions.onCopyPath ? ["Copy path", actions.onCopyPath] as const : null,
        actions.onCopyBranch ? ["Copy branch name", actions.onCopyBranch] as const : null,
        actions.onTogglePin ? [actions.pinned ? "Unpin" : "Pin to top", actions.onTogglePin] as const : null,
        ["Archive…", () => setConfirmArchive(true)] as const].filter((item) => item !== null).map(([label, run]) =>
        <Pressable key={label} accessibilityRole="menuitem" accessibilityLabel={label} onPress={() => { setMenuOpen(false); run(); }}
          onHoverIn={() => hover.touch(true)} onHoverOut={() => hover.touch(false)}
          style={(state) => ({ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 6, backgroundColor: isHovered(state) ? theme.colors.surface2 : "transparent" })}>
          <Text style={{ color: label === "Archive…" ? theme.colors.statusDanger : theme.colors.foreground, fontSize: font.sm }}>{label}</Text>
        </Pressable>)}
    </Pressable> : null}
    {hover.open && !floating ? (() => {
      // Phones have no hover or room beside the row, so a long press shows the details below the row instead.
      const { lines, notes } = detailLines();
      return <View accessibilityRole="text" accessibilityLabel="Workspace details" pointerEvents="none"
        style={{ position: "absolute", top: "100%", left: 0, right: 0, marginTop: 4, zIndex: 100, gap: 5,
          paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: theme.colors.border,
          backgroundColor: theme.colors.surface1, shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 10 }}>
        <Text style={{ color: theme.colors.foreground, fontSize: font.md, fontWeight: "600" }}>{model.title}</Text>
        {lines.map(({ pieces }, index) => <FieldView key={index} item={{ key: String(index), label: "", pieces }} wrap />)}
        {model.labels.length ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5 }}>
          {model.labels.map((label) => <LabelChip key={label.name} theme={theme} label={label} />)}
        </View> : null}
        {notes ? <Text style={{ color: muted, fontSize: metaFont }}>{notes}</Text> : null}
      </View>;
    })() : null}
    {/* Over the content rather than under it, so the hover buttons' solid backdrop takes the tint too; below the menu. */}
    {running ? <Glow color={color} radius={8} dark={isDarkSurface(theme.colors.surface0)} on={visible} /> : null}
    {/* A running, waiting or failed workspace: a bar in its status color down the left edge, tall enough to read the
        color at a glance. Running rows use a partial-height gliding pill so they never look like a static full bar. */}
    {badge ? <View testID="status-bar" pointerEvents="none" style={{ position: "absolute", left: 0,
      top: rowCount === 1 ? 4 : 6, bottom: rowCount === 1 ? 4 : 6, width: 3 }}>
      {running ? <GlideBar color={color} on={visible} />
        : <View testID="status-bar-fill" style={{ flex: 1, borderRadius: 2, backgroundColor: color }} />}
    </View> : null}
    {/* In "border" highlight mode, outline the open workspace in the accent color and add a left marker; in "fill" mode
        the theme's raised background fill alone highlights the active row. */}
    {active && activeHighlight === "border" ? <View testID="active-outline" pointerEvents="none" style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0,
      borderRadius: 8, borderWidth: 1, borderColor: theme.colors.accent, zIndex: 16 }} /> : null}
    {active && activeHighlight === "border" && !badge ? <View testID="active-marker" pointerEvents="none" style={{ position: "absolute", left: 0, top: 6, bottom: 6, width: 3, borderRadius: 2,
      backgroundColor: theme.colors.accent }} /> : null}
    {/* Where a dragged workspace would land: a line above or below this row. */}
    {dropLine ? <View testID="drop-line" pointerEvents="none" style={{ position: "absolute", left: 6, right: 6, height: 2, borderRadius: 1,
      backgroundColor: theme.colors.accent, ...(dropLine === "before" ? { top: -2 } : { bottom: -2 }) }} /> : null}
  </Pressable></CardHoverProvider>;
}
