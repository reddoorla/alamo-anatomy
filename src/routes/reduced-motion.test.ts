import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/svelte";
import { tick } from "svelte";

const nav = vi.hoisted(() => ({ before: [] as (() => void)[] }));
vi.mock("$app/navigation", () => ({
  beforeNavigate: (callback: () => void) => nav.before.push(callback),
  afterNavigate: () => {},
}));
import TransitionOverlay from "$lib/components/TransitionOverlay.svelte";
import Facility from "./[[preview=preview]]/facility/+page.svelte";

function setReducedMotion(reduce: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query === "(prefers-reduced-motion: reduce)",
  })) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  cleanup();
  nav.before.length = 0;
});

describe("the cover between pages", () => {
  it.each([
    [false, 1],
    [true, 0],
  ])("with reduced motion %s, %i cover shows", async (reduce, covers) => {
    setReducedMotion(reduce);
    const { container } = render(TransitionOverlay);
    nav.before.forEach((callback) => callback());
    await tick();
    expect(container.querySelectorAll("div.fixed")).toHaveLength(covers);
  });
});

describe("the facility thumbnails", () => {
  it.each([
    [false, "smooth"],
    [true, "instant"],
  ])("with reduced motion %s, scroll %s", async (reduce, behavior) => {
    setReducedMotion(reduce);
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const text = { s1_heading: [], s3_body: [], s4_heading: [], s5_body: [], s5_info: [] };
    const image = { dimensions: { width: 4, height: 3 }, url: "https://example.com/a.jpg" };
    const data = { ...text, s3_images: [{ image }, { image }], s4_boxes: [] };
    render(Facility, { data: { page: { data } } } as never);
    await fireEvent.click(screen.getByRole("button", { name: "Next image" }));
    expect(scrollIntoView).toHaveBeenLastCalledWith(expect.objectContaining({ behavior }));
  });
});
