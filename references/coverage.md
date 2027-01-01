# Full coverage

How to apply the rules to every screen and component, not a sample. Use it whenever the scope is an app, a site, a section or "the UI".

## 1. Inventory before judging

List everything first. Don't review or edit until the list is complete.

**Screens.** Start from the router, not from memory or the menu:

- File-based routes: `app/**/page.*`, `pages/**`, `src/routes/**`, including layouts, `loading`, `error` and `not-found` files
- Declared routes: search for `createBrowserRouter`, `<Route`, `routes:`, `path:`, `Stack.Screen`, `Tabs.Screen`, `GoRoute`, `NavigationStack`, or the framework's equivalent
- Server templates: `templates/`, `views/`, and the controllers that render them
- Screens without a route: modals, drawers, sheets, popovers, wizard steps, tabs, onboarding, emails

**Components.** List every file in the component folders, plus components defined inside screens. For each, note where it is used (search its imports).

**Foundations.** Theme, design tokens, global CSS, Tailwind config, fonts, icon set, shared formatters, copy or translation files.

**Cross-check.** Compare the list with navigation links, redirects and a search for UI files (`*.tsx`, `*.vue`, `*.svelte`, `*.html`, `*.dart`, `*.swift`...). Every UI file must be in the list or excluded with a reason (generated, test, vendor, unused). Unused components are reported, not deleted.

## 2. Track it

With more than about 5 items, keep the list in a file so it survives a long session. Put it in a temporary or scratch folder, or where the user asks. Don't commit it unless asked.

| Item | Type | File | Used in | States to check | Desktop | Mobile | Status | Findings |
|---|---|---|---|---|---|---|---|---|
| Orders | screen | `app/orders/page.tsx` | `/orders` | loading, empty, error, long list | | | pending | |
| Button | component | `components/ui/button.tsx` | 34 files | hover, focus, disabled, loading | | | pending | |

Status is one of: `pending`, `reviewed` (code read in full, every rule group checked and, on the web, seen on desktop and mobile), `fixed` (edited and checked again), `blocked` (with the reason). Desktop and Mobile hold the image where the item was seen. A component counts as seen in any screen that shows it. Tell the user the totals before starting: "18 screens, 42 components".

## 3. Work in this order

1. **Foundations.** One fix here reaches every screen.
2. **Shared components,** most used first. Before changing one, check all its usages. Don't patch in a screen what belongs in the component.
3. **Screens,** one at a time, main flows first. Open the file and the components specific to it.
4. **Across screens.** Compare them for title position, container width, spacing, buttons, date formats and wording (rules 29, 38, 39).

For each item, go through all six rule groups: identity, visual, copy, interaction, layout, feedback. Check its states, not only the filled one: loading, empty, error, long text, many items, dark mode if it exists. On the web, see each screen on desktop and mobile with [visual-pass.md](visual-pass.md).

`scripts/scan.py` helps find suspects, but doesn't count as reviewing a file.

## 4. Finish

- Count again: every item is `reviewed`, `fixed` or `blocked`. If any is `pending`, continue.
- After changing a shared component, recheck the screens that use it.
- Run the project's type check, lint and tests after edits, and capture the changed screens again.
- If you have to stop early, say exactly which items are missing. Never say "the whole app" when part of it was sampled.

Report coverage first, then findings:

> Reviewed 18 of 18 screens and 41 of 42 components. Seen on desktop: 18. Seen on mobile: 18. Not reviewed: `LegacyChart` (doesn't compile).

Group repeated problems ("23 buttons with arrows, all from `Button`") but list every location.
