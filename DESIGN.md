> 🇬🇧 **English** · [🇪🇸 Español](./DESIGN.es.md)

# Design system

One visual language for every screen of this template. The reference screens
are `/admin/users`, `/admin/users/:id` and `/admin/catalog`: a new screen
should look like it belongs next to them. When a pattern below lives in a
shared component, **use the component instead of restyling Ant Design
locally**; when a page needs something the component lacks, change the
component so every page gets it.

## Tokens

### Color

Palette colors live in `src/src/shared/styles/variables.module.scss`
(`var(--color-<name>)`, plus camelCase exports for TS). Components do not use a
palette neutral for a surface, text or border: they use the **role tokens** of
`src/src/shared/styles/theme.scss` (`--color-bg`, `--color-surface`,
`--color-text`, `--color-text-muted`, `--color-border`, `--color-link`,
`--color-danger`, ...), which the dark theme swaps (see _Dark theme_). Hex and
`rgb()` literals are only allowed in those two files (stylelint).

| Role                                                 | Token                    |
| ---------------------------------------------------- | ------------------------ |
| Brand, primary actions, links                        | `--color-primary`        |
| Main text, titles                                    | `--color-arsenic`        |
| Secondary text, descriptions, hints                  | `--color-dim-gray`       |
| Muted text, placeholders                             | `--color-spanish-gray`   |
| Borders and dividers                                 | `--color-bright-gray`    |
| Page background, table header, zebra rows, key chips | `--color-cultured`       |
| Surfaces (cards, modals, drawers)                    | `--color-white`          |
| Errors, destructive actions                          | `--color-lava`           |
| Modal and drawer title divider                       | `--color-blue-de-france` |

Status colors are only used through `TagComponent` (see below).

### Typography

Use the `global-typography($color, $weight, $size, $line-height)` mixin
(`shared/styles/functions.scss`, Rubik). Do not set `font-family` by hand.

| Use                   | Weight  | Size / line height |
| --------------------- | ------- | ------------------ |
| Page title            | 700     | 18 / 22            |
| Section title         | 700     | 16 / 20            |
| Modal / drawer title  | 500     | 20 / 24            |
| Body, field label     | 500     | 14 / 16–18         |
| Description           | 400     | 14 / 20            |
| Hint, error, key chip | 400–500 | 12 / 16            |

### Spacing and shape

- Spacing steps: 4, 6, 8, 12, 16, 20, 24 px. Prefer `gap` on flex/grid
  containers over margins.
- Radius: 12 px page card, 8 px tables / cards / inner panels, 6 px zebra
  rows, 4 px tags and key chips.
- Shadow: only the page card (`0 0 16px 0 rgb(53 51 76 / 10%)`).

### Breakpoints

`media-query(mobile)` = 767 px, `media-query(desktop)` = 1024 px
(`shared/styles/functions.scss`). In TS, compare `useDimensions().widthSize`
against the same numbers (`COMPACT_MAX_WIDTH = 1024`). Every screen is
checked at **1440, 800 and 390 px** and must never scroll horizontally.

## Layout

- **Page wrapper**: full width, `--color-cultured` background, padding
  20 px → 15 px (≤ 1024) → 10 px (≤ 767).
- **Page card** (`shared/ui/page-card`): white surface that holds the page;
  header with title + description, then the content.
- **Tabs** (`shared/ui/tabs`): sub-sections of one page. The active tab
  lives in the URL (`?tab=`, navigated with `replace`), so reload and links
  keep it.
- **Sticky action bar**: an editor whose changes are saved together (a
  user's or a role's permissions) ends in a sticky bar at the bottom with
  _Back_ (outlined) and _Save_ (primary); saving asks for confirmation.

## Data

- **Desktop (> 1024 px)**: `TableComponent` with the rounded frame and the
  `--color-cultured` bold header. Row actions are small icon buttons,
  right-aligned, each with an `aria-label`.
- **Compact (≤ 1024 px)**: the same data as a list of bordered cards — title,
  then striped key/value rows, then the actions aligned right. Never show a
  table that scrolls sideways on a phone.
- **Server-paged lists**: a list that can grow (the users list) is paged,
  searched and filtered by the API, never in the browser. The page keeps one
  query object (`page`, `limit`, filters) and hands it to its `use…Query`
  hook; the query key includes it and the hook sets
  `placeholderData: keepPreviousData`, so the previous page stays on screen
  while the next one loads instead of flashing the loader. The search box
  goes through `useDebouncedValue` (300 ms), so typing a name is one request,
  and any change of filter or search resets `page` to 1. The pager shows the
  `total` of the answer: the table's own pager on desktop and
  `PaginationComponent` under the cards at ≤ 1024 px (page size 10). Small
  catalogs the screen always needs whole (roles, actions, modules) are not
  paged.
