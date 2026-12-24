import { describe, it, expect } from "vitest";
import type { RichTextField } from "@prismicio/client";
import { joinHeadings } from "./join-headings";

const field = (...blocks: [string, string, object[]?][]) =>
  blocks.map(([type, text, spans = []]) => ({ type, text, spans })) as unknown as RichTextField;

describe("joinHeadings", () => {
  it("joins neighbouring h1 blocks and moves the later spans along", () => {
    const joined = joinHeadings(
      field(["heading1", "One"], ["heading1", "Two", [{ type: "strong", start: 0, end: 3 }]]),
    );
    expect(joined).toEqual(field(["heading1", "One\nTwo", [{ type: "strong", start: 4, end: 7 }]]));
  });

  it("leaves everything else as it was", () => {
    const mixed = field(
      ["heading1", "One"],
      ["paragraph", "text"],
      ["heading2", "a"],
      ["heading2", "b"],
    );
    expect(joinHeadings(mixed)).toEqual(mixed);
    for (const empty of [[], null, undefined]) {
      expect(joinHeadings(empty as RichTextField)).toEqual([]);
    }
  });
});
