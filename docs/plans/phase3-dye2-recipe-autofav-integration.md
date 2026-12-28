# Phase 3 — Integrate dye2 support into Passione (revised)

## Goal

Keep Passione’s Catalog editor available whether or not DYE2 is installed. Both editors use the same Bridge bean, batch and grinder records (`/api/v1/beans`, `/api/v1/grinders`). No copying or synchronization between separate catalogs is needed.

## Dashboard availability

On each Catalog visit, after boot readiness, check `/api/v1/plugins`. Show the optional dashboard link only for a loaded `dye2.reaplugin` **0.1.24 or later** advertising `dashboard` over HTTP. A failed check hides the link for this visit only.

## Ownership

Passione saves recipes as `workflowCombos` under `decenza-js` and derives Best Brews from shot history. DYE2 owns its recipes, auto-favourites and equipment in `dye2.reaplugin`. Passione does not write those keys.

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

## Shared catalog writes

Bridge merges top-level PUT fields but replaces `extras` as a whole. Compare edits against the form as opened and send only changed fields. Archive actions send only `archived`. This preserves unedited bean origin data, batch timestamps, remaining weight, freeze history, and Beanconqueror import metadata.

For grinder RPM bounds and device links, fetch the current grinder without using the entity cache, then merge only changed `extras` keys. Abort if the read fails. This protects changes made before the read, not simultaneous writes between GET and PUT; atomic conflict detection would require Bridge support. These rules apply even when DYE2 is absent.
