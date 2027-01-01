# Layout

## 38. Make it feel like one app

Every screen shares title position and size, row height, spacing, button shape and position, capitalization and time format. Before adding a screen, open a sibling one and match it.

## 39. Keep every page the same width

Sibling pages and tabs share one container, so edges don't jump on navigation. Put the width in the shared layout, not in each page. Deliberately different page types (long-form reading, full-width canvas) may differ.

## 40. Align everything exactly

Titles, labels, fields and buttons share the same left edge, and fields share width and height. Use the spacing scale and a common container, not per-element offsets. Check in a rendered screenshot when possible.

## 41. Group related things

Space shows what belongs together: smallest between label and field, medium between fields, largest between groups (e.g. 8 / 24 / 80; keep the order, use the project's scale). Equal gaps everywhere hide the structure.

## 42. Don't squeeze text

If a control forces its label to wrap into a narrow column, shrink the control (segmented control → select) or stack it below. Text gets the flexible width. Test with long labels and on mobile.

## 43. Line up your numbers

In columns, right-align amounts, use the same number of decimals and set `font-variant-numeric: tabular-nums`, so digits and totals line up.