- **Every pager shows its total**: always bottom left, on the same row as the page numbers (which stay on the
  right), as `11-20 of 36 total` — the range being displayed and how many exist. `TableComponent` and `PaginationComponent`
  already render it by default (`usePaginationTotal`, key `common:pagination.total`),
  so a page just passes `current`, `pageSize` and `total`. Never word or format it
  per screen, and never build a pager from raw antd `Pagination`/`Table` pagination
  without these wrappers.
- **A list's query lives in the URL, not in `useState`**: `page`, the search
  text and the filters go in the query string (`?page=3&q=ana&role=admin`)
  through `useListQueryParams` (`shared/lib/hooks`), written with `replace`.
  Component state dies when the user opens a row, so coming back (browser
  back, a link, a reload) would land on page 1. A row that opens a detail
  passes `state: { from: pathname + search }`, and the detail's Back button
  and breadcrumb navigate to it instead of the bare list path. Every new
  paged list follows this.
- **Identity cell**: the human label on top, the technical key below in a
  `<code>` chip (`--color-cultured`, 12 px).
- **Empty, loading and error**: `SkeletonComponent` (`table`, or `cards` at
  ≤ 1024 px) while loading, `EmptyStateComponent` for no data and for a failed
  load (with a _Retry_ button). See _Loading_ below.

## Components

### Loading

A screen that waits for data — a page, a tab, a list, a detail, a form, a
modal or a drawer — shows `SkeletonComponent` with the shape of what is
coming, never a centered spinner. Variants: `table` (desktop list), `cards`
(the same list at ≤ 1024 px), `detail` (titled blocks), `form` (label and
input pairs, also the body of a modal or drawer) and `stats` (count tiles plus
short lists, the home summary). Pass `rows={PAGE_SIZE}` on a
paged list so the height matches.

- **Same size as the content**: a skeleton that is taller or shorter than the
  real content makes the page jump. Change both together.
- **Same silhouette as the row**: a list passes `columns` (one shape per
  column: `text`, `stack` for a name with a second line, `narrow` for a date or
  number, `tag` for a status pill, `action` for the row buttons) and, in the
  compact view, `cardBadge` / `cardActions` when the real card has a pill or a
  row of buttons. A bare skeleton is only for places where the content has no
  recognisable shape.
- **Rows**: draw about six (`SKELETON_ROWS`), not the whole page size. Checked
  in the browser: ten placeholder rows over three real records made the
  screen jump from 620 to 261 px.
- **First load only**: a paged list keeps the previous rows while the next
  page loads (`keepPreviousData`), it does not go back to a skeleton.
- **Delay**: the component draws nothing for the first 300 ms, so a fast
  request never flashes a placeholder.
- **Never forever**: after a failure show the error state with _Retry_, never
  a skeleton that looks like it is still working.
- **Accessible by default**: `aria-busy` on the container, the shapes hidden
  from assistive technology and one hidden status line; with
  `prefers-reduced-motion` the shimmer stops.
- **Spinner**: `LoaderComponent` is only for the app shell and route
  resolution (`routes/`), where the layout is unknown. A button that runs an
  action uses its own `loading` prop. Never mix a skeleton and a spinner in
  one view.

`src/test/loading-convention.test.ts` enforces it. The how-to is the
`create-skeleton` skill.

### Tags

`TagComponent` with a semantic `variant`: `default`, `primary`, `info`,
`success` (active), `warning`, `danger` (inactive, removed). A role's pill
uses `getRoleTagVariant(role.key)`. Do not build ad-hoc colored badges.

### Breadcrumb

`BreadcrumbComponent` at the top of a detail or settings page, with `>` as the
separator. Its look lives in the component (`.breadcrumb`: light-sky-blue
links and separator, the last item in `--color-text` and not clickable), so a
page never restyles it. A page that needs a layout hook (margin, grid area)
passes its own `className`; that class is **added** to `.breadcrumb`, it does
not replace it. Every earlier item navigates, the last one is the current page.

### Buttons

`ButtonComponent`: `type="primary"` for the main action (one per area),
`color="primary" variant="outlined"` for the secondary one, `color="danger"`
outlined for deactivate/remove. Icons come from `react-icons/fi`. A toolbar
button (e.g. _New role_) is right-aligned on desktop and full width at
≤ 1024 px.

