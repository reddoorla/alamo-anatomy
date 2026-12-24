import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
vi.mock("$app/env/public", () => ({ PUBLIC_TURNSTILE_SITE_KEY: undefined }));
import { render, cleanup } from "@testing-library/svelte";
import type { Component } from "svelte";
import Home from "./[[preview=preview]]/+page.svelte";
import About from "./[[preview=preview]]/about/+page.svelte";
import Facility from "./[[preview=preview]]/facility/+page.svelte";
import Reserve from "./[[preview=preview]]/reserve/+page.svelte";
import Contact from "./[[preview=preview]]/contact/+page.svelte";
import Footer from "$lib/components/Footer.svelte";

const block = (type: string, text: string) => ({ type, text, spans: [], direction: "ltr" });
const h1 = (text: string) => block("heading1", text);

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
});
afterEach(cleanup);

// The heading fields as Prismic holds them on 2026-12-24.
const pages: [string, unknown, Record<string, unknown>, string][] = [
  [
    "/",
    Home,
    {
      s1_subtitle: [block("heading3", "Premier Bioskills")],
      s3_left_boxes: [],
      s4_body: [],
      s5_body: [],
      s6_boxes: [],
    },
    "Alamo Anatomy Training Institute",
  ],
  [
    "/about",
    About,
    {
      s1_heading: [h1("As Close to Real-World Conditions As Possible")],
      s3_left_body: [],
      s3_right_body: [],
      s4_heading: [block("heading2", "We Support")],
      s4_boxes: [],
      s5_body: [],
    },
    "As Close to Real-World Conditions As Possible",
  ],
  [
    "/facility",
    Facility,
    {
      s1_heading: [h1("Preparing Surgeons for Live Procedures")],
      s3_images: [],
      s3_body: [],
      s4_heading: [h1("Equipped to Host You")],
      s4_boxes: [],
      s5_body: [],
      s5_info: [],
    },
    "Preparing Surgeons for Live Procedures",
  ],
  [
    "/reserve",
    Reserve,
    { s1_heading: [h1("Reserve the Lab")], s1_subheading: [] },
    "Reserve the Lab",
  ],
  [
    "/contact",
    Contact,
    {
      s1_heading: [h1("Speak to the"), h1("AATI Team")],
      s1_subheading: [],
      s2_body: [],
      s2_info: [],
    },
    "Speak to the AATI Team",
  ],
];

/** A heading's spoken name: its text, with a line break read as a space, or its logo's alt. */
function nameOf(heading: Element) {
  const copy = heading.cloneNode(true) as Element;
  copy.querySelectorAll("br").forEach((br) => br.replaceWith(" "));
  copy.querySelectorAll("img").forEach((img) => img.replaceWith(img.alt));
  return copy.textContent?.trim();
}

describe("every page has one h1, its own title", () => {
  it.each(pages)("%s", (_path, Page, data, title) => {
    const props = { data: { page: { data }, formTs: 0 } };
    const { container } = render(Page as Component<Record<string, unknown>>, props as never);
    render(Footer);
    expect(Array.from(document.querySelectorAll("h1"), nameOf)).toEqual([title]);
    expect(container.querySelector("h1")).not.toBeNull();
  });
});

it.each([
  ["the footer's line", "/", "Speak to theAATI team.", "h1"],
  ["the home page's line", "/", "Premier Bioskills", "h3"],
  ["the facility page's second heading", "/facility", "Equipped to Host You", "h1"],
])("%s is an h2 at its old size", (_what, path, text, size) => {
  const [, Page, data] = pages.find((page) => page[0] === path)!;
  render(Page as Component<Record<string, unknown>>, { data: { page: { data } } } as never);
  render(Footer);
  const h2 = [...document.querySelectorAll("h2")].find((h) => h.textContent?.trim() === text);
  expect(h2?.classList).toContain(size);
});
