import { beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, createEvent, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CardSettingsScreen } from "../client/card-settings";
import { OrganizerSidebar } from "../client/sidebar";
import { getDocument, makeIndex, openedLinks, resetHost, setWorkspaces, theme, workspace } from "../preview/host";

beforeEach(resetHost);
const settings = () => render(<CardSettingsScreen theme={theme} layout={{ compact: false, platform: "web" }} />);
const checked = (role: "radio" | "checkbox", name: string) => screen.getByRole(role, { name }).getAttribute("aria-checked");

it("switches style, edits Custom from the fields on screen, and updates the preview", async () => {
  settings();
  expect(checked("radio", "View Custom")).toBe("true");
  expect(screen.queryByLabelText("Subtasks")).toBeNull();
  fireEvent.click(screen.getByRole("radio", { name: "View Full" }));
  await waitFor(() => expect(checked("radio", "View Full")).toBe("true"));
  expect(checked("checkbox", "Subtask summary")).toBe("true");
  expect(screen.getByLabelText("Subtasks").textContent).toBe("2 running, 1 done");
  fireEvent.click(screen.getByRole("checkbox", { name: "Model" }));
  await waitFor(() => expect(checked("radio", "View Custom")).toBe("true"));
  expect(checked("checkbox", "Subtask summary")).toBe("true");
  expect(checked("checkbox", "Model")).toBe("false");
  expect(getDocument("cards").custom.fields).not.toContain("model");
});

it("saves labels shown, title lines per device, phone mode, and resets only row settings", async () => {
  settings();
  fireEvent.click(screen.getByRole("radio", { name: "Labels shown 1" }));
  fireEvent.click(screen.getByRole("radio", { name: "Title lines All" }));
  await waitFor(() => expect(getDocument("cards").custom.labelLimit).toBe("1"));
  await waitFor(() => expect(getDocument("preferences").titleLines).toBe("all"));
  fireEvent.click(screen.getByRole("switch", { name: "Use the Compact view on phones" }));
  await waitFor(() => expect(getDocument("cards").minimalOnPhones).toBe(false));
  fireEvent.click(screen.getByRole("button", { name: "Reset rows" }));
  expect(screen.getByText("Are you sure?")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Cancel reset" }));
  expect(screen.queryByText("Are you sure?")).toBeNull();
  expect(getDocument("cards").minimalOnPhones).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Reset rows" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm reset" }));
  await waitFor(() => expect(getDocument("cards")).toEqual({
    mode: "custom",
    custom: {
      fields: expect.any(Array), labelLimit: "3", rowCount: 4, fieldRows: {}, fieldAlign: {},
      fieldOrder: [], fieldFormats: {}, leadingIcon: true, activeHighlight: "border",
    },
    minimalOnPhones: true,
  }));
  await waitFor(() => expect(getDocument("preferences").titleLines).toBe("2"));
  expect(getDocument("preferences").collapsed).toEqual([]);
});

it("draws sidebar cards from the saved settings and Compact cards on phones by default", async () => {
  settings().unmount();
  const sidebar = (compact: boolean, platform: "web" | "android" = "web") => render(<OrganizerSidebar theme={theme} layout={{ compact, platform }} index={makeIndex()}
    active={{ workspace: null, agent: null }} navigation={{ openWorkspace: vi.fn(), openAgent: vi.fn(), openTerminal: vi.fn(), openProject: vi.fn() }} dismiss={vi.fn()} />);
  const view = sidebar(false);
  expect(screen.getByText(/Custom groups and a calmer workspace list/)).toBeTruthy();
  view.unmount();
  // Android defaults to Compact view (1-line rows without notes).
  const android = sidebar(false, "android");
  expect(screen.queryByText(/Custom groups and a calmer workspace list/)).toBeNull();
  android.unmount();
  settings();
  fireEvent.click(screen.getByRole("switch", { name: "Use the Compact view on phones" }));
  await waitFor(() => expect(getDocument("cards").minimalOnPhones).toBe(false));
  cleanup();
  sidebar(true, "android");
  expect(screen.getByText(/Custom groups and a calmer workspace list/)).toBeTruthy();
});

