# Feedback, loading and motion

## 44. Say what went wrong

Never "Oops! Something went wrong". Say what happened, mark the field at fault and offer the action that fixes it: "Your card expired in November. Pay with another card." with a "Change card" button. If the cause is unknown, say what failed and whether anything was saved or charged, but only if the system knows.

## 45. No toast for the obvious

If the control already shows the result (a switch flips, an item appears), don't add "Success!". Use a toast for results the user can't see, for undo, and always report failures. If a change saves silently, revert the control and explain when saving fails.

## 46. Use one skeleton

Show a single skeleton that matches the final layout, then the content. Don't chain different loading screens, and show an empty state ("No messages yet") only after loading has finished with no results.

## 47. No layout shift

Reserve space for images and async content (`width`/`height`, `aspect-ratio`, `min-height`) so controls never move when it arrives.

## 48. Stop fading everything in

No scroll-triggered fade-ins on each section: a fast scroll shows a blank page. Content is visible by default. Use motion only to explain a change, keep it short and respect `prefers-reduced-motion`.
