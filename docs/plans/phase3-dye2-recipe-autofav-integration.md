# Phase 3 — Integrate dye2's recipe + auto-favourite surfaces into Passione

## Goal

Port dye2's "recent auto-favourites" computation and its recipe/auto-fav editing surfaces into Passione, while preserving Passione's existing recipe model (workflowCombos, useComboApply, useRecipeLiveApply, useRecipePersist) and AutoFavoritesPage. End state: Passione gains dye2's auto-fav grouping/slotting + selection-derived-from-live-workflow behaviour without breaking existing recipes or shot history.

## Seam plan

### Seam A — Auto-fav data model & computation (plugin-runtime → browser-runtime)

dye2 computes recents in the plugin runtime (`dye2-plugin/src/utils/recent-favs.ts`) reading `/shots` + KV `autoFavourites`. Passione is a browser SPA with its own composables. Port the pure functions into a Passione composable `useRecentAutoFavs.js`:

- `recentGroupKey(shot)` — grouping key (bean + profile + grinder)
- `pickRecentShots(getPage, max, maxPages)` — newest-first distinct groups
- `toRecentFavourite(shot, rank)` — build fav object
- `applyTitleDisambiguation(recents)`
- `assignSlots(recents, saved)`
- `refreshRecentFavourites(fetchFn, base)` — single-flight refresh

Passione already has `useShotCache` (ids/slim/latest). Reuse `useShotCache` pagination instead of re-implementing getPage; gate network calls behind `useBootReady`.

### Seam B — KV contract

dye2 stores recents under `dye2.reaplugin/autoFavourites`. Passione uses `/api/v1/store/decenza-js/{key}`. Decide canonical key namespace: keep `decenza-js` for Passione recipes (`workflowCombos`); add `decenza-js/autoFavourites` for recents. Do NOT collide with dye2's `dye2.reaplugin` key (different plugin id). Migration: none needed; Passione never wrote dye2 keys.

### Seam C — Selection derived from live workflow

dye2's auto-fav selection derives from live workflow (which combo is "active"). Passione already tracks selected recipe via `useComboDirty` + workflow context. Wire: when workflow changes (bean/profile/grinder identity), mark matching auto-fav as selected in AutoFavoritesPage; no new state store needed — derive from `useWorkflow` + `useShotCache`.

### Seam D — AutoFavoritesPage UI

Passione has `AutoFavoritesPage.vue`. Merge dye2's grouping tabs (beans/recipe/profile/grinder) + sort sidebar + card grid. Keep Passione's design tokens (dark mode, Apple Home). Port CSS scoped to page. Avoid dye2's plugin-shell chrome.

### Seam E — Recipe surfaces

Passione recipes = workflowCombos. dye2 has recipe-edit page with bean/profile/grinder pickers. Passione already has `RecipeEditorPage.vue` + pickers. No structural change; only reuse dye2's `copyMask` + `snapshot` shape for auto-favs so "Load" applies consistently via `useComboApply`.

### Seam F — Boot-quiet

All new network (shot paging for recents) gated behind `bootReady()`. Refresh triggered from `App.vue` machine-state watcher on espresso→idle (existing pattern), not timers.

## Risks

1. **Schema mismatch**: dye2 fav shape (`workflow`, `snapshot`, `copyMask`) vs Passione combo shape. Mitigation: normalise at boundary in `useComboApply`; add `normalizeFav()` in `useShotNormalize`-adjacent module.
2. **KV key collision / double-writes**: if both dye2 plugin and Passione run, recents arrays could diverge. Mitigation: separate namespaces; document ownership.
3. **Slot contention**: dye2's 5-slot dashboard strip vs Passione's layout widgets. Passione has no dashboard strip yet; if added later, reuse `assignSlots`.
4. **Boot radio starvation (Teclast)**: shot paging (up to 500 shots) is heavy; gate + batch behind bootReady and idle transition.
5. **Undo/modified-dot**: auto-fav "Load" must not mark recipe dirty incorrectly; treat loaded fav as ephemeral (no selected combo) or create transient combo.
6. **Profile executability**: dye2 checks `isExecutableRecordedProfile` before attaching profile to fav; reuse to avoid 500s on PUT /workflow.

## Incremental steps

1. Port pure recents functions to `src/composables/useRecentAutoFavs.js` (pure, unit-testable) + tests.
2. Add `decenza-js/autoFavourites` KV read/write helpers in `src/api/rest.js` (or existing store wrapper).
3. Wire refresh trigger in `App.vue` machine-state watcher (espresso→idle) with poll-for-new-shot-id pattern (per gotcha).
4. Update `AutoFavoritesPage.vue` to render recents + saved favs with grouping tabs; keep Passione styling.
5. Add fav "Load" path via `useComboApply` with normalisation.
6. Add settings toggle? (optional) for auto-fav refresh.
7. Tests: unit (recents functions), e2e (auto-fav page render + load).

## Out of scope

- Dashboard strip (5 slots) — defer until layout widget exists.
- dye2 plugin runtime / KV migration.
- AI shot analysis (deferred per CLAUDE.md).
