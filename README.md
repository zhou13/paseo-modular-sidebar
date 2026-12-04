<p align="center">
  <img src="assets/logo.svg" width="120" height="120" alt="Modular sidebar logo">
</p>

<h1 align="center">Modular sidebar</h1>

<p align="center">
  <strong>A modular, group-based workspace sidebar for <a href="https://paseo.sh">Paseo</a>, with confetti when your PRs merge.</strong><br>
  Organize workspaces in nested groups and customize every row, field format, group density, and toolbar button across every host.
</p>

<p align="center">
  <a href="https://github.com/zhou13/paseo-modular-sidebar/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/zhou13/paseo-modular-sidebar/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Paseo 0.16 or later" src="https://img.shields.io/badge/Paseo-0.16%2B-8b5cf6">
  <img alt="Desktop, web and mobile" src="https://img.shields.io/badge/runs%20on-desktop%20%C2%B7%20web%20%C2%B7%20mobile-0ea5e9">
  <img alt="Version 0.2.2" src="https://img.shields.io/badge/version-0.2.2-10b981">
</p>

---

<p align="center">
  <img src="assets/screenshots/compact.png" width="330" alt="Compact view with single-line rows, compact nested colored groups, Paseo-native status bars, PR and CI icons, and a customized icon-only toolbar">
  &nbsp;
  <img src="assets/screenshots/sidebar.png" width="330" alt="Rich multi-line Custom view with nested groups, agent models, branches, git status, PR numbers, CI results, labels, and notes">
</p>

When you run a dozen agents at once, a flat list of workspaces stops working. **Modular sidebar** replaces Paseo's sidebar with one you can tailor down to the pixel: switch between an ultra-dense **Compact** single-line list (automatically paired with compact group headers and enabled by default on Android & iOS) and a rich multi-line **Custom** layout with 1–4 lines per row, draggable Left/Right slots, per-field formatting, a customizable toolbar, Paseo-native status bars, instant search by issue or PR number, and merge celebrations.

> Built on top of Andrew Ma's MIT-licensed [`ajma/paseo-workspace-organizer`](https://github.com/ajma/paseo-workspace-organizer).

## Highlights

### 📐 Compact view & modular 1–4 line rows

<img src="assets/screenshots/settings.png" width="680" alt="Modular sidebar row settings showing Compact/Simple/Full/Custom presets, Fill/Border active highlight, 1-4 lines per item, draggable Left/Right row layout, field toggles, and live sample preview">

- **Compact, Simple, Full, or Custom views.** **Compact** packs each workspace onto a single line with **Fill** highlight, `{pr_icon} {ci_icon}` beside the title, no leading icon, and **Compact** group spacing — and is enabled by default on **Android and iOS**.
- **Drag Title and fields anywhere across 1–4 lines.** Place **Title** and any enabled field into **Left** or **Right** slots on Lines 1–4, reorder by dragging, toggle the leading icon, and switch between **Fill** and **Border** active row highlights with a live sample row.

### 🧩 Per-field formatting & smart defaults

<img src="assets/screenshots/field-formats.png" width="680" alt="Automatic per-field configuration cards for Title, Linked PRs and issues, Host with Hide local, Last activity, Agent brand mark, Model, Branch, Git status, Labels, and Use the Compact view on phones">

- **Automatic option cards for every enabled field.** Turn on a field and its format controls appear right below the preview — click parts to toggle them and drag active parts to reorder:
  - **Linked PRs and issues**: `{pr_icon}`, `{pr_link}`, `{pr_state}`, `{ci_icon}`, `{ci_text}` — approved open PRs automatically display a checkmark PR icon.
  - **Host**: `{host_dot}`, `{host_icon}`, `{host_name}`, plus **Hide local** (on by default per device) so only remote workspaces show a host marker.
  - **Title**, **Labels**, **Agent**, **Model**, **Branch**, **Git status**, **Last activity**, and more — each with its own parts and reset button.
- **Phones default to Compact.** **Use the Compact view on phones** is on by default so Android and iOS open directly in the clean 1-line Compact view with Compact group spacing, without affecting your desktop layout.

### 🧰 Customizable toolbar

<p align="center">
  <img src="assets/screenshots/toolbar-customize.png" width="330" alt="Customize toolbar popover inside the sidebar with visibility checkboxes, reorder arrows, Show button labels toggle, and Reset">
</p>

- **Show only the controls you use.** The toolbar starts clean and icon-only with **Back & forward** and **Collapse all** hidden by default; open **⋯ → Customize toolbar…** (or plugin settings) to show or hide any chip or button (**Search**, **Filters**, **Saved**, **View**, **Group**, **Sort**, **Back & forward**, **Collapse all**), reorder chips by dragging or with arrows, turn button text labels on or off, and reset anytime.

### 🗂️ Organize it your way

<p align="center">
  <img src="assets/screenshots/edit-group.png" width="330" alt="Edit group with the group's name, parent group and a row of color swatches">
  &nbsp;
  <img src="assets/screenshots/group-by-pr.png" width="240" alt="Automatic grouping by PR status showing Open PR, Draft PR, Merged PR, Closed PR, and No PR">
