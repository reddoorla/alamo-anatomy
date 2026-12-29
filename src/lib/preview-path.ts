/** The path segment every page is served under while an editor previews it. */
export const PREVIEW_PREFIX = "preview";

const PREFIXED = new RegExp(`^/${PREVIEW_PREFIX}(?=/|$)`);

/** The page's own path: `/preview/about` and `/about` are both `/about`. */
export const unprefixed = (pathname: string) => pathname.replace(PREFIXED, "") || "/";