### Modals and drawers: which one

- **Creating or editing a record** (a role, a module, an action, …) always
  opens a **form modal**, centered over the screen it belongs to.
- **Confirming** something destructive or that changes someone's access opens
  a **confirmation modal**.
- A **drawer** is only for side panels that support the screen without editing
  a record: filters, and the navigation menu on phones.

Both components own their whole chrome, so pages never style
`.ant-modal-*` or `.ant-drawer-*` classes: they only lay out their fields.

### Form modal

`ModalComponent` (`shared/ui/modal`) with `centered`, a `title` and the
actions in `footer`:

- blurred mask; title in `--color-primary` 20/24 over a
  `--color-blue-de-france` divider, close button as a bare X (no circle);
- the body scrolls when the form is taller than the screen
  (`max-height: calc(100dvh - 240px)`), so title and actions stay visible;
- **actions always go in the `footer` prop**: divided by a
  `--color-bright-gray` line, right-aligned (_Cancel_ outlined first, _Save_
  primary last), full width on phones.
- Width 420 px for short forms, 520 px for long ones; on phones it takes the
  screen width minus the margins.

The `<form>` gets an `id` and the footer's submit button uses
`htmlType="submit" form="<id>"`. While submitting, the modal cannot be
dismissed (`mask={{ closable: !isSubmitting }}` and an `onCancel` that ignores
the click). `destroyOnHidden` is the component's default, so each opening
starts clean.

### Feedback after an action

- **Success toast**: every action that changes data says so, with
  `useNotify().success('Visita cancelada')` (`@app/store/notify.hooks`): create,
  update, change of status, delete. The title is the default "¡Perfecto!"; the
  text says what happened.
- **Errors**: a form shows the API's message inside the modal and stays open;
  an action in a list or a card uses `notify.error(errorText(error, fallback))`.
  Never a silent failure.
- **Confirm before anything that cannot be undone or that affects someone
  else**: cancel, reject, delete, remove a resident. Use
  `ConfirmModalComponent` (`shared/ui/confirm-modal`): a title, what will
  happen in plain words, _Volver_ and a red confirm button named after the
  action ("Cancelar visita", not "Aceptar"). It shows the API's error inside
  and cannot be dismissed while it runs. A harmless action (approve, check-in)
  needs no confirmation, only its toast.
