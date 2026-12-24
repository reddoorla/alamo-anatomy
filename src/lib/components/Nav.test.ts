import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent, waitFor } from "@testing-library/svelte";
import { tick } from "svelte";

const state = vi.hoisted(() => ({ page: { url: new URL("https://example.com/about") } }));
vi.mock("$app/state", () => state);
const nav = vi.hoisted(() => ({ arrive: () => {} }));
vi.mock("$app/navigation", () => ({
  afterNavigate: (callback: () => void) => (nav.arrive = callback),
}));
import Nav from "./Nav.svelte";

const toggle = () => screen.getByRole("button", { name: "Toggle menu" });
const menu = () => document.getElementById("site-menu");

async function open() {
  toggle().focus();
  await fireEvent.click(toggle());
}

beforeEach(() => {
  // jsdom has no Web Animations, which Svelte's fade uses; finish each at once.
  Element.prototype.animate = () => {
    const animation = { cancel() {}, currentTime: 0, onfinish: null as null | (() => void) };
    queueMicrotask(() => animation.onfinish?.());
    return animation as unknown as Animation;
  };
  state.page.url = new URL("https://example.com/about");
  document.body.innerHTML =
    '<a href="#main-content">Skip</a><main><a href="/x">behind</a></main><footer></footer>';
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
});

describe("the site menu", () => {
  it("says whether it is open, and which element it opens", async () => {
    render(Nav);
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    await open();
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    expect(menu()?.id).toBe(toggle().getAttribute("aria-controls"));
  });

  it("links to the five pages, and moves focus to the first when it opens", async () => {
    render(Nav);
    await open();
    const links = [...menu()!.querySelectorAll("a")];
    expect(links.map((a) => [a.getAttribute("href"), a.textContent?.trim()])).toEqual([
      ["/", "Home"],
      ["/about", "About Us"],
      ["/facility", "Our Facility"],
      ["/reserve", "Reserve Lab"],
      ["/contact", "Contact Us"],
    ]);
    expect(document.activeElement).toBe(links[0]);
    expect(menu()!.querySelector("h1, h2, h3, h4, h5, h6")).toBeNull();
  });

  it("closes on Escape wherever the focus is, and gives it back to the toggle", async () => {
    render(Nav);
    await open();
    (document.activeElement as HTMLElement).blur();
    await fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() => expect(menu()).toBeNull());
    expect(document.activeElement).toBe(toggle());
  });

  it("closes on a click beside the links, and gives the focus back", async () => {
    render(Nav);
    await open();
    await fireEvent.click(menu()!);
    await waitFor(() => expect(menu()).toBeNull());
    expect(document.activeElement).toBe(toggle());
  });

  it("leaves the focus to the new page when a link is followed", async () => {
    render(Nav);
    await open();
    const link = screen.getByRole("link", { name: "Our Facility" });
    link.addEventListener("click", (e) => e.preventDefault()); // jsdom cannot navigate
    await fireEvent.click(link);
    await waitFor(() => expect(menu()).toBeNull());
    expect(document.activeElement).not.toBe(toggle());
  });

  it("closes when another way leads to a new page, such as Back or the header's button", async () => {
    render(Nav);
    await open();
    nav.arrive();
    await waitFor(() => expect(menu()).toBeNull());
    expect(document.querySelector("main")!.hasAttribute("inert")).toBe(false);
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).not.toBe(toggle());
  });

  it("takes the page behind out of reach while open, and only then", async () => {
    render(Nav);
    const inert = () =>
      ['a[href="#main-content"]', "main", "footer"].map((tag) =>
        document.querySelector(tag)!.hasAttribute("inert"),
      );
    expect(inert()).toEqual([false, false, false]);
    await open();
    expect(inert()).toEqual([true, true, true]);
    await fireEvent.keyDown(document.body, { key: "Escape" });
    await tick();
    expect(inert()).toEqual([false, false, false]);
  });
});

it("leaves the focus alone when Escape is pressed with the menu closed", async () => {
  render(Nav);
  const behind = document.querySelector<HTMLElement>("main a")!;
  behind.focus();
  await fireEvent.keyDown(behind, { key: "Escape" });
  expect(document.activeElement).toBe(behind);
});

describe("the logo link", () => {
  // jsdom does not reflect `inert` to its attribute, so read the property Svelte sets.
  const logo = (root: Element) => root.querySelector<HTMLElement>('a[href="/"]')?.inert;

  it("is out of reach while the home page hides it", () => {
    state.page.url = new URL("https://example.com/");
    const { container } = render(Nav);
    expect(logo(container)).toBe(true);
  });

  it("is in reach on every other page", () => {
    const { container } = render(Nav);
    expect(logo(container)).toBe(false);
  });
});
