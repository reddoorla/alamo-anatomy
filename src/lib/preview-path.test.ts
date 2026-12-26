import { describe, it, expect } from "vitest";
import { unprefixed } from "./preview-path";

describe("a page's own path", () => {
  it.each([
    ["/preview/about", "/about"],
    ["/preview", "/"],
    ["/preview/", "/"],
    ["/about", "/about"],
    ["/", "/"],
    // Only the whole segment is the prefix.
    ["/previewer/about", "/previewer/about"],
  ])("%s is %s", (path, own) => {
    expect(unprefixed(path)).toBe(own);
  });
});
