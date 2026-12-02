// The fields a workspace row shows, as icon-and-text pieces with their colors. The row draws them in one line
// joined by "·"; the details panel draws every field, one per line, with full text. Both use these same pieces.
import { formatClock, formatDuration } from "../shared/activity";
import { fieldColors, type CardField, type FieldFormats } from "../shared/cards";
import { formatDateTime } from "../shared/card-details";
import { activeFieldParts } from "../shared/field-format";
import { identityText, isDarkSurface, type IdentityColor } from "../shared/identity-colors";
import type { Theme } from "./controls";

export type GithubState = "open" | "draft" | "merged" | "closed" | "unknown";
export type ChecksState = "success" | "failure" | "pending" | "none" | "unknown" | null;
export type CardLink = { url: string; kind: "pr" | "issue"; repository: string; number: number; status: string | null;
  tone: "success" | "danger" | "muted"; hint?: string; state?: GithubState; checks?: ChecksState; review?: string | null };

// Everything a row can draw, independent of where the data came from (live workspace or settings sample).
export type CardModel = {
  title: string; workspaceName: string | null; indicator: string; indicatorLabel: string | null;
  project: string; hostLabel?: string; hostColor?: IdentityColor | null; projectPath?: string | null;
  statusSince?: number | null; lastActivityAt?: number | null;
  agent: { provider: string; iconSvg: string | null; model: string | null; thinking: string | null; modelId?: string | null; status?: string | null } | null;
  branch: string | null; git: { dirty: boolean | null; ahead: number | null; behind: number | null } | null;
  directory: string | null; labels: { name: string; color: IdentityColor | null; source?: "label" | "tag" }[]; links: CardLink[]; notes: string | null;
  subtasks: { running: number; done: number; failed: number };
  timer: { running: boolean; at: number | null; elapsed: number | null };
  lastActivity: string | null;
};

// A piece of a field: an optional Lucide icon (by kebab name, or the provider's own SVG) and text in one color.
export type Piece = { icon?: string; svg?: string | null; text?: string; color: string; bold?: boolean; mono?: boolean;
  dot?: boolean; dotLabel?: string; dotSize?: number; liveSince?: number; spin?: boolean };
export type FieldItem = { key: string; label: string; pieces: Piece[]; link?: CardLink };

// Home folders read as "~", like a shell prompt.
export function displayPath(directory: string, full: boolean): string {
  if (!full) return directory.replace(/\/+$/, "").split("/").pop() || directory;
  return directory.replace(/^\/(?:Users|home)\/[^/]+(?=\/|$)/, "~");
}

export function statusColor(theme: Theme, indicator: string): string {
  return indicator === "failed" ? theme.colors.statusDanger
    : indicator === "needs_input" || indicator === "attention" ? theme.colors.statusWarning
    : indicator === "running" ? theme.colors.accent : theme.colors.statusSuccess;
}

export function palette(theme: Theme) {
  const dark = isDarkSurface(theme.colors.surface0);
  return {
    muted: theme.colors.foregroundMuted,
    tone: (field: keyof typeof fieldColors) => identityText(fieldColors[field]!, dark),
    identity: (color: IdentityColor) => identityText(color, dark),
  };
}

// Approved open PR icon in Lucide's 24x24 stroke style: a PR with a checkmark in the top-right corner.
export const PR_APPROVED_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><line x1="6" y1="9" x2="6" y2="21"/><circle cx="18" cy="18" r="3"/><path d="M18 12v3"/><path d="m14 6.5 2.5 2.5L21 4.5"/></svg>';

