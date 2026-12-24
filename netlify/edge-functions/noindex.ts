// Keeps two sets of duplicate pages out of search engines:
//   - every page on a *.netlify.app host, which duplicates the site's own domain;
//   - /preview/* and /slice-simulator on any host, which are for editors.
//
// It reads the host of each request, not the build's URL. Prerendered pages are baked once
// and served on every host, so a <meta> tag written at build time would follow them onto the
// real domain until the next build. Here the header is absent from the domain's first request.
//
// robots.txt stays open on purpose: a crawler that may not fetch a page never sees its noindex.
type EdgeContext = { next: () => Promise<Response> };

const EDITOR_PATH = /^\/(preview|slice-simulator)(\/|$)/;

export function isNoindex(url: URL): boolean {
  return url.hostname.endsWith(".netlify.app") || EDITOR_PATH.test(url.pathname);
}

export default async function noindex(
  request: Request,
  context: EdgeContext,
): Promise<Response | undefined> {
  if (!isNoindex(new URL(request.url))) return undefined;
  const response = await context.next();
  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", "noindex");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export const config = {
  path: "/*",
  excludedPath: ["/_app/*", "/favicon.png", "/favicon.svg"],
};
