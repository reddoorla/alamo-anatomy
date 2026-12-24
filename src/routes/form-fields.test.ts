import { describe, it, expect, afterEach, vi } from "vitest";
vi.mock("$app/env/public", () => ({ PUBLIC_TURNSTILE_SITE_KEY: undefined }));
vi.mock("$app/env/private", () => ({ FORMS_INGEST_URL: undefined, FORMS_INGEST_TOKEN: undefined }));
import { render, screen, cleanup } from "@testing-library/svelte";
import Contact from "./[[preview=preview]]/contact/+page.svelte";
import Reserve from "./[[preview=preview]]/reserve/+page.svelte";
import { actions as contactActions } from "./[[preview=preview]]/contact/+page.server";
import { actions as reserveActions } from "./[[preview=preview]]/reserve/+page.server";

afterEach(cleanup);

const text = { s1_heading: [], s1_subheading: [], s2_body: [], s2_info: [] };
const props = { data: { page: { data: text }, formTs: 0 } } as never;
const show = (page: "contact" | "reserve") =>
  page === "contact" ? render(Contact, props) : render(Reserve, props);

type Control = HTMLInputElement | HTMLTextAreaElement;
const visibleControls = (root: Element) =>
  [...root.querySelectorAll<Control>("input, textarea")].filter(
    (el) => el.type !== "hidden" && el.name !== "bot-field",
  );
/** The words of a control's label, without the ones hidden from screen readers. */
function labelText(control: Control) {
  const label = control.labels?.[0]?.cloneNode(true) as HTMLElement | undefined;
  label?.querySelectorAll('[aria-hidden="true"], textarea').forEach((el) => el.remove());
  return label?.textContent?.trim() ?? "";
}

describe.each([
  ["contact", 5],
  // 25 fields and 5 catering checkboxes.
  ["reserve", 30],
] as const)("/%s", (page, count) => {
  it("gives every control a visible label, and none that vanishes on typing", () => {
    const { container } = show(page);
    const controls = visibleControls(container);
    expect(controls).toHaveLength(count);
    for (const control of controls) {
      expect(labelText(control), control.outerHTML).not.toBe("");
      expect(control.placeholder ?? "").toBe("");
      expect(control.hasAttribute("aria-label")).toBe(false);
    }
  });

  it("marks each required field with a star, and only those", () => {
    const { container } = show(page);
    for (const control of visibleControls(container)) {
      const star = control.labels![0].textContent!.includes("*");
      expect(star, control.outerHTML).toBe(control.required);
    }
  });
});

it("names both date fields on the input a visitor uses", () => {
  show("reserve");
  for (const name of ["Preferred Start Date", "Preferred End Date"]) {
    const input = screen.getByRole<HTMLInputElement>("textbox", { name });
    expect(input.type).toBe("text");
    expect(input.required).toBe(true);
  }
});

it.each([
  ["contact", { first_name: "given-name", last_name: "family-name", email: "email", phone: "tel" }],
  [
    "reserve",
    {
      main_contact_name: "name",
      requestor_company: "organization",
      requestor_email: "email",
      requestor_phone: "tel",
      ap_contact_name: "billing name",
      ap_contact_phone: "billing tel",
      ap_contact_email: "billing email",
      billing_street: "billing address-line1",
      billing_city: "billing address-level2",
      billing_state: "billing address-level1",
      billing_zip: "billing postal-code",
    },
  ],
] as const)("/%s tells the browser what to fill in", (page, tokens) => {
  const { container } = show(page);
  const found = [...container.querySelectorAll<HTMLInputElement>("input[autocomplete]")]
    .filter((input) => input.name in tokens)
    .map((input) => [input.name, input.getAttribute("autocomplete")]);
  expect(Object.fromEntries(found)).toEqual(tokens);
});

it.each([
  ["contact", contactActions],
  ["reserve", reserveActions],
])("/%s names the phone when the form cannot be sent", async (page, actions) => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const body = new FormData();
  body.set("ts", String(Date.now() - 60_000));
  for (const name of ["email", "requestor_email"]) body.set(name, "a@example.com");
  const url = new URL(`https://example.com/${page}`);
  const request = new Request(url, { method: "POST", body });
  const result = await actions.default({ request, url, fetch } as never);
  expect(result).toMatchObject({ data: { error: expect.stringContaining("(210) 488-4001") } });
});