// A PR's or issue's icon and color for its state (and approval), shared by rows, the details panel and Edit details.
export function linkLook(kind: CardLink["kind"], state: GithubState | undefined, theme: Theme, review?: string | null): { icon: string; svg?: string; color: string } {
  const { muted, identity } = palette(theme);
  const color = state === "open" ? identity("emerald") : state === "merged" ? identity("violet")
    : state === "closed" ? (kind === "issue" ? identity("violet") : identity("red")) : kind === "issue" ? identity("pink") : state === "draft" ? muted : identity("indigo");
  if (kind === "pr" && state === "open" && review === "approved") {
    return { icon: "git-pull-request-approved", svg: PR_APPROVED_SVG, color };
  }
  const icon = kind === "issue" ? (state === "closed" ? "circle-check" : "circle-dot")
    : state === "merged" ? "git-merge" : state === "closed" ? "git-pull-request-closed" : state === "draft" ? "git-pull-request-draft" : "git-pull-request";
  return { icon, color };
}

// Pairs adjacent icon+text parts into a single Piece, or emits standalone icon/text/dot pieces in the user's part order.
function iconTextPieces(parts: readonly string[], spec: {
  iconId: string; textId: string | readonly string[]; icon: string; text: string; color: string;
  mono?: boolean; dotId?: string; dotSize?: number;
}): Piece[] {
  const isText = (id: string | undefined) => Array.isArray(spec.textId) ? spec.textId.includes(id ?? "") : id === spec.textId;
  const pieces: Piece[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part === spec.iconId && isText(parts[i + 1])) {
      i++;
      pieces.push({ icon: spec.icon, text: spec.text, color: spec.color, mono: spec.mono });
    } else if (part === spec.iconId) {
      pieces.push({ icon: spec.icon, color: spec.color });
    } else if (isText(part)) {
      pieces.push({ text: spec.text, color: spec.color, mono: spec.mono });
    } else if (spec.dotId && part === spec.dotId) {
      pieces.push({ dot: true, dotSize: spec.dotSize, color: spec.color });
    }
  }
  return pieces;
}

function linkPieces(link: CardLink, theme: Theme, full: boolean, formats?: FieldFormats): Piece[] {
  const { muted } = palette(theme);
  const state = link.state ?? "unknown";
  const { icon, svg, color: stateColor } = linkLook(link.kind, link.state, theme, link.review);
  const word = state === "merged" ? "Merged" : state === "closed" ? "Closed" : state === "draft" ? "Draft" : full && state === "open" ? "Open" : null;
  const ci = link.checks === "success" ? { icon: "circle-check", text: "passed", color: theme.colors.statusSuccess, spin: false }
    : link.checks === "failure" ? { icon: "circle-x", text: "failed", color: theme.colors.statusDanger, spin: false }
    : link.checks === "pending" ? { icon: "loader-circle", text: "running", color: theme.colors.statusWarning, spin: true } : null;
  if (full) {
    const pieces: Piece[] = [{ icon, svg, text: `${link.repository}#${link.number}${word ? ` ${word}` : ""}`, color: stateColor }];
    if (ci) pieces.push({ icon: ci.icon, text: ci.text, color: ci.color, spin: ci.spin });
    if (link.review === "approved") pieces.push({ text: "approved", color: theme.colors.statusSuccess });
    if (link.review === "changes_requested") pieces.push({ text: "changes requested", color: theme.colors.statusDanger });
    if (!link.state && link.status) pieces.push({ text: link.status, color: muted });
    return pieces;
  }

  const parts = activeFieldParts(formats, "links");
  const stateWord = word ?? (!parts.includes("pr_number") && state === "open" ? "Open" : null);
  const pieces: Piece[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part === "pr_icon") {
      if (parts[i + 1] === "pr_number") {
        let text = `#${link.number}`;
        i++;
        if (parts[i + 1] === "pr_state") { if (stateWord) text = `${text} ${stateWord}`; i++; }
        pieces.push({ icon, svg, text, color: stateColor });
      } else if (parts[i + 1] === "pr_state" && stateWord) {
        i++;
        pieces.push({ icon, svg, text: stateWord, color: stateColor });
      } else {
        pieces.push({ icon, svg, color: stateColor });
      }
    } else if (part === "pr_number") {
      let text = `#${link.number}`;
      if (parts[i + 1] === "pr_state") { if (stateWord) text = `${text} ${stateWord}`; i++; }
      pieces.push({ text, color: stateColor });
    } else if (part === "pr_state" && stateWord) {
      pieces.push({ text: stateWord, color: stateColor });
    } else if (part === "ci_icon" && ci) {
      if (parts[i + 1] === "ci_text") { i++; pieces.push({ icon: ci.icon, text: ci.text, color: ci.color, spin: ci.spin }); }
      else pieces.push({ icon: ci.icon, color: ci.color, spin: ci.spin });
    } else if (part === "ci_text" && ci) {
      pieces.push({ text: ci.text, color: ci.color });
    }
  }
  return pieces;
}