it("opens the plugin's settings from the ⋯ menu", () => {
  const openCardSettings = vi.fn();
  render(<OrganizerSidebar theme={theme} layout={{ compact: false, platform: "web" }} index={makeIndex()} openCardSettings={openCardSettings}
    active={{ workspace: null, agent: null }} navigation={{ openWorkspace: vi.fn(), openAgent: vi.fn(), openTerminal: vi.fn(), openProject: vi.fn() }} dismiss={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "View, currently Custom" }));
  expect(screen.queryByRole("button", { name: "Row settings" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "More options" }));
  fireEvent.click(screen.getByRole("button", { name: "Plugin settings" }));
  expect(openCardSettings).toHaveBeenCalled();
});

it("switches Simple, Full and Custom from the View dropdown and keeps Custom", async () => {
  const sidebar = render(<OrganizerSidebar theme={theme} layout={{ compact: false, platform: "web" }} index={makeIndex()}
    active={{ workspace: null, agent: null }} navigation={{ openWorkspace: vi.fn(), openAgent: vi.fn(), openTerminal: vi.fn(), openProject: vi.fn() }} dismiss={vi.fn()} />);
  expect(screen.queryByRole("radio", { name: "View Custom" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "View, currently Custom" }));
  expect(screen.getByRole("button", { name: "View Custom" }).getAttribute("aria-selected")).toBe("true");
  expect(screen.getByText(/Custom groups and a calmer workspace list/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "View Simple" }));
  await waitFor(() => expect(screen.queryByText(/Custom groups and a calmer workspace list/)).toBeNull());
  expect(getDocument("cards").mode).toBe("simple");
  fireEvent.click(screen.getByRole("button", { name: "View, currently Simple" }));
  fireEvent.click(screen.getByRole("button", { name: "View Custom" }));
  await waitFor(() => expect(screen.getByText(/Custom groups and a calmer workspace list/)).toBeTruthy());
  sidebar.unmount();
});

it("keeps group headers at the top while scrolling unless turned off in settings", async () => {
  const header = () => screen.getByRole("button", { name: "Collapse In progress" }).parentElement!.parentElement as HTMLElement;
  const sidebar = () => render(<OrganizerSidebar theme={theme} layout={{ compact: false, platform: "web" }} index={makeIndex()}
    active={{ workspace: null, agent: null }} navigation={{ openWorkspace: vi.fn(), openAgent: vi.fn(), openTerminal: vi.fn(), openProject: vi.fn() }} dismiss={vi.fn()} />);
  let view = sidebar();
  expect(header().style.position).toBe("sticky");
  // Subgroups pin just below their parent's header.
  expect((screen.getByRole("button", { name: "Collapse Interface" }).parentElement!.parentElement as HTMLElement).style.top).toBe("42px");
  // A subgroup header is shorter than a top-level one.
  const subgroup = screen.getByRole("button", { name: "Collapse Interface" }).parentElement!.parentElement as HTMLElement;
  expect(subgroup.style.paddingTop).toBe("4px");
  expect((screen.getByRole("button", { name: "Collapse Interface" }) as HTMLElement).style.minHeight).toBe("24px");
  view.unmount();
  const settings = render(<CardSettingsScreen theme={theme} layout={{ compact: false, platform: "web" }} />);
  fireEvent.click(screen.getByRole("switch", { name: "Sticky group headers" }));
  await waitFor(() => expect(getDocument("preferences").stickyHeaders).toBe(false));
  settings.unmount();
  view = sidebar();
  expect(header().style.position).not.toBe("sticky");
  view.unmount();
});

