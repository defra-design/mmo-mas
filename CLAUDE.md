# MAS Caseworker Prototype — Claude Code Rules

## Project overview

React + TypeScript prototype that mimics a Dynamics 365 model-driven app for internal
Marine Management Organisation (MMO) caseworker staff. The prototype is used to explore
and test UX patterns for the Marine Applications System (MAS) caseworker system before
decisions are locked in D365 build.

The visual target is the real D365 instance — navy top bar, white left nav rail, Fluent UI
typography and spacing throughout.

---

## Design system

- **Fluent UI v9** (`@fluentui/react-components`) is the primary component library for all
  new work. Use v8 (`@fluentui/react`) only where an existing component has not yet been
  migrated — do not introduce new v8 components.
- ListView.tsx uses the Fluent UI v9 Table.
- Use Fluent UI v9 `Popover`/`Menu` for header and cell hover menus.
- Do not install or use any component library other than `@fluentui/*`.
- Do not create custom components that replicate existing Fluent UI v9 components.

---

## Layout and navigation

- Shell: TopBar (navy `#243a5e` header) → custom Left Nav rail → Main content area.
- Nav is custom `Nav.tsx` + `Nav.css` — do not replace with the Fluent UI Nav component.
  The custom Nav matches D365 precisely: expandable sections, chevrons, hover states.
- Chevrons: down (∨) when collapsed, up (∧) when expanded.
- Selected nav item: white background + 3px left border `#0078d4`.
- Nav rail background: `#f3f2f1`.

---

## Colour tokens

| Token | Value | Usage |
|-------|-------|-------|
| Active / brand | `#0078d4` | Links, selected states, primary buttons |
| Nav rail bg | `#f3f2f1` | Left nav background |
| Hover | `#edebe9` | Row and nav item hover |
| Top bar | `#243a5e` | Navy header bar |
| Text primary | `#323130` | Body text |
| Text secondary | `#605e5c` | Labels, metadata |

---

## Styling rules

- Per-component CSS files (e.g. `Nav.css`, `CaseList.css`) or Fluent v9
  `makeStyles`/`mergeClasses` — use whichever pattern the existing file already uses.
- No external CSS frameworks (no Tailwind, Bootstrap, etc.).
- No CSS-in-JS libraries other than Fluent v9 utilities.
- Tables: set fixed/min/max widths on key columns to match D365 column proportions.
- Header menus: ~180–220px wide popover, chevron immediately after label, no left
  padding on menu items, bold label, opens on click.

---

## Task workflow pattern

Tasks are accessed from the task list on the Case summary. The pattern for all task views is:

1. User clicks a task in the task list → navigates to the task form view.
2. Task form shows: applicant's answers (read-only display), then caseworker outcome fields
   (Dropdowns / ComboBoxes for selects and multi-selects).
3. Saving the task → returns user to Case summary with that task's status updated to
   **Done** and any downstream task dependencies updated (e.g. WFD unlocked after
   Site check).
4. Tasks that cannot start yet show status **Cannot start yet** and are not clickable.

Use Fluent UI v9 `Dropdown` or `Combobox` for single selects. Use `TagPicker` or a
`Combobox` with `multiselect` for multi-selects. Use `Textarea` for free-text fields.
Wrap fields in Fluent v9 `Field` for consistent label + validation layout.

---

## Coding conventions

- Functional components and hooks only — no class components.
- TypeScript throughout. Define prop types inline or with a local `type Props = { … }`.
- Import types: `import type { … } from '@fluentui/react-components'`.
- Assume `initializeIcons()` runs in `src/main.tsx` — do not call it elsewhere.
- Keep components small and focused. A task form should not exceed ~150 lines.
- Use relative imports — no path aliases (the project does not have them configured).

---

## Data and config

