export const SITE_NAME = "Alamo Anatomy Training Institute";

/** The browser and search title: "About — Alamo Anatomy Training Institute", as on
 *  /thank-you and the error page. The home page's own title is the site's name, alone. */
export function pageTitle(title: string | null | undefined): string {
  const own = title?.trim();
  return !own || own === SITE_NAME ? SITE_NAME : `${own} — ${SITE_NAME}`;
}
