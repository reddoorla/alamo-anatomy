import { describe, it, expect, afterEach, vi } from "vitest";
vi.mock("$app/env/public", () => ({ PUBLIC_TURNSTILE_SITE_KEY: undefined }));
const ingest = vi.hoisted((): { FORMS_INGEST_URL?: string; FORMS_INGEST_TOKEN?: string } => ({
  FORMS_INGEST_URL: undefined,
  FORMS_INGEST_TOKEN: undefined,
}));
vi.mock("$app/env/private", () => ({
  get FORMS_INGEST_URL() {
    return ingest.FORMS_INGEST_URL;
  },
  get FORMS_INGEST_TOKEN() {
    return ingest.FORMS_INGEST_TOKEN;
  },
}));
import { render, screen, cleanup } from "@testing-library/svelte";
import Contact from "./[[preview=preview]]/contact/+page.svelte";
import Reserve from "./[[preview=preview]]/reserve/+page.svelte";
import { actions as contactActions } from "./[[preview=preview]]/contact/+page.server";
import { actions as reserveActions } from "./[[preview=preview]]/reserve/+page.server";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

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
      expect(control.labels![0].querySelector(".sr-only:not(input)")).toBeNull();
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

async function submit(actions: typeof contactActions, page: string) {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const body = new FormData();
  body.set("ts", String(Date.now() - 60_000));
  for (const name of ["email", "requestor_email"]) body.set(name, "a@example.com");
  const url = new URL(`https://example.com/${page}`);
  const request = new Request(url, { method: "POST", body });
  const refused = async () => new Response("{}", { status: 500 });
  return actions.default({ request, url, fetch: refused } as never);
}

// The names the form handlers read, with the type that brings up the right phone keyboard.
it.each([
  [
    "contact",
    {
      first_name: "text",
      last_name: "text",
      email: "email",
      phone: "tel",
      message: "textarea",
    },
  ],
  [
    "reserve",
    {
      preferred_start_date: "text",
      preferred_end_date: "text",
      number_of_stations: "number",
      time_slots: "text",
      estimated_attendees: "number",
      event_description: "textarea",
      c_arm_needed: "text",
      drills_needed: "text",
      arthroscope_needed: "text",
      tissue_type: "text",
      procedure_description: "textarea",
      catering: "checkbox",
      additional_catering_info: "textarea",
      diet_accommodations: "textarea",
      main_contact_name: "text",
      requestor_company: "text",
      requestor_email: "email",
      requestor_phone: "tel",
      day_of_contact: "text",
      ap_contact_name: "text",
      ap_contact_phone: "tel",
      ap_contact_email: "email",
      billing_street: "text",
      billing_city: "text",
      billing_state: "text",
      billing_zip: "text",
    },
  ],
] as const)("/%s sends every field under its own name and type", (page, fields) => {
  const { container } = show(page);
  const named = [...container.querySelectorAll<Control>("form [name]")].filter(
    (el) => !["ts", "bot-field"].includes(el.name),
  );
  // flatpickr hides the original date inputs behind its own.
  const types = named.map((el) => [el.name, el.type === "hidden" ? "text" : el.type]);
  expect(Object.fromEntries(types)).toEqual(fields);
});

it("keeps a phone's date fields in the page's Tab order, labelled and required", () => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue("iPhone");
  const { container } = show("reserve");
  const dates = [...container.querySelectorAll<HTMLInputElement>('input[type="date"]')];
  expect(dates.map(labelText)).toEqual(["Preferred Start Date", "Preferred End Date"]);
  for (const date of dates) {
    expect(date.hasAttribute("tabindex")).toBe(false);
    expect(date.required).toBe(true);
  }
});

describe.each([
  ["contact", contactActions],
  ["reserve", reserveActions],
])("/%s names the phone", (page, actions) => {
  it.each([
    ["when the site is not set up to send", undefined, /unavailable.*\(210\) 488-4001/],
    [
      "when the message does not get through",
      "https://ingest.example.com",
      /wrong.*\(210\) 488-4001/,
    ],
  ])("%s", async (_when, ingestUrl, words) => {
    Object.assign(ingest, { FORMS_INGEST_URL: ingestUrl, FORMS_INGEST_TOKEN: ingestUrl && "t" });
    const result = await submit(actions as typeof contactActions, page);
    expect(result).toMatchObject({ data: { error: expect.stringMatching(words) } });
  });
});