- Mock data lives in `src/mock-data/<entityPlural>.json`.
- Entity configs (columns, form layout) live in `src/config/entities/<entity>.json`.
- Mock data JSON holds the *initial* seed data. Caseworker input and task-status changes
  are not written back to JSON — they live in runtime state (see **State persistence and
  reset** below). No real API calls.
- Use `uuid` for any new ID generation. Use `faker` sparingly for supplementary mock data.

---

## State persistence and reset

Caseworker answers and task statuses persist across page refreshes so a user can leave and
return to a case and still see their work. **Every case is independent**: answering a task on
one case never changes another. This is handled in a single React context, not in the
mock-data JSON.

- **Store:** `src/context/TaskContext.tsx`. A `TaskProvider` holds all mutable prototype
  state. Each case's task statuses and answers are a `CaseState`, kept in `cases[caseId]`.
  Records that are already per case (consultees, transfers, rejections, consultations,
  extensions) are maps keyed by case reference.
- **Hooks:** case screens use `useCaseTasks(caseId)`, which returns that case's `CaseState`
  plus actions bound to the case (e.g. `completeSiteCheck()`, `setSiteCheckField()`). The
  case list and index page use `useTasks()` for the cross-case maps and `resetAll`. Never
  write to `localStorage` directly from a component.
- **Seeds:** `src/context/caseSeeds.ts` sets where each case starts (its statuses and the
  answers already saved). A case without a seed starts blank (Site check To do). Don't fake
  a case's stage with `caseId ===` checks in components; seed it instead.
- **Cases and applications:** `src/utils/cases.ts` maps each case to its application
  (`teignmouth`, `hayling`, `brixham`, `exmouth`, `dart`). The application decides its CDP pages,
  marine plan policies (`policiesForCase`), public notice locations and the applicant answers
  shown read-only on task forms (`src/utils/applicantAnswers.ts`).
- **Persistence:** the state is mirrored to `localStorage` under `mas-review-assess-state:v3`
  on every change and re-hydrated on load (`loadState`). Each saved case is merged over its
  seed, so adding a field is backwards-compatible. Corrupt or unavailable storage falls back
  to the seeds silently.
- **Reset:** **Clear saved data** on the index page calls `resetAll()`, which puts every case
  back to its seed (in the live app and every frozen iteration).

> When adding a task, extend `TaskState`, `CaseState` and `blankCase()` in `caseSeeds.ts`,
> and add its actions to `useCaseTasks`, rather than introducing a second persistence
> mechanism.

---

## CDP application-data sections (iframe)

