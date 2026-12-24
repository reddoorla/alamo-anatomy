import { test, expect, type Page } from "@playwright/test";

// What needs a real browser: where taps land, what is visible, and scrolling. The rest is in
// `src/lib/components/LandscapeModal.test.ts`.

const LANDSCAPE = { width: 844, height: 390 };
const PORTRAIT = { width: 390, height: 844 };

test.use({ viewport: LANDSCAPE, isMobile: true, hasTouch: true });

const dialog = (page: Page) => page.locator('[aria-labelledby="landscape-heading"]');
const close = (page: Page) => dialog(page).locator("button");

// Close takes the focus as the dialog starts to appear, so the first tap lands mid-fade. Svelte then
// cuts the closing fade short, which is when a second tap could slip past it.
for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`a double tap on Close does not reach the page (motion: ${reducedMotion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto("/contact");
    await expect(close(page)).toBeFocused();
    await page.evaluate(() => {
      document.querySelector("main")!.addEventListener("click", () => {
        document.documentElement.dataset.tapFellThrough = "";
      });
    });
    const box = (await close(page).boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    // Over the header, which shares its z-index.
    expect(
      await page.evaluate(() => !!document.elementFromPoint(422, 32)?.closest('[role="dialog"]')),
    ).toBe(true);
    await page.touchscreen.tap(x, y);
    await page.waitForTimeout(200);
    await page.touchscreen.tap(x, y);
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveAttribute("data-tap-fell-through");

    // The page takes taps again once the dialog is gone; also proves the listener works.
    await page.touchscreen.tap(x, y);
    await expect(page.locator("html")).toHaveAttribute("data-tap-fell-through");
  });
}

test("focus goes to the main content when nothing had it, without a ring or a scroll", async ({
  page,
}) => {
  await page.goto("/contact");
  await expect(close(page)).toBeFocused();
  await page.evaluate(() => window.scrollTo({ top: 1200, behavior: "instant" }));
  await close(page).tap();
  await expect(dialog(page)).toHaveCount(0);
  const main = page.locator("#main-content");
  await expect(main).toBeFocused();
  await expect(main).toHaveCSS("outline-style", "none");
  // A scroll set off by the focus would be smooth, so give it time to show.
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.scrollY)).toBe(1200);
});

test("a click on the page's text does not move the focus, before or after the dialog", async ({
  page,
}) => {
  const main = page.locator("#main-content");
  await page.setViewportSize(PORTRAIT);
  await page.goto("/contact");
  await page.locator("h1").click();
  await expect(main).not.toBeFocused();

  await page.setViewportSize(LANDSCAPE);
  await close(page).tap();
  await expect(main).toBeFocused();
  await page.locator("form input:visible").first().focus();
  await page.locator("h1").click();
  await expect(main).not.toBeFocused();
});

test("Tab goes back to Close after a tap on the dialog's background", async ({ page }) => {
  await page.goto("/contact");
  await expect(close(page)).toBeFocused();
  await page.touchscreen.tap(60, 340);
  await expect(close(page)).not.toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close(page)).toBeFocused();
});

test("focus goes to the main content when the control that had it is hidden sideways", async ({
  page,
}) => {
  await page.setViewportSize(PORTRAIT);
  await page.goto("/contact");
  const field = page.locator("form input:visible").first();
  await field.focus();
  await page.setViewportSize(LANDSCAPE);
  await expect(close(page)).toBeFocused();
  await field.evaluate((el) => (el.style.display = "none"));
  await close(page).tap();
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator("#main-content")).toBeFocused();
});

test("closing gives the focus back without scrolling the page", async ({ page }) => {
  await page.setViewportSize(PORTRAIT);
  await page.goto("/contact");
  const field = page.locator("form input:visible").first();
  await field.focus();
  await page.setViewportSize(LANDSCAPE);
  await expect(close(page)).toBeFocused();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await close(page).tap();
  await expect(dialog(page)).toHaveCount(0);
  await expect(field).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("Escape closes only the dialog when the menu is open behind it", async ({ page }) => {
  await page.setViewportSize(PORTRAIT);
  await page.goto("/contact");
  await page.getByRole("button", { name: "Toggle menu" }).tap();
  const home = page.locator("#site-menu a").first();
  await expect(home).toBeFocused();

  await page.setViewportSize(LANDSCAPE);
  await expect(close(page)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(home).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator("#site-menu")).toHaveCount(0);
});

test("turning back while it fades keeps the focus, and still gives it back", async ({ page }) => {
  // Stretch the closing (Svelte makes what is leaving inert), so the turn lands during it.
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      const stretch = (this as HTMLElement).inert && typeof options === "object";
      return animate.call(this, keyframes, stretch ? { ...options, duration: 2000 } : options);
    };
  });
  await page.setViewportSize(PORTRAIT);
  await page.goto("/contact");
  const field = page.locator("form input:visible").first();
  await field.focus();
  await page.setViewportSize(LANDSCAPE);
  await expect(close(page)).toBeFocused();
  await page.setViewportSize(PORTRAIT);
  await expect(dialog(page)).toHaveJSProperty("inert", true);
  await page.setViewportSize(LANDSCAPE);
  await expect(close(page)).toBeFocused();
  await close(page).tap();
  await expect(dialog(page)).toHaveCount(0);
  await expect(field).toBeFocused();
});
