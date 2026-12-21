# UI/UX + Performance Audit — Passione (decenza-js)

Baseline: `main` @ `2d929ec` (0.9.7). Scope: UI/UX and performance only. Builds on `docs/daily-driver-audit.md` (prior P0–P6 work). No code changes made by this audit.

## Summary

Overall health is good: unit suite 144/144, build succeeds, bundle split reasonably (main 320 KB / 110 KB gzip, uPlot 52 KB / 23 KB gzip). Prior daily-driver audit fixed the biggest correctness/perf regressions (boot gating, shot polling, timer coherence). Remaining work is incremental: a handful of hot render paths, accessibility coverage gaps, and large single-file components.

## Performance findings

### P1 — HistoryShotGraph re-normalizes + deep-watches on every shot change
- File: `src/components/HistoryShotGraph.vue`
- `watch(() => props.shot, …, { deep: true })` plus `shotToData` calls `normalizeShotData` again (already normalized once on mount). Deep watch on immutable shot records causes full re-serialization comparison each update.
- Impact: O(n) normalize + deep traversal on every shot prop update; noticeable on shot history scrolling / comparison.
- Fix: watch a stable identity key (`shot?.id` or `shot?.timestamp`) instead of deep; normalize once and cache by id.

### P1 — useComboDirty stringifies large nested objects repeatedly
- File: `src/composables/useComboDirty.js` (lines ~180–217)
- Multiple `JSON.stringify` of steam/hot-water/flush settings inside computed dirty check; runs on every workflow/combo mutation.
- Fix: compare by structural reference / targeted scalar fields; cache normalized signatures.

### P2 — Large single-file components
- `src/pages/RecipeEditorPage.vue` (1600 lines), `AdvancedProfileEditorPage.vue` (1430), `BeansTab.vue` (1097), `PostShotReviewPage.vue` (982), `LayoutWidget.vue` (780).
- No runtime perf issue, but slows HMR, review, and test authoring. Candidate for extraction of sub-components (already partially done for settings tabs).

### P2 — Main bundle 320 KB
- `dist/assets/index-*.js` 320 KB / 110 KB gzip. Acceptable for a tablet skin, but `RecipeEditorPage` alone is 48 KB. Consider lazy-loading heavier editor sub-sections if startup on low-end WebViews regresses.

### P2 — Shot buffer retention
- Per daily-driver audit: bounded to 500 samples (~50 s @ 10 Hz); long shots lose their beginning. Data-retention UX limit, not CPU. Document or raise cap if long shots matter.

### OK — already good
- uPlot retained; typed-array buffer; rAF drawing; boot gating (`useBootReady`) intact; polling against prior id avoids stale refresh.

## UI/UX findings

### P1 — Accessibility coverage is thin
- Only 135 `aria-label`, 7 `aria-live`, 2 `aria-expanded`, 1 `aria-current` across the whole app. Many interactive `div`/`span` pills rely on click handlers without roles/focus.
- `PresetPillRow`, `RecipePillRail`, `LayoutWidget` pills: tap/double-tap/long-press interactions need keyboard equivalents and `role="button"` + `tabindex`.
- Fix: audit interactive non-button elements; add roles, keyboard handlers, focus-visible styles. Target WCAG AAA per `.impeccable.md`.

### P1 — Touch targets on secondary controls
- Daily-driver audit #5 raised primary targets to ≥44 px, but smaller controls remain: `Tare`/`Repeat` in LayoutWidget last-shot card, header telemetry, coffee picker. Re-measure at 390×844 / 768×1024 / 1024×768 after recent changes.

### P2 — No focus management on route change
- Router uses hash history; page transitions via `<Transition>` but focus is not moved to new page heading. Screen-reader users land on stale focus.
- Fix: focus main content container on route change (`#main-content` skip link exists).

### P2 — Color contrast
- Dark navy base with muted secondary text; not measured here. Run axe/Lighthouse on representative pages (Idle, Espresso, Settings) to confirm AAA.

### P2 — Native date pickers still avoided
- Per TODO, `<input type="date">` replaced with text + `inputmode` in `BeansTab.vue` and `PostShotReviewPage.vue` due to a now-fixed host bug. Revert to native inputs when host fix ships (tadelv/reaprime#202) — better UX and validation.

### P2 — Empty/loading/error states inconsistent
- Some widgets show toasts on failure; daily-driver audit recommends explicit loading/failure status for recipe loads. Standardize skeleton/empty states across widgets (last-shot card, shot history, auto-favorites).

## Architecture / maintainability

### P2 — v-html usage
- `src/components/LayoutWidget.vue:241`, `ActionButton.vue:74`, `WeatherWidget.vue:65` use `v-html` with icon strings. Icons are static SVG modules today (safe), but any future dynamic source would be an XSS vector. Document invariant or sanitize.

### P2 — Global listeners without cleanup in script widget
- `src/composables/useScriptWidget.js` adds `window` listeners inside runtime; acceptable for sandboxed iframe lifetime, but verify teardown on widget unmount.

### P3 — Console warnings only
- 9 `console.warn` sites, all legitimate error reporting. No `console.log` debug leftovers.

## Testing gaps

- Unit tests cover composables heavily (144 tests) but component-level tests are e2e-only (Playwright). Consider adding Vue Test Utils component tests for `HistoryShotGraph`, `ValueInput`, `PresetPillRow` interaction contracts.
- E2e suite is large (141 tests) and slow (~9 min); flakiness risk on CI. Already mitigated with hermetic resets (#6).

## Recommended next steps (ordered)

1. Fix HistoryShotGraph deep-watch + double-normalize (P1, low risk).
2. Add roles/keyboard/focus-visible to pill components (P1, accessibility).
3. Optimize useComboDirty comparisons (P1, perf).
4. Re-measure touch targets after recent commits (P1, UX). — Done (sub-44px controls raised).
5. Extract large editor pages into sub-components (P2, maintainability). — Deferred: high-risk refactor; needs dedicated pass with e2e coverage.
6. Revert native date pickers when host fix ships (P2, UX). — Done (native inputs restored).
7. Run axe/Lighthouse pass for contrast + focus management (P2).

## Out of scope

- Gateway API contracts (covered by daily-driver audit).
- Feature additions / deferred items in `docs/deferred/`.
- Physical device testing (requires M50Mini / DE1 emulator per operator).