it("opens links in a Paseo browser tab in the desktop app unless turned off in settings", async () => {
  const userAgent = vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 Paseo Electron/39.0.0");
  openedLinks.length = 0;
  const openInBrowser = vi.fn();
  const sidebar = () => render(<OrganizerSidebar theme={theme} layout={{ compact: false, platform: "web" }} index={makeIndex()} openInBrowser={openInBrowser}
    active={{ workspace: null, agent: null }} navigation={{ openWorkspace: vi.fn(), openAgent: vi.fn(), openTerminal: vi.fn(), openProject: vi.fn() }} dismiss={vi.fn()} />);
  const openPr = () => fireEvent.click(screen.getByRole("link", { name: "Open PR getpaseo/paseo#412" }));
  let view = sidebar();
  openPr();
  expect(openInBrowser).toHaveBeenCalledWith("https://github.com/getpaseo/paseo/pull/412", expect.objectContaining({ id: "sidebar" }));
  expect(openedLinks).toEqual([]);
  view.unmount();
  const screenView = settings();
  expect((screen.getByRole("switch", { name: "Open links in Paseo browser tabs" }) as HTMLInputElement).checked).toBe(true);
  fireEvent.click(screen.getByRole("switch", { name: "Open links in Paseo browser tabs" }));
  await waitFor(() => expect(getDocument("preferences").linksInPaseo).toBe(false));
  screenView.unmount();
  openInBrowser.mockClear();
  view = sidebar();
  openPr();
  expect(openInBrowser).not.toHaveBeenCalled();
  expect(openedLinks).toEqual(["https://github.com/getpaseo/paseo/pull/412"]);
  view.unmount();
  userAgent.mockRestore();
});

it("chooses whether a colored group tints just its header or its whole group, on this device", async () => {
  const view = settings();
  expect(screen.getByRole("radio", { name: "Group colors Header and workspaces" }).getAttribute("aria-checked")).toBe("true");
  fireEvent.click(screen.getByRole("radio", { name: "Group colors Header" }));
  await waitFor(() => expect(getDocument("preferences").groupColorFill).toBe("header"));
  view.unmount();
});

it("changes group spacing between compact, normal, and relaxed on this device", async () => {
  const view = settings();
  expect(screen.getByRole("radio", { name: "Group spacing Normal" }).getAttribute("aria-checked")).toBe("true");
  fireEvent.click(screen.getByRole("radio", { name: "Group spacing Compact" }));
  await waitFor(() => expect(getDocument("preferences").groupSpacing).toBe("compact"));
  fireEvent.click(screen.getByRole("radio", { name: "Group spacing Relaxed" }));
  await waitFor(() => expect(getDocument("preferences").groupSpacing).toBe("relaxed"));
  view.unmount();
});

it("shows, hides, and resets toolbar buttons in plugin settings", async () => {
  const view = settings();
  // By default, Back & forward and Collapse all are hidden and labels are off.
  expect(screen.getByRole("checkbox", { name: "Toolbar Back & forward" }).getAttribute("aria-checked")).toBe("false");
  expect(screen.getByRole("checkbox", { name: "Toolbar Collapse all" }).getAttribute("aria-checked")).toBe("false");
  expect((screen.getByRole("switch", { name: "Show button labels" }) as HTMLInputElement).checked).toBe(false);
  fireEvent.click(screen.getByRole("checkbox", { name: "Toolbar Saved" }));
  await waitFor(() => expect(getDocument("preferences").toolbarHidden).toEqual(["saved", "history", "collapseAll"]));
  fireEvent.click(screen.getByRole("checkbox", { name: "Toolbar Collapse all" }));
  await waitFor(() => expect(getDocument("preferences").toolbarHidden).toEqual(["saved", "history"]));
  fireEvent.click(screen.getByRole("button", { name: "Reset toolbar" }));
  await waitFor(() => expect(getDocument("preferences").toolbarHidden).toEqual(["history", "collapseAll"]));
  expect(getDocument("preferences").toolbarLabels).toBe(false);
  view.unmount();
});

