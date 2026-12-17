# Architecture

Adapted from PROMRESERVE v1.0. The original module boundaries, static build and hash navigation are preserved.

- src/data.ts — localized demonstration catalog, zones, published fleet types and synthetic projects.
- src/domain.ts — quotations, bulk volume estimate, order lifecycle, inventory reservation and movements, truck suitability, metrics.
- src/store.ts — browser-only state with independent storage key.
- src/main.js — routing, event handling and shared state.
- src/commerce.js, src/business.js, src/control.js — storefront, B2B and Control views.
- src/cinematic.js, src/public-editorial.js, src/workspace.js — unchanged motion and view-generation architecture with localized content.
- scripts/build.mjs and scripts/server.mjs — static generation and localhost preview. Assets use relative paths for project-subpath hosting.

Data is demonstration-only throughout. The current operational flow assumes one compatible delivery vehicle per order; multiple truckloads and mixed bulk/pallet orders require separate demo requests. Actual Adkins delivery is arranged by telephone. The calculator rounds estimated volume plus contingency upward to whole cubic yards; actual quantities and rates need confirmation.