function gitStatusPieces(git: NonNullable<CardModel["git"]>, theme: Theme, full: boolean, formats?: FieldFormats): Piece[] {
  const { muted } = palette(theme);
  const parts = full ? ["dirty", "ahead", "behind"] : activeFieldParts(formats, "gitStatus");
  const pieces: Piece[] = [];
  for (const part of parts) {
    if (part === "dirty" && git.dirty) {
      pieces.push({ dot: true, dotLabel: "Uncommitted changes", color: theme.colors.statusWarning, text: full ? "uncommitted changes" : undefined });
    } else if (part === "ahead" && git.ahead !== null) {
      pieces.push({ text: `↑${git.ahead}`, color: git.ahead ? theme.colors.statusSuccess : muted });
    } else if (part === "behind" && git.behind !== null) {
      pieces.push({ text: `↓${git.behind}`, color: git.behind ? theme.colors.statusWarning : muted });
    }
  }
  return pieces;
}

// `fields` null means every field (the details panel). `full` shows complete paths and link details.
export function fieldItems(model: CardModel, theme: Theme, options: {
  fields: ReadonlySet<CardField> | null;
  full: boolean;
  now: number;
  includeLastActivity?: boolean;
  fieldFormats?: FieldFormats;
  order?: readonly CardField[];
}): FieldItem[] {
  const { muted, tone, identity } = palette(theme);
  const has = (field: CardField) => !options.fields || options.fields.has(field);
  const formats = options.full ? undefined : options.fieldFormats;
  const entries: { item: FieldItem; members: CardField[] }[] = [];

  if (has("host") && model.hostLabel) {
    const color = model.hostColor ? identity(model.hostColor) : tone("host");
    const parts = options.full ? ["icon", "name"] : activeFieldParts(formats, "host");
    const pieces = iconTextPieces(parts, { iconId: "icon", textId: "name", icon: "server", text: model.hostLabel, color, dotId: "dot", dotSize: 7 });
    if (pieces.length) entries.push({ item: { key: "host", label: `Host ${model.hostLabel}`, pieces }, members: ["host"] });
  }

  const projectParts = has("project") ? (options.full ? ["name", "path"] : activeFieldParts(formats, "project")) : [];
  const wsParts = has("workspaceName") ? (options.full ? ["name"] : activeFieldParts(formats, "workspaceName")) : [];
  const projectLabel = [
    projectParts.includes("name") ? model.project : null,
    wsParts.includes("name") && model.workspaceName && model.workspaceName !== model.title ? model.workspaceName : null,
  ].filter(Boolean).join(" › ");
  const projectPath = projectParts.includes("path") && model.projectPath ? displayPath(model.projectPath, true) : null;
  const projectText = [projectLabel || null, projectPath].filter(Boolean).join(" · ");
  if (projectText) {
    entries.push({
      item: { key: "project", label: `Project ${projectLabel || projectText}`, pieces: [{ text: projectText, color: tone("project") }] },
      members: [has("project") ? "project" : "workspaceName", ...(has("workspaceName") ? ["workspaceName" as const] : [])],
    });
  }

  const agent = model.agent;
  if (agent && (has("agentBrand") || has("model") || has("thinking"))) {
    const brandParts = has("agentBrand") ? (options.full ? ["icon", "name"] : activeFieldParts(formats, "agentBrand")) : [];
    const modelParts = has("model") ? (options.full ? ["name", "id"] : activeFieldParts(formats, "model")) : [];
    const thinkParts = has("thinking") ? (options.full ? ["icon", "level"] : activeFieldParts(formats, "thinking")) : [];
    const pieces: Piece[] = [];
    const showProvider = brandParts.includes("name") && (!modelParts.includes("name") || !agent.model);
    const modelName = modelParts.includes("name") ? agent.model : null;
    const baseName = [showProvider ? agent.provider : null, modelName].filter(Boolean).join(" ");
    const showId = modelParts.includes("id") && agent.modelId && agent.modelId !== agent.model;
    const text = showId ? (baseName ? `${baseName} (${agent.modelId})` : agent.modelId!) : baseName;
    const showIcon = brandParts.includes("icon");
    if (showIcon || text) {
      pieces.push({ icon: showIcon && !agent.iconSvg ? "bot" : undefined, svg: showIcon ? agent.iconSvg : null, text: text || undefined, color: tone("model"), bold: true });
    }
    if (thinkParts.length && agent.thinking) {
      pieces.push(...iconTextPieces(thinkParts, { iconId: "icon", textId: "level", icon: "brain", text: agent.thinking, color: tone("thinking") }));
    }
    if (options.full && agent.status) pieces.push({ text: `agent ${agent.status}`, color: muted });
    if (pieces.length) {
      const members = (["agentBrand", "model", "thinking"] as const).filter(has);
      entries.push({ item: { key: "agent", label: "Agent", pieces }, members });
    }
  }

  if (has("branch") && model.branch) {
    const branchParts = options.full ? ["icon", "name"] : activeFieldParts(formats, "branch");
    const pieces = [
      ...iconTextPieces(branchParts, { iconId: "icon", textId: "name", icon: "git-branch", text: model.branch, color: tone("branch"), mono: true }),
      ...(has("gitStatus") && model.git ? gitStatusPieces(model.git, theme, options.full, formats) : []),
    ];
    if (pieces.length) entries.push({ item: { key: "branch", label: "Branch", pieces }, members: has("gitStatus") ? ["branch", "gitStatus"] : ["branch"] });
  } else if (has("gitStatus") && model.git) {
    const pieces = gitStatusPieces(model.git, theme, options.full, formats);
    if (pieces.length) entries.push({ item: { key: "gitStatus", label: "Git status", pieces }, members: ["gitStatus"] });
  }

  if ((has("folder") || has("fullPath")) && model.directory) {
    const isFull = options.full || has("fullPath");
    const pathParts = options.full ? ["icon", isFull ? "path" : "name"] : activeFieldParts(formats, isFull ? "fullPath" : "folder");
    const pieces = iconTextPieces(pathParts, { iconId: "icon", textId: ["name", "path"], icon: "folder", text: displayPath(model.directory, isFull), color: tone("folder") });
    if (pieces.length) {
      entries.push({
        item: { key: "folder", label: "Folder", pieces },
        members: [has("folder") ? "folder" : "fullPath", ...(has("fullPath") ? ["fullPath" as const] : [])],
      });
    }
  }

  if (has("links")) {
    for (const link of model.links) {
      const pieces = linkPieces(link, theme, options.full, formats);
      if (pieces.length) entries.push({ item: { key: link.url, label: `${link.kind === "pr" ? "PR" : "Issue"} ${link.number}`, pieces, link }, members: ["links"] });
    }
  }

  const total = model.subtasks.running + model.subtasks.done + model.subtasks.failed;
  if (has("subtasks") && total) {
    const parts = options.full ? ["icon", "running", "done", "failed"] : activeFieldParts(formats, "subtasks");
    const counts: string[] = [];
    let hasIcon = false;
    const pieces: Piece[] = [];
    const flushCounts = () => {
      if (!counts.length && !hasIcon) return;
      pieces.push({ icon: hasIcon ? "network" : undefined, text: counts.length ? counts.join(", ") : undefined, color: tone("subtasks") });
      counts.length = 0;
      hasIcon = false;
    };
    for (const part of parts) {
      if (part === "icon") { if (counts.length) flushCounts(); hasIcon = true; }
      else if (part === "running" && model.subtasks.running) counts.push(`${model.subtasks.running} running`);
      else if (part === "done" && model.subtasks.done) counts.push(`${model.subtasks.done} done`);
      else if (part === "failed" && model.subtasks.failed) counts.push(`${model.subtasks.failed} failed`);
    }
    flushCounts();
    if (pieces.length) entries.push({ item: { key: "subtasks", label: "Subtasks", pieces }, members: ["subtasks"] });
  }

  if (has("timer") && model.timer.at !== null) {
    const at = options.full ? formatDateTime(model.timer.at) : formatClock(model.timer.at, options.now);
    const timeText = options.full ? `${model.timer.running ? "started" : "finished"} ${at}` : at;
    const hasDuration = model.timer.running || model.timer.elapsed !== null;
    const durationText = model.timer.running ? formatDuration(Math.max(0, options.now - model.timer.at))
      : model.timer.elapsed !== null ? (options.full ? `took ${formatDuration(model.timer.elapsed)}` : formatDuration(model.timer.elapsed)) : null;
    const parts = options.full ? ["clock_icon", "time", "duration_icon", "duration"] : activeFieldParts(formats, "timer");
    const pieces: Piece[] = [];
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part === "clock_icon") {
        if (parts[i + 1] === "time") { i++; pieces.push({ icon: "clock", text: timeText, color: tone("timer") }); }
        else pieces.push({ icon: "clock", color: tone("timer") });
      } else if (part === "time") {
        pieces.push({ text: timeText, color: tone("timer") });
      } else if (part === "duration_icon" && hasDuration) {
        if (parts[i + 1] === "duration") {
          i++;
          pieces.push({ icon: "hourglass", color: tone("timer"), liveSince: model.timer.running ? model.timer.at : undefined, text: durationText ?? undefined });
        } else {
          pieces.push({ icon: "hourglass", color: tone("timer") });
        }
      } else if (part === "duration" && hasDuration) {
        pieces.push({ color: tone("timer"), liveSince: model.timer.running ? model.timer.at : undefined, text: durationText ?? undefined });
      }
    }
    if (pieces.length) entries.push({ item: { key: "timer", label: "Run", pieces }, members: ["timer"] });
  }

  if (options.includeLastActivity && has("lastActivity") && model.lastActivity) {
    const parts = options.full ? ["time"] : activeFieldParts(formats, "lastActivity");
    const pieces = iconTextPieces(parts, { iconId: "icon", textId: "time", icon: "clock", text: model.lastActivity, color: muted });
    if (pieces.length) entries.push({ item: { key: "lastActivity", label: `Last activity ${model.lastActivity}`, pieces }, members: ["lastActivity"] });
  }

  if (options.order && options.order.length > 0) {
    const rank = (members: CardField[]) => members.reduce((best, member) => {
      const index = options.order!.indexOf(member);
      return index !== -1 && index < best ? index : best;
    }, Number.MAX_SAFE_INTEGER);
    entries.sort((a, b) => rank(a.members) - rank(b.members));
  }

  return entries.map((entry) => entry.item);
}

// The extra lines only the details panel shows: status first, then last activity and notes.
export function detailExtras(model: CardModel, theme: Theme) {
  const { muted } = palette(theme);
  return {
    status: { icon: model.indicator === "running" ? "loader-circle" : "circle-dot", spin: model.indicator === "running", color: statusColor(theme, model.indicator),
      text: model.indicatorLabel ? `${model.indicatorLabel}${model.statusSince != null ? ` since ${formatDateTime(model.statusSince)}` : ""}` : null },
    lastActivity: model.lastActivityAt != null ? { icon: "clock", color: muted, text: `Last active ${formatDateTime(model.lastActivityAt)}` } : null,
    notes: model.notes ? { icon: "sticky-note", color: muted, text: model.notes } : null,
  };
}
