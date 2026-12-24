// The smoke manifest. `tests/smoke/pages.spec.ts` visits each entry and asserts its
// status, its hydration marker and a clean console. Every page the sitemap lists
// belongs here: `scripts/smoke-routes.test.ts` fails when one is missing.

export type SmokeRoute = {
  /** Route path to visit, e.g. "/" or "/about". */
  path: string;
  /** Human-readable label used in the test title. */
  name: string;
  /** CSS selector asserted visible after load (hydration proof). Default: skip. */
  hydrationMarker?: string;
  /** Expected HTTP status. Default: 200. */
  expectStatus?: number;
};

export const smokeRoutes: SmokeRoute[] = [
  { path: "/", name: "home", hydrationMarker: "footer" },
  { path: "/about", name: "about", hydrationMarker: "footer" },
  { path: "/facility", name: "facility", hydrationMarker: "footer" },
  { path: "/reserve", name: "reserve", hydrationMarker: 'form[method="POST"]' },
  { path: "/contact", name: "contact", hydrationMarker: 'form[method="POST"]' },
];
