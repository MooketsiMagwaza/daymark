# Lead's understanding of the request

Written 2026-12-26, before reading the independent overview in `INTENT_OVERVIEW.md`.

## The point

Daymark looks good in places, but each screen was designed on its own. The owner wants one locked design system that every current and future screen is built from, then a plan for the demo data and an honest evaluation of the product.

## Asks, in the order they should happen

1. Preserve the request; set up Git with no AI contributor credit; keep dev log and changelog going.
2. Inventory everything: files, screens, components, assets, interactions. Say whether reference images exist.
3. Define the language: exact radius, type, spacing, colour, elevation, motion and layout values.
4. Generalise components: one card with variants, not a separate card per screen. Same for rows, chips, buttons, panels.
5. Define every interaction: click, right-click, scroll, drag, keyboard, hover, and what each one causes.
6. Build it: a living design sheet with components and templates, then move the real screens onto it.
7. Lock it: a project skill plus an automated check that fails on off-system values.
8. Plan the demo database and architecture.
9. Evaluate product, landing page, file structure and code; produce a prioritised work-order list.

## Readings of unclear phrases

| Heard | Taken as |
| --- | --- |
| "de-generalize... de-specify components and generalize them" | Generalise: remove screen-specific components |
| "car design" | Card design |
| "label illusions" | Labour illusion: show the work being done during a real wait |
| "10-second rule" | About 10 s is the limit of attention, so longer work needs progress and a way out |
| "Postle's law" | Postel's law: accept loose input, normalise it |
| "web orders list" | Work orders list |
| "Does the click change on?" | Does the click toggle state |
| "Build up the entire product surface" | Cover every screen and state the product needs, through the system |

## Tension to resolve

"Every tab answers instantly" conflicts with artificial loading. The overview currently shows a 420 ms skeleton although its data is local. Skeletons and labour illusion belong only on waits that are real.
