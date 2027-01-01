---
name: unslop-ui
description: Finds and removes the traits that make an existing interface look AI-generated (gradients, glows, sparkles, eyebrow labels, badge overload, hype copy, filler text, fake numbers, inconsistent screens) without changing what the product does. Use when the user wants to clean up, review or restyle existing screens or components, or says a UI looks generic, like AI, or "slop" ("cara de IA", "tirar o slop", "unslop"). Also use as a final pass on UI that was just generated.
---

# Unslop UI

Remove AI slop from screens that already exist. The result is the same product, with the same features and its own identity, minus what was put there on autopilot.

This is not a design-from-scratch guide, a redesign or a bug hunt.

## Principles

- **Remove before replacing.** First delete the trait. Add something only if the screen loses information or an action without it.
- **Don't trade one default for another.** Purple gradient to beige and serif is still slop. Replace with what the product already uses elsewhere.
- **Keep the product.** Never remove a feature, filter, data field or real content, or change behavior, to make a screen cleaner. Propose it instead.
- **Deliberate is not slop.** Explicit user requests come first, then the project's design system and brand, then these rules. A documented choice that breaks a rule stays; list it apart, not as a finding.
- **Cover everything in scope.** Go through every screen and component, one by one. Never review a sample and report it as the whole.
- **See it, don't only read it.** On the web, look at every screen in scope rendered, on desktop and on mobile. Code alone doesn't show what the user sees.
- **Don't fake content.** When removing an invented number, claim or photo, don't invent another. Use real data, a marked placeholder or nothing, and tell the user.

## Workflow

### 1. Set scope and mode

- **Scope:** for an app, site, section or "the UI", follow [coverage.md](references/coverage.md). For one screen or component, include its child components, modals and states. If unclear, a review covers the whole app and an edit covers only what was named.
- **Mode:** "review", "audit" or "what looks like AI?" means report only. "Remove", "clean up", "tirar o slop" means edit.

### 2. Learn what is deliberate

Read the design system, tokens, brand docs and the most finished screen. That is the reference for what stays and for what replaces slop.

### 3. Find

1. Run `python3 scripts/scan.py <ui folder>` (path relative to this skill). It lists suspects by rule. It misses anything about layout, repetition or meaning, and some hits are legitimate.
2. Read the code of each item in scope.
3. **Web: look at every screen on desktop and mobile**, following [visual-pass.md](references/visual-pass.md). Capture them all with `scripts/shots.mjs`, then open and look at the images. This step is required, for one screen or a whole app, and includes screens behind a login. A screen seen only in code, or in only one size, is not reviewed.
4. Check every rule below against both the code and the images.
5. Open the reference of any rule before reporting or fixing it, since it has the exceptions.

### 4. Remove

1. Start with the **obvious tells**: identity and images, visual style, and copy (rules 1 to 29), plus 31, 44, 45 and 48. They are what makes people say "AI made this".
2. Then the **lack of care**: the other interaction, layout and feedback rules. They make screens look generated one at a time.
3. Fix at the source: token, then shared component, then screen.
4. Do the deletion pass (rule 50).

### 5. Check

- Web: capture the changed screens again on desktop and mobile, plus every screen that uses a changed shared component, and compare them with the first images. Look at long labels, and loading, empty and error states.
- Every feature, field and action that existed is still there and works. Run the project's checks.
- The screen still looks like this product, not like a blank template. If removing slop left it with no identity, say so and propose a direction (rules 1 to 3). Don't redesign it unasked.

### Report

Coverage first: screens seen on desktop, screens seen on mobile, and components covered, each out of the total, and what was left out and why. Then:

| Where | Seen on | Rule | Slop | Removed or replaced with |
|---|---|---|---|---|
| `file:line` | both | 24 | "POTTERY, REIMAGINED" above the title | Removed |

Group repeats that share a cause, listing every location. After the table: deliberate choices that were kept, and proposals that need the user's decision. Mention bugs or flow problems noticed on the way in a short separate list, and don't fix them unasked.

## References

