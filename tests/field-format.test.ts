import { describe, expect, it } from "vitest";
import {
  activeFieldParts, defaultFieldParts, formatTemplateText, moveFieldPart, normalizeFieldFormats, toggleFieldPart,
} from "../shared/field-format";

describe("field format parts", () => {
  it("returns sensible defaults and formats tokens for PR links and hosts", () => {
    expect(defaultFieldParts("links")).toEqual(["pr_icon", "pr_number", "pr_state", "ci_icon", "ci_text"]);
    expect(formatTemplateText("links", defaultFieldParts("links"))).toBe("{pr_icon} {pr_link} {pr_state} {ci_icon} {ci_text}");
    expect(defaultFieldParts("host")).toEqual(["icon", "name"]);
    expect(formatTemplateText("host", ["dot"])).toBe("{host_dot}");
  });

  it("toggles and reorders parts cleanly while rejecting unknown parts", () => {
    const base = defaultFieldParts("links");
    const shorter = toggleFieldPart(base, "ci_text", "links");
    expect(shorter).toEqual(["pr_icon", "pr_number", "pr_state", "ci_icon"]);
    const reordered = moveFieldPart(shorter, "ci_icon", "pr_icon", "before");
    expect(reordered).toEqual(["ci_icon", "pr_icon", "pr_number", "pr_state"]);
    expect(toggleFieldPart(reordered, "ci_text", "links")).toEqual(["ci_icon", "pr_icon", "pr_number", "pr_state", "ci_text"]);
    expect(toggleFieldPart(reordered, "review", "links")).toEqual(reordered);
    expect(toggleFieldPart(reordered, "bogus", "links")).toEqual(reordered);
  });

  it("normalizes saved formats by dropping defaults, duplicates, and unknown parts", () => {
    expect(normalizeFieldFormats({
      links: ["pr_icon", "pr_icon", "bogus"],
      host: ["icon", "name"], // matches default -> omitted
      branch: [],
    })).toEqual({
      links: ["pr_icon"],
      branch: [],
    });
    expect(activeFieldParts({ links: ["pr_icon", "bogus", "pr_icon"] }, "links")).toEqual(["pr_icon"]);
  });
});