</p>

- **Nested groups, as deep as you like.** Drag workspaces into groups, drag groups into groups, and drag to reorder.
- **Group spacing (Compact, Normal, Relaxed).** Tune group header height and padding independently — or let **Compact** view automatically tighten group headers with zero layout shift on hover.
- **Pick the group up front.** Paseo's **New workspace** screen gets a **Group** field beside Host and Isolation, so a new workspace lands where it belongs.
- **Instant automatic grouping.** One click regroups everything by **Host**, **Project** or **PR status**, or shows one flat list with **None**, then back to your own groups.
- **Color-code groups.** Pick red, orange, yellow, green, teal, blue, purple, pink or gray for a group, as a tint that works in light and dark themes, on its header alone or across everything in it.
- **Collapse everything in one press**, with smooth sliding groups and **sticky headers** that stay pinned while you scroll.

### 👀 See everything at a glance

<img src="assets/screenshots/details.png" width="680" alt="Resting on a row opens a details panel listing every field">

- **Paseo-native live status.** Running, ready-to-review, waiting and failed rows carry a left-edge bar in Paseo's exact native status colors (blue gliding pill inside a faint track while running, green for ready to review, amber for needs input, red for failed); working rows glow softly, CI checks spin while they run, and a floating locate button jumps back to the open workspace whenever it is scrolled out of view or inside a collapsed group.
- **Hover for the whole story.** Rest on a row for half a second (or long-press on mobile) and a details panel lists every field in full, even those hidden in Compact view, with clickable PR and issue links.

### 🔎 Find anything fast

<img src="assets/screenshots/filters.png" width="360" alt="The Filters menu with a count beside each status">

- **Search by anything**: name, branch, tag, notes, group, or a PR or issue number (`#385`, `owner/repo#42`), in the sidebar or in **⌘K**.
- **Filters with live counts** for status, tags, host, project and PR state. Each option shows how many workspaces it would show.
- **Two-level tags.** `team:backend` and `📲 S25` group under `team` and `📲`.
- **Saved searches** come back with one click.

### ⚡ Move quickly

<img src="assets/screenshots/archive.png" width="360" alt="Archiving asks first with Cancel and a red Archive button">

- **Back and Forward** through the workspaces you've opened, like a browser: buttons, **⌘← / ⌘→**, your mouse's side buttons, or **⌘[ / ⌘]**, which a setting takes over from Paseo's Previous and Next workspace.
- **Safe archiving.** Confirm with a red Archive button, or press **⌘⇧⌫** twice, and the row slides away.
- **Links open where you work.** PRs and issues open as a Paseo browser tab in the workspace, or in your default browser if you prefer (a setting).
- **Quick actions** in every row's ⋯ menu: edit notes, tags and links (a list with a remove button for each, issues before PRs), rename, copy path or branch, pin.

### 🎉 Celebrate shipped work

<img src="assets/screenshots/celebration.png" width="680" alt="Confetti falling over the sidebar, with a Work shipped! recap of a merged PR and the issue it closed, and Open workspace and Archive workspace buttons">

- **Confetti when a PR merges**, across the whole window, with a recap of the PR and the issues it closes.
- **Then decide**: close it, **open the workspace** (⌥O) or **archive it** (⌥A) right from the recap.
- **Your words, your confetti.** Pick the verb and emoji, hide the issue recap, or change the confetti's size, speed and amount. Reduced motion skips the falling pieces.

### 🌐 Built for many hosts
- See workspaces from **every connected host** in one list, with each host's color and badge (and **Hide local** on by default so only remote hosts take space).
- **Finds PRs automatically**, from Paseo's own detection or through `gh` on the daemon machine.

## What's built in

