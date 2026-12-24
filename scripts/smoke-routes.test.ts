import { describe, it, expect, vi } from "vitest";
import { smokeRoutes } from "../tests/smoke/routes";

vi.mock("$lib/prismicio", () => ({
  createClient: () => ({
    getSingle: async () => ({ last_publication_date: "2026-09-01T00:00:00Z" }),
    getAllByType: async () => [],
  }),
}));

const sitemap = await import("../src/routes/sitemap.xml/+server");

async function sitemapPaths(): Promise<string[]> {
  const GET = sitemap.GET as unknown as (e: { fetch: typeof fetch; url: URL }) => Promise<Response>;
  const res = await GET({ fetch, url: new URL("https://www.example.com/sitemap.xml") });
  return [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => {
    return new URL(loc).pathname;
  });
}

describe("the smoke suite's route list", () => {
  it("visits every page the sitemap lists", async () => {
    const listed = await sitemapPaths();
    expect(listed).toHaveLength(5);
    expect(smokeRoutes.map((route) => route.path).sort()).toEqual(listed.sort());
  });

  it("expects a 200 from each, so a page that starts to 404 fails", () => {
    for (const route of smokeRoutes) expect(route.expectStatus ?? 200, route.path).toBe(200);
  });
});
