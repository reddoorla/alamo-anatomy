import { test, expect } from "@playwright/test";

const motion = () => ({
  scroll: getComputedStyle(document.documentElement).scrollBehavior,
  link: parseFloat(getComputedStyle(document.querySelector("footer nav a")!).transitionDuration),
});

test("motion stops for a visitor who asks for less, and only for them", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const usual = await page.evaluate(motion);
  expect(usual.scroll).toBe("smooth");
  expect(usual.link).toBeGreaterThan(0.1);

  await page.emulateMedia({ reducedMotion: "reduce" });
  const reduced = await page.evaluate(motion);
  expect(reduced.scroll).toBe("auto");
  expect(reduced.link).toBeLessThan(0.001);
});