| Reference | Read it for |
|---|---|
| [coverage.md](references/coverage.md) | more than one screen or component: inventory, order, tracking |
| [visual-pass.md](references/visual-pass.md) | any web screen: running the app, capturing and looking at desktop and mobile |
| [identity.md](references/identity.md) | palette, font, icons, photos, logos |
| [visual.md](references/visual.md) | color, borders, badges, decoration |
| [copy.md](references/copy.md) | any visible text, numbers or dates |
| [interaction.md](references/interaction.md) | forms, lists, settings, modals, filters |
| [layout.md](references/layout.md) | alignment, width, spacing, consistency between screens |
| [feedback.md](references/feedback.md) | async content, errors, toasts, animation |

## Rules

### Identity and images ([details](references/identity.md))

1. No default look: not purple gradient, not beige with serif and terracotta. Use the product's own palette and type.
2. Don't ship the starter font and icons (Inter, Lucide) when there is no brand to follow.
3. Landing and product pages get one dominant visual, with key facts and action right below.
4. No SVG or gradient art where a real photo belongs. No photo: neutral placeholder, and say so.
5. Pickers of well-known apps show logos. Keep the name if the logo is not obvious, and always for screen readers.

### Visual style ([details](references/visual.md))

6. Color only for state, urgency or the primary action, never as the only signal.
7. No glows, gradient cards or gradient text.
8. No decorative grid backgrounds.
9. No colored left borders on cards or rows.
10. No boxes inside boxes. Group with space first.
11. Nested corners: inner radius = outer radius minus gap.
12. About three font sizes per view.
13. Badges only for exceptions, not on every row.
14. Live dots only on what is live now, from real state.
15. No emoji as icons. One icon set.
16. No sparkles icon on AI features.
17. No arrows on buttons. Chevron on rows, ↗ on external links.

### Copy and data ([details](references/copy.md))

18. Delete text that repeats its title, label or button. Keep help that prevents mistakes.
19. Headings name the thing, not a slogan.
20. Buttons name the action: "Send invite", not "Submit".
21. Use the customer's words, no codes or system jargon.
22. No hype words: "seamlessly", "unlock", "supercharge", "potencialize".
23. No greetings. Title the page with the useful fact.
24. No eyebrow labels above headings.
25. No decorative ¶ or §, and no em dashes or ellipses as a tic.
26. No "•" or "|" chains. Use columns or lines.
27. Number only real, ordered steps.
28. Never invent numbers, ratings or testimonials.
29. One format for dates and one for amounts, via shared formatters.

### Interaction ([details](references/interaction.md))

30. One primary button per view or section.
31. Controls sit next to what they change, no "Quick actions" box.
32. Same kind of setting, same control. Reuse existing components.
33. A modal never opens another modal.
34. If a row opens something, the whole row is the target.
35. Clickable rows have hover and focus states. Others have none.
36. Filters, search, sort and page live in the URL.
37. Scrollable panels get a thin, neutral scrollbar that doesn't shift content.

### Layout ([details](references/layout.md))

38. All screens look like one app. Match a sibling screen before adding one.
39. Sibling pages share one container width.
40. Titles, labels, fields and buttons share exact edges.
41. Spacing shows groups: small inside, large between.
42. Don't let a control squeeze its label. Shrink or stack the control.
43. Number columns: right-aligned, equal decimals, `tabular-nums`.

### Feedback, loading and motion ([details](references/feedback.md))

44. Errors say what happened and how to fix it. Never "Oops! Something went wrong".
45. No success toast when the result is already visible. Always report failures.
46. One skeleton that matches the final layout. Empty state only after loading ends.
47. Reserve space for async content so nothing shifts.
48. No scroll fade-ins. Content is visible by default.

### Process

49. **Study real apps.** When removing slop leaves a layout that needs rearranging, look at how several established products lay out that kind of screen and follow what they share. Example: checkouts put the total directly above the pay button.
50. **Critique it, then delete more.** When it seems done, question each element: welcome lines, stat cards, filter pills, tertiary metadata. Remove what the user wouldn't miss. Weigh real scale: 4 records don't need filters, 400 do.

Origin of each rule: [sources.md](references/sources.md), only needed when adding or tracing rules.
