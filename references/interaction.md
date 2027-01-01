# Interaction

## 30. One primary button

One filled button per view or section, for the main action ("Send invoice"). The rest are secondary ("Edit", "Download", "Duplicate").

## 31. Put controls next to what they change

No "Quick actions" box far from the data. "Change" sits on the plan's row, "Replace" on the card's row.

## 32. Reuse components

The same kind of setting gets the same control: four on/off options are four switches, not a switch, a checkbox, a select and a segmented control. Look for an existing component before creating one.

## 33. Never nest modals

A modal must not open another modal. Do the subtask inline (e.g. type guests into a field with chips), or use a page or a step in the same modal.

## 34. Make the full row clickable

If a row leads to a detail view, the whole row is the target, with a chevron instead of a small "View" link. Use a real link or button for keyboard access, and don't nest other interactive controls inside it.

## 35. Highlight rows on hover

Clickable rows get a subtle neutral background on hover and a visible `:focus-visible` state. Rows that do nothing get no hover effect.

## 36. Keep filters in the URL

Filters, search, sort, tab and page live in query parameters, so reload, back and shared links keep the view. Never put personal or secret data there.

## 37. Fix your scrollbar

In scrollable panels, avoid a bulky default scrollbar that clashes with the design or shifts content when it appears. Use a thin, neutral one (`scrollbar-width: thin`, `scrollbar-color`) and `scrollbar-gutter: stable`. Keep it visible enough to show there is more content.
