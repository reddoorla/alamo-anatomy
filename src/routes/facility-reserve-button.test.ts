import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/svelte";
import Facility from "./[[preview=preview]]/facility/+page.svelte";

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
});
afterEach(cleanup);

function renderWithButton(s4_button: unknown) {
  const text = { s1_heading: [], s3_body: [], s4_heading: [], s5_body: [], s5_info: [] };
  const page = { data: { ...text, s3_images: [], s4_boxes: [], s4_button } };
  render(Facility, { data: { page } } as never);
}

describe('the "Reserve Lab Space" button on /facility', () => {
  it("is a link to the reserve form while Prismic holds only its label", () => {
    renderWithButton({ link_type: "Any", text: "Reserve Lab Space" });
    const link = screen.getByRole("link", { name: "Reserve Lab Space" });
    expect(link.getAttribute("href")).toBe("/reserve");
    expect(screen.queryByRole("button", { name: "Reserve Lab Space" })).toBeNull();
  });

  it("follows the link an editor sets", () => {
    renderWithButton({ link_type: "Web", url: "/contact", text: "Reserve Lab Space" });
    const link = screen.getByRole("link", { name: "Reserve Lab Space" });
    expect(link.getAttribute("href")).toBe("/contact");
  });

  it("renders nothing without a label", () => {
    renderWithButton({ link_type: "Any" });
    expect(screen.queryByRole("link", { name: "Reserve Lab Space" })).toBeNull();
  });
});