| Area | Feature |
|---|---|
| **Groups** | Nested custom groups · group colors (header, or the whole group) · drag-and-drop workspaces and groups · Group field on the New workspace screen · Group by Host / Project / PR status / None · Ungrouped section · collapse/expand all · animated collapse · sticky group headers · fixed-height hover headers · group spacing (Compact, Normal, Relaxed) |
| **Rows** | Optional project icon or agent mark · left-edge status bar in Paseo-native colors with gliding running pill · active row highlight (Fill or Border) · 1–4 lines per item with Left/Right drag-and-drop placement (including Title) and customizable field parts (`{pr_icon}`, `{pr_link}`, `{ci_icon}`, `{ci_text}`, `{host_dot}`, …) · title (1–4 lines) · last activity · agent, model, thinking level · project › workspace · branch with dirty, ahead and behind · folder or full path · labels and tags with `+N` · PRs and issues with `#` numbers, state, CI, and checkmark icon on approved PRs · subagent summary · run timer · notes · Host with Hide local toggle |
| **Views** | Compact / Simple / Full / Custom views · Compact pairs single-line rows (`{pr_icon} {ci_icon}` + Fill highlight) with Compact group spacing and is the default on Android and iOS · active highlight (Fill / Border) · lines per item (1–4) with Left / Right drag-and-drop layout · automatic options for enabled fields · live sample in settings |
| **Details** | Hover panel with every field in full · clickable PR and issue links · long-press on phones |
| **Search** | Text search · ⌘K Command Center results by PR or issue number · filters (status, tags, host, project, PR) with counts · two-level and emoji tags · saved searches |
| **Navigation** | Back / Forward history with ⌘← / ⌘→, ⌘[ / ⌘] and mouse side buttons · open-workspace highlight · Current workspace button that scrolls to it and opens its collapsed groups · links open in a Paseo browser tab or your default browser (setting) |
| **Actions** | Archive with confirmation and slide-away animation · ⌘⇧⌫ archive shortcut · edit details · rename · copy path · copy branch · pin / unpin |
| **Toolbar** | Icon-only by default with Back & forward and Collapse all hidden · Search · Filters · Saved · View · Group · Sort · show or hide individual chips and icon buttons · reorderable chips · ⋯ menu with Groups from (when several hosts run it), button labels toggle, Customize toolbar popover and plugin settings · hover hints · two-line layout in narrow sidebars |
| **Celebrations** | Confetti and a recap when a PR merges · open or archive the workspace from the recap · ⌥O / ⌥A shortcuts · verb, emoji, issue recap and confetti settings · preview from ⌘K · desktop and web |
| **GitHub** | Paseo-detected PRs · automatic PR lookup by branch via `gh` · manual PR and issue links across repositories · bare #numbers looked up in the workspace's repository · issues named in a workspace's title or branch linked automatically · status cached and refreshed |
| **Polish** | Paseo-native look & status palette · smooth animations that respect reduced motion · per-device preferences · settings shared across clients |

See the [**user guide**](docs/guide.md) for exactly how each feature behaves.

## Quick start

1. **Check your version.** Run Paseo **0.16 or later** on both the app and the daemon.
2. **Install the plugin:**
   ```sh
   paseo plugin add git:zhou13/paseo-modular-sidebar
   ```
   Once listed in the Paseo plugin directory, you can also install with `paseo plugin add zhou13/paseo-modular-sidebar`, or from a local clone: `paseo plugin install /path/to/paseo-modular-sidebar`.
3. **Switch the sidebar.** In Paseo, choose **Settings → Sidebar → Sidebar view → Modular sidebar**.

Then press **Group → New group** and start dragging workspaces in. Row fields, per-field formatting, group spacing, toolbar layout, sticky headers and where links open live in **Settings → Plugins → Modular sidebar → Sidebar**, also reachable from the toolbar's **⋯ → Plugin settings…**. Celebrations have their own **Merge celebration** screen beside it; try one with **Preview merge celebration** in ⌘K.

> **Coming from Merge celebration?** This plugin includes it. Remove the old one (`paseo plugin remove paseo-merge-celebration`), or every merge celebrates twice. Its settings don't carry over.

> **For GitHub status**, sign in to the GitHub CLI on the daemon machine (`gh auth login`). The plugin uses your existing `gh` sign-in and never installs tools or changes credentials.

## Your data

- **Groups, notes, tags, links, saved searches and celebration settings** are stored in Paseo's settings on the installation's host, and every connected client shares them.
- **View, sort, grouping, collapsed groups, group spacing, toolbar layout, Hide local, sticky headers and where links open** are saved on each device.
- The plugin **renames a workspace only when you choose Rename…**, and never changes labels, branches or files.
- **Removing the plugin** deletes its settings.

## Good to know

- **Drag and drop** works in the desktop app and on the web. On iOS and Android, use ⋯ → Edit details to move workspaces between groups.
- **Context usage and plan progress** aren't available to plugins, so rows don't show them.
- **GitHub Enterprise** links aren't supported yet.
- **Mouse side buttons** don't reach Paseo with some mice on macOS. Turn on **Back and forward with ⌘[ and ⌘]** in the plugin's Sidebar settings, then set the buttons to send ⌘[ and ⌘] in the mouse's software.
- **Merge celebrations** show on the desktop app and the web, not on phones. To archive from a celebration, turn off Paseo's automatic archiving after merge.
- **Command Center results, automatic PR lookup and merge celebrations** follow the host where the plugin is installed. Install it on each host where you want them, at the same version.
- **Groups live on one host.** With the plugin on several hosts, each keeps its own groups and the sidebar uses one host's: the only one running it, else this computer's. Switch with **⋯ → Groups from** (saved on each device; on a phone, pick the host you want).

## Development

```sh
npm ci --ignore-scripts
npm run typecheck && npm test
npm run preview          # http://127.0.0.1:5173, the real sidebar on sample data
```

GitHub Actions runs the typecheck and all unit tests on every push and pull request.

Contributing with an AI agent? Start with [CLAUDE.md](CLAUDE.md).

*Screenshots use made-up sample data: open the preview at `http://127.0.0.1:5173/?showcase` to see it (`&view=compact` for Compact view, `&settings` for Settings, `&celebrate` for the celebration).*
