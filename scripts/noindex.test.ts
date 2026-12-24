// @vitest-environment node
import { describe, it, expect } from "vitest";
import noindex, { config } from "../netlify/edge-functions/noindex";

const page = () =>
  new Response("<p>page</p>", {
    status: 200,
    headers: { "content-type": "text/html", etag: '"abc"' },
  });

/** What a visitor receives: the function's response, or the page untouched when it steps aside. */
async function serve(url: string, response: Response = page()): Promise<Response> {
  return (await noindex(new Request(url), { next: async () => response })) ?? response;
}
const robots = async (url: string) => (await serve(url)).headers.get("x-robots-tag");

describe("pages on the netlify.app host", () => {
  it.each(["/", "/about", "/facility", "/reserve", "/contact"])("%s is noindex", async (path) => {
    expect(await robots(`https://alamo-anatomy.netlify.app${path}`)).toBe("noindex");
  });

  it("covers the staging branch host", async () => {
    expect(await robots("https://staging--alamo-anatomy.netlify.app/")).toBe("noindex");
  });

  it("keeps the page's status, body and other headers", async () => {
    const res = await serve(
      "https://alamo-anatomy.netlify.app/nope",
      new Response("x", {
        status: 404,
        headers: { etag: '"abc"' },
      }),
    );
    expect(res.status).toBe(404);
    expect(res.headers.get("etag")).toBe('"abc"');
    expect(await res.text()).toBe("x");
  });

  it("passes a bodyless 304 and a redirect through", async () => {
    for (const status of [304, 303]) {
      const res = await serve(
        "https://alamo-anatomy.netlify.app/contact",
        new Response(null, { status, headers: { location: "/thank-you" } }),
      );
      expect(res.status).toBe(status);
      expect(res.headers.get("location")).toBe("/thank-you");
    }
  });
});

describe("pages on the site's own domain", () => {
  it.each(["/", "/about", "/facility", "/reserve", "/contact", "/previewer"])(
    "%s carries no robots header",
    async (path) => {
      expect(await robots(`https://www.example.com${path}`)).toBeNull();
    },
  );

  it("does not take a domain that only mentions netlify.app for Netlify's", async () => {
    expect(await robots("https://netlify.app.example.com/")).toBeNull();
  });

  it.each(["/preview", "/preview/about", "/slice-simulator"])("%s is noindex", async (path) => {
    expect(await robots(`https://www.example.com${path}`)).toBe("noindex");
  });
});

it("runs on every path but the hashed assets and favicons", () => {
  expect(config.path).toBe("/*");
  expect(config.excludedPath).toEqual(["/_app/*", "/favicon.png", "/favicon.svg"]);
});
