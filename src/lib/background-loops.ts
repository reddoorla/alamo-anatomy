const BASE = "https://media.reddoorla.com/alamo-anatomy/loops/2026-12-24";

// Prismic still names each background video by its Vimeo id. These are the ids whose clip has
// been cut to a short silent loop on our own storage. An id that is not here plays from Vimeo.
const LOOPS: Record<string, string> = {
  "1176738170": "home-loop",
  "1191294127": "about-loop",
  "1191301158": "facility-loop",
};

export type LoopSource = { src: string; type: string; media?: string };

/** The files for a Vimeo id's loop, in the order a browser should try them. */
export function backgroundLoop(vimeoId: string): LoopSource[] | undefined {
  const name = LOOPS[vimeoId.trim()];
  if (!name) return undefined;
  return [
    { src: `${BASE}/${name}-phone-720.mp4`, type: "video/mp4", media: "(max-width: 767px)" },
    { src: `${BASE}/${name}-1080.webm`, type: "video/webm" },
    { src: `${BASE}/${name}-1080.mp4`, type: "video/mp4" },
  ];
}