it("configures Compact fill highlight, left/right drag layout (including Title), and automatic field format cards", async () => {
  const view = settings();
  expect(screen.getByLabelText("Host dev-box")).toBeTruthy();
  expect(screen.getByTestId("field-config-host")).toBeTruthy();
  expect(screen.getByTestId("field-config-labels")).toBeTruthy();
  expect(screen.getByTestId("active-outline")).toBeTruthy();
  expect(screen.getByTestId("row-layout-line-1-left").contains(screen.getByTestId("row-field-chip-title"))).toBe(true);
  // Toggling Host off removes it from preview and hides its config card.
  fireEvent.click(screen.getByRole("checkbox", { name: "Host" }));
  await waitFor(() => expect(screen.queryByLabelText("Host dev-box")).toBeNull());
  expect(screen.queryByTestId("field-config-host")).toBeNull();
  // Switch to Compact 1-line preset (Fill active highlight, icon-only PR, dot-only Host).
  fireEvent.click(screen.getByRole("radio", { name: "View Compact" }));
  await waitFor(() => expect(getDocument("cards").mode).toBe("compact"));
  expect(checked("radio", "Active row highlight Fill")).toBe("true");
  expect(checked("radio", "Group spacing Compact")).toBe("true");
  expect(screen.queryByTestId("active-outline")).toBeNull();
  expect(screen.queryByTestId("field-config-labels")).toBeNull();
  expect(screen.queryByTestId("field-config-host")).toBeNull();
  expect(screen.getByTestId("field-config-title")).toBeTruthy();
  expect(screen.getByTestId("field-config-links")).toBeTruthy();
  expect(screen.getByTestId("field-format-template-links").textContent).toBe("{pr_icon} {ci_icon}");
  // Enable Number and drag CI icon before PR icon.
  fireEvent.click(screen.getByRole("checkbox", { name: "Linked PRs and issues part Number" }));
  await waitFor(() => expect(screen.getByTestId("field-format-template-links").textContent).toBe("{pr_icon} {ci_icon} {pr_link}"));
  const ciPart = screen.getByTestId("field-part-links-ci_icon");
  fireEvent.dragStart(ciPart);
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  const prIconPart = screen.getByTestId("field-part-links-pr_icon");
  vi.spyOn(prIconPart, "getBoundingClientRect").mockReturnValue({ top: 0, height: 24, left: 0, width: 100 } as DOMRect);
  for (const make of [createEvent.dragOver, createEvent.drop]) {
    const event = make(prIconPart);
    Object.defineProperty(event, "clientX", { value: 10 });
    fireEvent(prIconPart, event);
  }
  fireEvent.dragEnd(ciPart);
  await waitFor(() => expect(getDocument("cards").custom.fieldFormats.links).toEqual(["ci_icon", "pr_icon", "pr_number"]));
  // Resetting a field resets only its own format, keeping its row placement.
  fireEvent.click(screen.getByRole("button", { name: "Reset Linked PRs and issues format" }));
  await waitFor(() => expect(getDocument("cards").custom.fieldFormats.links).toBeUndefined());
  expect(getDocument("cards").custom.fieldRows.links).toBe(1);
  // Drag Title to Line 1 Right.
  const titleChip = screen.getByTestId("row-field-chip-title");
  fireEvent.dragStart(titleChip);
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  const line1Right = screen.getByTestId("row-layout-line-1-right");
  for (const make of [createEvent.dragOver, createEvent.drop]) fireEvent(line1Right, make(line1Right));
  fireEvent.dragEnd(titleChip);
  await waitFor(() => expect(getDocument("cards").custom.fieldAlign.title).toBe("right"));
  view.unmount();
});

it("shows Hide local and Host format parts only when the Host field is enabled", async () => {
  localStorage.setItem("@paseo:daemon-registry", JSON.stringify([
    { serverId: "m5-pro", connections: [{ id: "direct:127.0.0.1:6767", type: "direct", endpoint: "127.0.0.1:6767" }] },
    { serverId: "hyperpod-h100-01", connections: [{ id: "relay", type: "relay", endpoint: "https://relay.paseo.sh" }] },
  ]));
  setWorkspaces([
    workspace("local-job", "Mac task", { hostId: "m5-pro" }),
    workspace("remote-job", "H100 training", { hostId: "hyperpod-h100-01" }),
  ]);
  const view = settings();
  expect((screen.getByRole("switch", { name: "Hide local" }) as HTMLInputElement).checked).toBe(true);
  fireEvent.click(screen.getByRole("switch", { name: "Hide local" }));
  await waitFor(() => expect(getDocument("preferences").hideLocalHost).toBe(false));
  view.unmount();
  const sidebar = render(<OrganizerSidebar theme={theme} layout={{ compact: false, platform: "web" }} index={makeIndex({ hostId: "hyperpod-h100-01" })}
    active={{ workspace: null, agent: null }} navigation={{ openWorkspace: vi.fn(), openAgent: vi.fn(), openTerminal: vi.fn(), openProject: vi.fn() }} dismiss={vi.fn()} />);
  expect(screen.getByLabelText("Host m5-pro").textContent).toBe("m5-pro");
  expect(screen.getByLabelText("Host hyperpod-h100-01").textContent).toBe("hyperpod-h100-01");
  sidebar.unmount();
  localStorage.clear();
});