- **A list that creates must also be able to delete** where the API allows
  it, with the same rules as the API (a resident deletes only `expected` or
  `cancelled` visits; a finished one is the gate's record). Hide the button
  when the API would refuse; the API stays the authority.

### Confirmation modal

`ModalComponent`, centered, 420 px, no title, no close icon and no footer of
its own: a message in arsenic 15/22 and two right-aligned buttons, _Cancel_
(outlined) and _Confirm_ (primary, shows `loading`). While loading it cannot
be dismissed (`mask={{ closable: !loading }}`). Use it for anything
destructive or that changes someone's access, and say what will happen
("…takes it away from every role and user that has it").

### Second factor: the login step and the setup

- **Login step.** When the password is right and the account has a second factor, the login does not navigate: the form is swapped
  for `MfaChallengeComponent` (not a route) with one field, the app code (six digits, submits on the sixth) or a recovery code
  (`XXXXX-XXXXX`, sent with the button), a toggle between both, the field focused on every change, errors in a `role="alert"` and
  a _Back_ link. The challenge token lives in the state of the page, never in storage, the URL or Redux.
- **Setup modal** (`two-step-verification`), a form modal in four steps: the account password first (nothing is sent to the API
  until it is submitted; the field is emptied after each submit and the password is never stored), the QR with its text key
  (always shown, for people without a camera), the confirmation code, and the recovery codes.
- **Recovery codes** appear once. They offer copy and download, and the modal cannot be closed until the _I saved them_ box is
  ticked. After closing they are gone from the screen and from memory.
- **Social sign-in** is only an extension point: `SocialLoginButtonsComponent` renders a divider and one button per entry of
  `SOCIAL_PROVIDERS` (empty), and nothing while it is empty. A provider must end in the same `mfaRequired` handling.

### Drawers

`DrawerComponent` (`shared/ui/drawer`), for filters and the phone menu only:
blurred mask, white section with 20 px side padding (16 px on phones), the
same divided title and bare X close button as the modals, a scrolling body
and the actions in the `footer` prop (pinned at the bottom, full width on
phones). Width: `size={widthSize < 768 ? '100%' : 380}`.

### Forms

- Label above the field (500 14/16), a red `*` for required fields, a hint
  below in dim gray, and an error line in `--color-lava` that keeps its
  height so the form doesn't jump.
- Inputs and selects are 40 px high and full width.
- Validation with `yup` schemas from the feature's `lib/`; errors show after
  the field is touched or on submit.
- **Every field says why it fails.** Never only a disabled button: required
  (`Campo obligatorio`), too short or too long, out of range, and rules between
  fields (end after start, close after open, inside the area's hours). A
  selector with an action button (choose a user, then _Add_) keeps the button
  enabled and shows its message under the selector when pressed empty; it
  clears when a value is chosen. Say so when a list of options is empty.
- **Text with a limit shows a counter and stops at it**: `maxLength` plus
  `showCount` (`0 / 120`), with the same limit as the API's DTO. Use
  `InputTextAreaComponent` for long text. The yup `max` stays as a safety net.
- Numbers use `InputNumberComponent` with `min` and `max`, and a message that
  states the range ("Escribe un piso entero entre 0 y 200").
- Space above the form's action buttons (`mt-3`); error lines keep their
  height so the layout does not jump.
- Notifications after saving use the app's alert provider (success, or the
  backend's message on error).

## Text

- Every visible string goes through `i18next` (`es` and `en`), including
  `aria-label`s; plurals use `_one` / `_other` keys.
- Sentence case for titles and buttons. Technical keys (`USERS_ADMINISTRATION`)
  are never translated.

## What a client sees

The screens are used by a client, not by a developer. Show and let them edit
only what they understand; anything that is wiring for the code stays in the
database and out of the UI.

- Technical values (keys, routes, sort order, parent links) are not shown or
  editable, except a key the client must type themselves (a new role).
- Records that only make sense together with code are created in the
  database, not from a screen: modules, actions and permissions are never
  created from the UI and permissions are a read-only list; a module edits
  only its name, icon and menu group, an action only its name.
- When something can't be done from the screen, don't show a disabled button
  for it: leave it out.

## Styles

- **Never use inline styles**: no `style={{ … }}` in JSX, ever. Every style
  lives in the component's own `.scss` under a BEM class. ESLint rejects the
  `style` attribute (`no-restricted-syntax` in `eslint.config.js`), so
  `bun run lint` and the pre-commit hook fail. When the value varies:
  - a fixed set of values (sizes, variants) → one modifier class per value
    (`avatar--size-80`, generated with `@each` in the scss);
  - a level or count (tree depth) → `--depth-<n>` modifiers generated with
    `@for`, with a maximum the code clamps to (`indentDepth` in
    `pages/admin/catalog/catalog.hooks.ts`);
  - the height of a shared input, select or button → its `height` prop
    (`"md"` = 40 px for admin forms and filters, `"lg"` = 45 px for the
    authentication screens), which adds a `control-height--<key>` class
    (`shared/ui/control-height`); there is no `width` prop: a width goes in
    the screen's own scss under the `className` it passes;
  - an element inside a third-party component (an antd separator, an icon) →
    give it a `className` and style that class.
- No exceptions, tests included: a test checks classes, never a `style`.
- **Never use `!important`**, in any stylesheet. Stylelint rejects it
  (`declaration-no-important`), so `bun run lint:styles` and the pre-commit
  hook fail. When a rule doesn't apply:
  - an Ant Design default wins → target it through the component's own BEM
    class on the semantic slot (`classNames={{ body: 'x__body' }}` and
    `.x__body.ant-modal-body { … }`), which beats antd's single class
    without `!important`;
  - every page needs the change → make it in the shared component
    (`shared/ui/*`), not in the page;
  - an inline `style` wins → move that value to the stylesheet.
- No hex values outside the palette, no `font-family` outside the
  typography mixin, BEM class names (enforced by stylelint too).

## Accessibility

- Every `.tsx` is linted with `jsx-a11y` (recommended). A control has an
  accessible name (a `label`, or `aria-label` when it is an icon), a
  clickable element is a `button` or `a`, and an interactive control is never
  nested inside another one.
- Each main page has an axe test next to it (`pages/**/*.page.test.tsx`, with
  `renderPage` and `accessibilityViolations` from `src/test/`). A new screen
  gets one. Contrast is not computed in jsdom: `e2e/tests/accessibility.e2e.ts`
  runs axe (`@axe-core/playwright`, `color-contrast` plus the A/AA accessibility rules) in a real
  browser on the login, users list and profile pages, in both themes. A new
  main screen is added to its `SCREENS` list. Text color goes through a role
  token (`--color-text`, `--color-text-muted`, `--color-link`), never the brand
  `--color-primary` (2.75:1 on white).
- A violation that cannot be fixed yet is listed in that test with its reason
  (`accessibilityViolations` takes an accepted list). There are none today.
- A collapse header that holds a control (the permissions editor's checkbox)
  uses `collapsible: 'icon'`: only the arrow toggles the panel.

## Capabilities

### Analytics

`shared/lib/analytics/` is a port, not a provider. `track(event, props?)` and
`page(path)` do nothing until three things hold: an adapter was registered with
`setAnalyticsAdapter`, an account is signed in (`setAnalyticsUser`, set where
the profile loads) and that account granted consent (`setConsent(userId, true)`,
stored in `localStorage` as `analytics-consent:<userId>`). Consent defaults to
"not granted", so with no provider the app sends nothing and shows no banner.
Page views come from `usePageTracking()` in the router through `sanitizePath`:
numeric and UUID segments become `:id` and the query string and hash are never
read (`/admin/users/42?q=x#a` reports `/admin/users/:id`).

A project that wires a provider adds its adapter and its own consent banner:

```ts
setAnalyticsAdapter({
  track: (event, props) => provider.capture(event, props),
  page: (path) => provider.page(path),
});
// in the banner's accept / reject buttons:
setConsent(profile.id, true); // or false
```

### Dark theme

`theme.scss` defines the role tokens twice: in `:root` (light, built from the
palette) and in `:root[data-theme='dark']`. `ThemeProvider` / `useTheme()`
(`app/providers/theme/`) writes `data-theme` on `<html>` before the first
render, and `AntdProvider` switches antd to its dark algorithm and takes the
role tokens it needs as literals. The profile dropdown of the navbar has the
switch. The choice is stored per account in `localStorage` under
`theme:<userId>` (`theme:anonymous` before login); with no stored value the
browser's `prefers-color-scheme` decides. To avoid a flash on reload (the
account id is only known once the profile loads), the last theme of a signed-in
account is also kept in `theme-last` (`light` or `dark`, no identity): before
the id is known the order is `theme-last`, `theme:anonymous`, system; with the
id, the account's own `theme:<userId>` wins, then `theme-last`, then the system.
It is removed at logout and when the session ends by force, so the login page
never inherits it; the first sign-in after a logout can still show one flash.
No inline script is used (the CSP forbids it). A client changes the brand of both themes by
replacing `theme.scss` (and the palette in `variables.module.scss`): every
component reads role tokens, so nothing else changes. Every text/background
pair must keep 4.5:1; the accessibility e2e checks it.

### PWA

Deferred. The base ships no service worker, manifest or install prompt; it
will be designed in its own change when a project needs it.

## Checklist for a new screen

1. Page wrapper + page card, title and description.
2. Table on desktop, cards at ≤ 1024 px; tags for status; a list that can
   grow pages, searches and filters on the server (see _Data_).
3. Create/edit forms in a form modal (`ModalComponent`) with the actions in
   `footer`; drawers only for filters.
4. Destructive actions behind the confirmation modal.
5. Only palette tokens and the typography mixin; no `.ant-*` overrides in the
   page stylesheet, no `!important` and no inline `style`.
6. Only fields a client understands; technical values stay in the database.
7. Checked at 1440, 800 and 390 px with no horizontal scroll, in `es` and
   `en`.
8. An axe test for the page, and keyboard-only navigation checked.
9. Every form: required messages, counters on limited text, rules between
   fields, an error line that keeps its height (see _Forms_).
10. Skeleton with the list's silhouette (`columns`, `cardBadge`,
    `cardActions`) and about six rows (see _Loading_).
11. Checked by hand in the browser as a user would (375, 767 and 1024 px, each
    role that sees it), slowing the API to look at the skeleton. Always, not
    only when asked: Playwright, reading the real toast text and the confirm
    dialog, and cleaning the test data afterwards.
12. Every action that changes data has its success toast and, if it cannot be
    undone, its confirmation; the list can delete what it can create (see
    _Feedback after an action_).

## Known gaps

`FormField`, `ConfirmModal` and the compact card list live in
`pages/admin/catalog/catalog.components.tsx`, and `/admin/users` has its own
copies of the same patterns. They are candidates to move to `shared/ui` the
next time a third screen needs them.
