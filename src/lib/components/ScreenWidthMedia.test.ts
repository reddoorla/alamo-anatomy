import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/svelte";
import { tick } from "svelte";
import ScreenWidthMedia from "./ScreenWidthMedia.svelte";

const HOME = "1176738170";
let reduce = false;
let scrollTo: (inView: boolean) => Promise<void>;
let paused = true;
const play = vi.fn(function (this: HTMLVideoElement) {
  paused = false;
  this.dispatchEvent(new Event("playing"));
  return Promise.resolve();
});
const pause = vi.fn(function (this: HTMLVideoElement) {
  paused = true;
  this.dispatchEvent(new Event("pause"));
});

beforeEach(() => {
  reduce = false;
  paused = true;
  Object.defineProperty(HTMLMediaElement.prototype, "paused", {
    get: () => paused,
    configurable: true,
  });
  window.matchMedia = (() => ({ matches: reduce })) as unknown as typeof window.matchMedia;
  HTMLMediaElement.prototype.play = play as never;
  HTMLMediaElement.prototype.pause = pause as never;
  globalThis.IntersectionObserver = class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      scrollTo = async (isIntersecting) => {
        callback([{ isIntersecting }]);
        await tick();
      };
    }
    observe() {}
    disconnect() {}
  } as never;
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  document.head.innerHTML = "";
});

async function show(vimeoId: string) {
  const { container } = render(ScreenWidthMedia, { vimeoId, src: "/still.jpg" });
  await tick();
  await tick();
  return container;
}
const control = () => screen.queryByRole("button", { name: /background video/ });

describe("the background video", () => {
  it("plays our own loop, the phone's file first, and never Vimeo's", async () => {
    const container = await show(HOME);
    const sources = [...container.querySelectorAll("source")];
    expect(sources.map((s) => [s.src.split("/").pop(), s.media])).toEqual([
      ["home-loop-phone-720.mp4", "(max-width: 767px)"],
      ["home-loop-1080.webm", ""],
      ["home-loop-1080.mp4", ""],
    ]);
    expect(sources.every((s) => s.src.startsWith("https://media.reddoorla.com/"))).toBe(true);
    expect(container.querySelector("iframe")).toBeNull();
    expect(document.querySelector('script[src*="vimeo"]')).toBeNull();
  });

  it("downloads nothing until it is on screen, and rests when it leaves", async () => {
    const container = await show(HOME);
    const video = container.querySelector("video")!;
    // Browsers refuse to start a background video that is not silent and inline.
    expect(video).toMatchObject({ preload: "none", muted: true, loop: true });
    expect(video.hasAttribute("playsinline")).toBe(true);
    expect(play).not.toHaveBeenCalled();
    await scrollTo(true);
    expect(play).toHaveBeenCalledTimes(1);
    pause.mockClear();
    await scrollTo(false);
    expect(pause).toHaveBeenCalled();
  });

  it("stops on the visitor's word, and stays stopped when they scroll back", async () => {
    await show(HOME);
    expect(control()).toBeNull();
    await scrollTo(true);
    await fireEvent.click(control()!);
    expect(control()?.getAttribute("aria-label")).toBe("Play background video");
    play.mockClear();
    await scrollTo(false);
    await scrollTo(true);
    expect(play).not.toHaveBeenCalled();
    await fireEvent.click(control()!);
    expect(play).toHaveBeenCalledTimes(1);
    expect(control()?.getAttribute("aria-label")).toBe("Pause background video");
  });

  it("plays again on request after the browser itself stopped it", async () => {
    const container = await show(HOME);
    await scrollTo(true);
    container.querySelector("video")!.pause();
    await tick();
    play.mockClear();
    await fireEvent.click(control()!);
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("offers no control for a video that never plays", async () => {
    play.mockImplementationOnce(() => Promise.reject(new Error("not found")));
    await show(HOME);
    await scrollTo(true);
    expect(control()).toBeNull();
  });

  it("falls back to Vimeo for a clip we have not cut", async () => {
    const container = await show("999");
    expect(container.querySelector("video")).toBeNull();
    expect(container.querySelector("iframe")?.src).toContain("player.vimeo.com/video/999");
    // Its script reports a clip that fails, which brings the still picture back.
    expect(
      document.querySelector('script[src="https://player.vimeo.com/api/player.js"]'),
    ).not.toBeNull();
  });

  it.each([HOME, "999"])("is not there at all for reduced motion (%s)", async (id) => {
    reduce = true;
    const container = await show(id);
    expect(container.querySelector("video, iframe, script")).toBeNull();
    expect(document.querySelector('script[src*="vimeo"]')).toBeNull();
    expect(container.querySelector("img")).not.toBeNull();
    expect(control()).toBeNull();
  });
});