Several Case summary tabs show the **applicant's** submitted data rather than caseworker
fields: Project details, Site and activity, Marine plan policies, WFD, Other permissions.
That data lives on CDP (Defra's Core Development Platform). Mirroring the real D365 system —
and to avoid duplicating the data into D365 — it is rendered as **static HTML in an
`<iframe>`**, not as React.

- **Files:** `public/cdp/<section>.html`, served by Vite as static files (the iframe loads
  them at `/cdp/<section>.html`). Plain HTML / CSS / vanilla JS only — do **not** use React,
  Fluent components, or the build pipeline inside these pages.
- **Styling:** one shared `public/cdp/cdp.css`, deliberately matched to the native D365 /
  Fluent look (Segoe UI, grey value boxes, label-left / value-right rows) so the iframe does
  not jar against the surrounding app. Reuse its classes — `.section` / `.section__title`,
  `.fields` / `.field` / `.field__label` / `.field__value` — rather than inventing new ones.
  Fields sit label-beside-value and wrap value-under-label when the column is too narrow.
- **Data:** baked into the HTML for simple sections (e.g. `project-details.html`). For
  Marine plan policies the data is a sibling `<section>.json` fetched by a sibling
  `<section>.js` that builds the nav + detail (see `marine-plan-policies.{html,js,json}`).
  Other permissions reuses the same nav/detail layout, with its panes pre-rendered in the
  HTML and `other-permissions.js` only toggling them.
- **Rendering:** `src/components/CdpFrame.tsx` renders the `<iframe>`, fills the height left
  under the sticky case header, and scrolls its own content. It is wired through the
  `cdpPages` lookup in `MarineCaseSummary.tsx` — `tab value → { src, title }`. The command
  bar + case header (with the tabs) are fixed/sticky; only the active tab content scrolls.

> Keep iframe content as the raw data would actually arrive from CDP. Free-text textarea
> values are shown as a single block with any bullets inline — not as semantic `<ul>` lists.

---

## New CDP application-data section checklist

1. Create `public/cdp/<section>.html` and link the shared stylesheet:
   `<link rel="stylesheet" href="cdp.css" />`. Reuse the existing `cdp.css` classes.
2. For list/detail sections add a sibling `<section>.json` (data) + `<section>.js` (builds the
   nav + detail); otherwise bake the data straight into the HTML.
3. Add a `cdpPages` entry in `MarineCaseSummary.tsx`:
   `<tabValue>: { src: '/cdp/<section>.html', title: '…' }`. The matching
   `<Tab value="<tabValue>">` must already exist in the `TabList`.
4. Put any section-specific CSS in `cdp.css`, scoped with a page/modifier class
   (e.g. `.section--wide-labels`) so it doesn't change the other sections.

---

## New task scaffold checklist

When adding a new task type, complete these steps in order:

1. Extend `TaskContext.tsx`: add the task's status (`To do`, `Done` or `Cannot start yet`)
   to `TaskState`, add a form-answers interface + field to `CaseState`, seed both in
   `blankCase()` (and any case seeds that are past the task), and add the save/setter
   actions to `useCaseTasks` (mirrors `completeSiteCheck` / `setSiteCheckField`). This is what
   makes the answers persist and survive refresh; do not store task state anywhere else.
2. Create `src/components/tasks/<TaskName>Task.tsx` — the task form component. Read and
   write its state only through `useCaseTasks(caseId)`.
3. Add a route in `App.tsx`: `/receive-assess/cases/:caseId/tasks/<task-slug>`.
4. Add the task's row to `TasksSubgrid.tsx`, in task order. Every row opens; a task that
   can't start yet opens read-only.
5. On save, call the task's context action to set status `Done`, unlock any downstream
   tasks, and navigate back to `/receive-assess/cases/:caseId`.

---

## New entity scaffold checklist

When adding a new list view / entity (not a task):

1. Add mock rows → `src/mock-data/<entityPlural>.json`
2. Describe columns + form layout → `src/config/entities/<entity>.json`
3. Create `src/components/<Entity>ListView.tsx` (Fluent v9 Table)
4. Register a left-nav link in the relevant `Shell.tsx` group
5. Add a route + page stub in `App.tsx`

---

## Grid and subgrid (D365 grid) conventions

`MarineLicenceListView.tsx` is tuned to match the real D365 read-only grid — follow the same
pattern for new list views and subgrids:

- **No wrapping.** Every cell is a single line that truncates with an ellipsis (`.cellText`:
  `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`).
- **Truncation-only hover card.** The project name uses a Fluent v9 `Tooltip`
  (`showDelay={300}` with a fade-in, `positioning="below"`) shown **only** when the text is actually clipped
  (`scrollWidth > clientWidth`), via the `TruncatedCell` helper
  (`src/components/TruncatedCell.tsx`). Don't use the native
  `title` for it — it's always-on.
- **Fixed layout + horizontal scroll.** `table-layout: fixed`, `width: 100%` with a
  `min-width` = sum of column widths, inside an `overflow-x: auto` wrapper. Columns hold their
  widths and the grid scrolls when narrower (instead of squeezing/overlapping); on wider
  screens the columns fill the width.
- Column widths and labels come from `src/config/entities/<entity>.json`. Size choice columns
  (status badges) wide enough that the badge isn't truncated.

### Interaction behaviour

Every read-only grid (the case list and every subgrid) behaves like the D365 grid. Apply
these to new grids without being asked:

- **Hover and focus.** Use the shared `useSubgridStyles` (`src/components/subgridStyles.ts`)
  rather than per-grid hover colours. A row turns light grey on hover and the cell under the
  pointer darker grey (blue tones on a selected row). Data cells are `tabIndex={0}`, so
  clicking one draws a dark border that stays until focus moves elsewhere. A column header
  gets a blue outline on hover.
- **Selecting.** Grids with a select column use `GridCheckbox` (a grey square and a grey
  preview tick on hover). Clicking a row, away from its link or checkbox, selects just that
  row. The header checkbox selects every shown row and shows a part tick when only some are
  ticked. Selected rows are light blue, and the footer reads `Rows: N  Selected: N`.
  Subgrids configured without a select column (Tasks, Consultee responses and Public comments on Review consultation responses,
  and the Marine plan policies subgrid on the case form) keep none. The Policy assessments subgrid on the MPP task form has one.
- **Opening.** The primary column's link opens the row's record, and double-clicking the row
  opens the same record. Where a column links to a *different* table (the Organisation lookup
  on Consultees), that link opens the other record instead, and double-click, Edit or the
  Navigate icon is the way to the row's own record.
- **Navigate column.** Only on subgrids whose first link goes to another table (Consultees):
  a last column of `OpenRegular` icons with a "Navigate" tooltip and a blue border on hover.
  The row icon opens the row's record; the header icon does nothing.
- **Subgrid command bar.** Right-aligned above the grid. With nothing selected it shows the
  create command; with rows selected, Edit and Remove. Edit on one row opens its form; on
  several it opens the OOB bulk edit dialog ("Edit N records", a `Dialog`), which writes
  only the fields filled in. Consultees hides Edit, because batch-editing consultees isn't
  appropriate there; its rows open by double-click or the Navigate icon. Remove asks for
  confirmation in a dialog. Labels follow the GOV.UK style guide: sentence case, "Add …" and
  "Remove" rather than "New …" and "Delete".
- **Empty grid.** With no rows, show D365's empty state centred in the grid: a grey disc
  with a white grid icon and "We didn't find anything to show here" (see `ConsulteeGrid`).
- **View state.** `GridColumnMenu` for column header menus (sort and filter), the sort and
  filters kept per case in `sessionStorage`, and a `Rows: N` footer.

---

## File and folder structure

```
src/
  components/
    tasks/          ← one file per task type, e.g. SiteCheckTask.tsx
    MarineCaseSummary.tsx
    CdpFrame.tsx    ← embeds a CDP application-data page in an iframe
    ListView.tsx / MarineLicenceListView.tsx
    Nav.tsx / Nav.css
    TopBar.tsx
  config/
    entities/       ← JSON configs per entity
  mock-data/        ← JSON mock data per entity
  utils/            ← non-React helpers
  main.tsx          ← entry point, initializeIcons() here
  App.tsx           ← router
public/
  cdp/              ← static CDP section pages (HTML/CSS/JS) for the iframe tabs
```

PascalCase for component filenames. camelCase for utils and helpers.

---

## Allowed libraries

| Allowed | Purpose |
|---------|---------|
| `@fluentui/react-components` | UI components (v9) — primary |
| `@fluentui/react` | Legacy v8 — existing components only, no new additions |
| `@fluentui/react-icons` | Icons |
| `date-fns` | Date formatting |
| `uuid` | ID generation |
| `faker` | Supplementary mock data only |

Do not add: `moment`, `lodash`, any CSS-in-JS library, any other component library.

---

## Commit and PR style

This is a prototype — keep commit messages short and in plain English,
describing what changed (e.g. "Add Public register tab" or "Fix Case age
column alignment"). Don't use `feat:` / `fix:` / `chore:` prefixes.

Pull request descriptions should be brief too: a short bulleted list of what changed,
in plain English. No test plans, screenshots sections or long write-ups.
