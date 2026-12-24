import { describe, it, expect, afterEach, vi } from "vitest";

vi.setConfig({ testTimeout: 60_000 });
import { render, cleanup } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";

const state = vi.hoisted(() => ({
  page: { data: {} as Record<string, unknown>, url: new URL("https://example.com/about") },
}));
vi.mock("$app/state", () => state);
vi.mock("$app/navigation", () => ({ afterNavigate: vi.fn(), beforeNavigate: vi.fn() }));

const child = createRawSnippet(() => ({ render: () => "<p>page</p>" }));
afterEach(() => {
  cleanup();
  document.head.innerHTML = "";
});

async function head(data: Record<string, unknown>) {
  state.page.data = data;
  const { default: Layout } = await import("./+layout.svelte");
  render(Layout, { data: { isPreviewSession: false }, children: child });
  const content = (selector: string) =>
    document.head.querySelector(selector)?.getAttribute("content") ?? null;
  return {
    title: document.title,
    ogTitle: content('meta[property="og:title"]'),
    twitterTitle: content('meta[name="twitter:title"]'),
    description: content('meta[name="description"]'),
    ogDescription: content('meta[property="og:description"]'),
    twitterDescription: content('meta[name="twitter:description"]'),
  };
}

const SITE = "Alamo Anatomy Training Institute";

describe("the page title", () => {
  it("names the site after the page's own title", async () => {
    expect((await head({ title: "About" })).title).toBe(`About — ${SITE}`);
  });

  it("does not repeat the site's name on the home page", async () => {
    expect((await head({ title: SITE })).title).toBe(SITE);
  });

  it("is the site's name when a page has none", async () => {
    expect((await head({ title: null })).title).toBe(SITE);
  });

  it("stands in for the social title when Prismic has none", async () => {
    const tags = await head({ title: "Our Facility", meta_title: null });
    expect(tags.ogTitle).toBe(`Our Facility — ${SITE}`);
    expect(tags.twitterTitle).toBe(`Our Facility — ${SITE}`);
  });

  it("gives way to Prismic's social title", async () => {
    expect((await head({ title: "About", meta_title: "Written" })).ogTitle).toBe("Written");
  });
});

describe("the description", () => {
  it("reaches search and social tags when Prismic has one", async () => {
    const tags = await head({ title: "About", meta_description: "Words." });
    expect(tags).toMatchObject({
      description: "Words.",
      ogDescription: "Words.",
      twitterDescription: "Words.",
    });
  });

  it("is absent, not empty, when Prismic has none", async () => {
    expect(await head({ title: "About" })).toMatchObject({
      description: null,
      ogDescription: null,
    });
  });
});
