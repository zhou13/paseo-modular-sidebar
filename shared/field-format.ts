// Per-field display parts: each workspace row field can toggle and reorder its parts (e.g. {pr_icon} {pr_link} {ci_icon} {ci_text}).
import type { CardField } from "./cards";

export type FieldPartSpec = {
  id: string;
  token: string;
  label: string;
  defaultOn: boolean;
};

export const fieldPartSpecs: Record<CardField, readonly FieldPartSpec[]> = {
  host: [
    { id: "icon", token: "{host_icon}", label: "Icon", defaultOn: true },
    { id: "name", token: "{host_name}", label: "Name", defaultOn: true },
    { id: "dot", token: "{host_dot}", label: "Color dot", defaultOn: false },
  ],
  links: [
    { id: "pr_icon", token: "{pr_icon}", label: "PR / issue icon", defaultOn: true },
    { id: "pr_number", token: "{pr_link}", label: "Number", defaultOn: true },
    { id: "pr_state", token: "{pr_state}", label: "State", defaultOn: true },
    { id: "ci_icon", token: "{ci_icon}", label: "CI icon", defaultOn: true },
    { id: "ci_text", token: "{ci_text}", label: "CI status", defaultOn: true },
  ],
  branch: [
    { id: "icon", token: "{branch_icon}", label: "Icon", defaultOn: true },
    { id: "name", token: "{branch_name}", label: "Name", defaultOn: true },
  ],
  gitStatus: [
    { id: "dirty", token: "{dirty_dot}", label: "Dirty dot", defaultOn: true },
    { id: "ahead", token: "{ahead}", label: "Ahead", defaultOn: true },
    { id: "behind", token: "{behind}", label: "Behind", defaultOn: true },
  ],
  agentBrand: [
    { id: "icon", token: "{agent_icon}", label: "Icon", defaultOn: true },
    { id: "name", token: "{provider}", label: "Provider", defaultOn: true },
  ],
  model: [
    { id: "name", token: "{model}", label: "Model name", defaultOn: true },
    { id: "id", token: "{model_id}", label: "Model ID", defaultOn: false },
  ],
  thinking: [
    { id: "icon", token: "{thinking_icon}", label: "Icon", defaultOn: true },
    { id: "level", token: "{thinking}", label: "Level", defaultOn: true },
  ],
  project: [
    { id: "name", token: "{project}", label: "Name", defaultOn: true },
    { id: "path", token: "{project_path}", label: "Path", defaultOn: false },
  ],
  projectIcon: [],
  workspaceName: [
    { id: "name", token: "{workspace}", label: "Name", defaultOn: true },
  ],
  folder: [
    { id: "icon", token: "{folder_icon}", label: "Icon", defaultOn: true },
    { id: "name", token: "{folder}", label: "Name", defaultOn: true },
  ],
  fullPath: [
    { id: "icon", token: "{path_icon}", label: "Icon", defaultOn: true },
    { id: "path", token: "{full_path}", label: "Full path", defaultOn: true },
  ],
  labels: [
    { id: "chips", token: "{labels}", label: "Labels", defaultOn: true },
    { id: "overflow", token: "{+N}", label: "+N overflow", defaultOn: true },
  ],
  notes: [
    { id: "icon", token: "{note_icon}", label: "Icon", defaultOn: false },
    { id: "text", token: "{notes}", label: "Text", defaultOn: true },
  ],
  subtasks: [
    { id: "icon", token: "{subtasks_icon}", label: "Icon", defaultOn: true },
    { id: "running", token: "{running}", label: "Running", defaultOn: true },
    { id: "done", token: "{done}", label: "Done", defaultOn: true },
    { id: "failed", token: "{failed}", label: "Failed", defaultOn: true },
  ],
  timer: [
    { id: "clock_icon", token: "{clock_icon}", label: "Clock icon", defaultOn: true },
    { id: "time", token: "{time}", label: "Time", defaultOn: true },
    { id: "duration_icon", token: "{duration_icon}", label: "Duration icon", defaultOn: true },
    { id: "duration", token: "{duration}", label: "Duration", defaultOn: true },
  ],
  lastActivity: [
    { id: "icon", token: "{activity_icon}", label: "Icon", defaultOn: false },
    { id: "time", token: "{activity}", label: "Time", defaultOn: true },
  ],
};

export type FieldFormats = Partial<Record<CardField, string[]>>;

export function defaultFieldParts(field: CardField): string[] {
  return fieldPartSpecs[field].filter((part) => part.defaultOn).map((part) => part.id);
}

// Filters unknown or duplicate part IDs while preserving the user's chosen order.
export function sanitizeFieldParts(field: CardField, parts: readonly unknown[]): string[] {
  const valid = new Set(fieldPartSpecs[field].map((part) => part.id));
  const out: string[] = [];
  for (const part of parts) {
    if (typeof part === "string" && valid.has(part) && !out.includes(part)) out.push(part);
  }
  return out;
}

export function activeFieldParts(formats: FieldFormats | undefined, field: CardField): string[] {
  const custom = formats?.[field];
  return custom !== undefined ? sanitizeFieldParts(field, custom) : defaultFieldParts(field);
}

export function isDefaultFieldParts(field: CardField, parts: readonly string[]): boolean {
  const defaults = defaultFieldParts(field);
  return parts.length === defaults.length && parts.every((part, index) => part === defaults[index]);
}

export function normalizeFieldFormats(formats: FieldFormats | undefined): FieldFormats {
  if (!formats) return {};
  const next: FieldFormats = {};
  for (const [key, value] of Object.entries(formats)) {
    const field = key as CardField;
    if (!(field in fieldPartSpecs) || !Array.isArray(value)) continue;
    const clean = sanitizeFieldParts(field, value);
    if (!isDefaultFieldParts(field, clean)) next[field] = clean;
  }
  return next;
}

export function toggleFieldPart(parts: readonly string[], partId: string, field: CardField): string[] {
  const valid = fieldPartSpecs[field].some((part) => part.id === partId);
  if (!valid) return [...parts];
  return parts.includes(partId) ? parts.filter((id) => id !== partId) : [...parts, partId];
}

export function moveFieldPart(parts: readonly string[], dragged: string, target: string, position: "before" | "after"): string[] {
  if (dragged === target || !parts.includes(dragged) || !parts.includes(target)) return [...parts];
  const rest = parts.filter((id) => id !== dragged);
  const index = rest.indexOf(target);
  rest.splice(position === "before" ? index : index + 1, 0, dragged);
  return rest;
}

export function formatTemplateText(field: CardField, parts: readonly string[]): string {
  const tokens = new Map(fieldPartSpecs[field].map((part) => [part.id, part.token]));
  return parts.map((id) => tokens.get(id)).filter((token): token is string => Boolean(token)).join(" ");
}
