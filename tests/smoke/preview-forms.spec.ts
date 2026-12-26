import { test, expect } from "@playwright/test";

// In a preview session every link is re-prefixed with /preview, the form's
// redirect to /thank-you included, so the page has to exist there too (#87).
for (const path of ["/contact", "/reserve"]) {
  test(`sending the form on /preview${path} ends on the thank-you page`, async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([{ name: "io.prismic.preview", value: "{}", url: baseURL! }]);
    await page.route("https://static.cdn.prismic.io/**", (route) => route.abort());
    // What the action answers after a delivery; nothing is sent.
    await page.route(`**/preview${path}*`, (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ json: { type: "redirect", status: 303, location: "/thank-you" } })
        : route.fallback(),
    );
    await page.goto(`/preview${path}`, { waitUntil: "load" });
    await expect(async () => {
      await page
        .locator('form[method="POST"]')
        .first()
        .evaluate((el) => {
          const form = el as HTMLFormElement;
          form.noValidate = true;
          form.requestSubmit();
        });
      await expect(page).toHaveURL((url) => url.pathname === "/preview/thank-you", {
        timeout: 3_000,
      });
    }).toPass({ timeout: 15_000 });
    await expect(page.locator("h1")).toContainText("Thanks");
  });
}
