/** Whether the visitor's system asks for less motion. Read when it is needed, so a change of
 *  the setting counts from the next movement on. False where there is no window to ask. */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}
