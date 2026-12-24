import type { RichTextField } from "@prismicio/client";

/** Editors break a page title over two lines by adding a second "heading 1" block, which
 *  gives the page two titles. This joins neighbouring ones into one, with a line break
 *  between them, so it looks the same and reads as one heading. */
export function joinHeadings(field: RichTextField | null | undefined): RichTextField {
  const joined: RichTextField[number][] = [];
  for (const block of field ?? []) {
    const last = joined.at(-1);
    if (block.type === "heading1" && last?.type === "heading1") {
      const offset = last.text.length + 1;
      const spans = block.spans.map((span) => ({
        ...span,
        start: span.start + offset,
        end: span.end + offset,
      }));
      joined[joined.length - 1] = {
        ...last,
        text: `${last.text}\n${block.text}`,
        spans: [...last.spans, ...spans],
      };
    } else {
      joined.push(block);
    }
  }
  return joined as RichTextField;
}
