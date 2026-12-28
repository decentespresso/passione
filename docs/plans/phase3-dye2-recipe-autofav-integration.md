# Phase 3 — Integrate dye2 support into Passione (revised)

## Goal

Passione detects dye2 when present and links to its dashboard. Passione's own bean/grinder/recipe/auto-favourite features remain separate and untouched. Namespace ownership is documented to avoid collisions.

## Status

- Dye2 detection composable: `src/composables/useDye2.js` (done).
- Dashboard link in `CatalogPage.vue` when dye2 available (done).
- Namespace ownership (docs only): Passione uses `decenza-js` KV namespace for its recipes (`workflowCombos`) and auto-favourites; dye2 uses `dye2.reaplugin`. No cross-writes.

## Dropped seams

- Seam A (port dye2 recents) — dropped; users use dye2 dashboard.
- Seam C (selection derived from live workflow) — dropped; not meaningful for Passione's AutoFavoritesPage.
- Seam D (AutoFavoritesPage UI merge) — dropped.
- Seam E (recipe surfaces / copyMask / normaliser) — dropped; no dye2 contract in repo.

## Retained general guidance

- Boot-quiet gating for any new network.
- App-level espresso→idle refresh pattern (do not duplicate).
- Auto-fav Load must not mutate `selectedWorkflowCombo`.
- Profile resolution failures surfaced before PUT /workflow.

## Optional future work

- Read-only "selected group" highlight in `AutoFavoritesPage` if product wants it.
