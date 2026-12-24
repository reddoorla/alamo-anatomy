import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup, fireEvent, waitFor } from "@testing-library/svelte";
import { tick } from "svelte";
import LandscapeModal from "./LandscapeModal.svelte";

const dialog = () => screen.queryByRole("dialog", { name: "Please Switch to Portrait Mode" });

async function turn(width: number, height: number) {
  Object.assign(window, { innerWidth: width, innerHeight: height });
  window.dispatchEvent(new Event("resize"));
  await tick();
}

function touch(points: number) {
  Object.defineProperty(navigator, "maxTouchPoints", { value: points, configurable: true });
}

beforeEach(() => {
  // jsdom has no Web Animations, which Svelte's fade uses; finish each at once.
  Element.prototype.animate = () => {
    const animation = { cancel() {}, currentTime: 0, onfinish: null as null | (() => void) };
    queueMicrotask(() => animation.onfinish?.());
    return animation as unknown as Animation;
  };
  sessionStorage.clear();
  touch(5);
  Object.assign(window, { innerWidth: 844, innerHeight: 390 });
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
});

describe("the landscape dialog", () => {
  it("still shows on a phone held sideways, with its words", async () => {
    render(LandscapeModal);
    await tick();
    expect(dialog()).not.toBeNull();
  });

  it("does not show in portrait, on a wide screen or without touch", async () => {
    render(LandscapeModal);
    await turn(390, 844);
    await waitFor(() => expect(dialog()).toBeNull());
    await turn(1280, 800);
    expect(dialog()).toBeNull();
    cleanup();
    touch(0);
    await turn(844, 390);
    render(LandscapeModal);
    await tick();
    expect(dialog()).toBeNull();
  });

  it("closes from its visible button, which has the focus", async () => {
    render(LandscapeModal);
    await tick();
    const close = screen.getByRole("button", { name: "Close" });
    expect(document.activeElement).toBe(close);
    await fireEvent.click(close);
    await waitFor(() => expect(dialog()).toBeNull());
  });

  it("closes on Escape and gives the focus back", async () => {
    const field = document.body.appendChild(document.createElement("input"));
    field.focus();
    render(LandscapeModal);
    await tick();
    expect(document.activeElement).not.toBe(field);
    await fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await waitFor(() => expect(dialog()).toBeNull());
    expect(document.activeElement).toBe(field);
  });

  it("keeps Tab on the button while it is open, and leaves Tab alone once closed", async () => {
    render(LandscapeModal);
    await tick();
    // fireEvent resolves to false when the event was cancelled.
    expect(await fireEvent.keyDown(document.activeElement!, { key: "Tab" })).toBe(false);
    await fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await waitFor(() => expect(dialog()).toBeNull());
    expect(await fireEvent.keyDown(document.body, { key: "Tab" })).toBe(true);
  });

  it("stays closed when the phone is turned again, and on the next page load", async () => {
    render(LandscapeModal);
    await tick();
    await fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(dialog()).toBeNull());
    await turn(390, 844);
    await turn(844, 390);
    expect(dialog()).toBeNull();
    cleanup();
    render(LandscapeModal);
    await tick();
    expect(dialog()).toBeNull();
  });

  it("comes back for a new visit, and after a turn that did not dismiss it", async () => {
    render(LandscapeModal);
    await turn(390, 844);
    await waitFor(() => expect(dialog()).toBeNull());
    await turn(844, 390);
    expect(dialog()).not.toBeNull();
  });
});
