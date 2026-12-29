<script lang="ts">
  import { onMount } from "svelte";
  import { fade } from "svelte/transition";
  import { afterNavigate } from "$app/navigation";
  import DefaultButton from "./DefaultButton.svelte";

  const DISMISSED_KEY = "landscape-dialog-dismissed";

  let showLandscapeModal = $state(false);
  let isTouchDevice = $state(false);
  let dismissed = false;
  let focusedBefore: Element | null = null;
  let dialogEl = $state<HTMLElement>();

  // Storage throws where a browser blocks it; the dismissal then lasts until a full page load.
  function wasDismissed() {
    try {
      return sessionStorage.getItem(DISMISSED_KEY) === "1";
    } catch {
      return false;
    }
  }

  function dismiss() {
    dismissed = true;
    showLandscapeModal = false;
    try {
      sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // see wasDismissed
    }
  }

  function checkOrientation() {
    const isLandscape = window.innerWidth > window.innerHeight;
    const isSmallScreen = window.innerWidth < 1024;
    const show = isTouchDevice && isLandscape && isSmallScreen && !dismissed;
    if (show && !dialogEl) focusedBefore = document.activeElement;
    showLandscapeModal = show;
  }

  // The close button is the dialog's only control: it takes focus on open, and Tab stays on it.
  // Turned back mid-fade, Svelte revives this same dialog, and its intro starts again.
  const focusClose = () => dialogEl?.querySelector("button")?.focus();

  // SvelteKit moves the focus to <body> when a page changes; with the dialog still open it goes back
  // to Close, and on closing to the new page's <main>: where the visitor was is gone. The first load
  // ("enter") changes no page, and the visitor may already be in a field.
  afterNavigate(({ type }) => {
    if (type === "enter") return;
    focusedBefore = null;
    if (showLandscapeModal) focusClose();
  });

  // The next Tab, or a screen reader, carries on from <main>, as SvelteKit does after a page change.
  // The attribute must not outlive the call: with it, a click on any text in the page would focus
  // <main>, and the next Tab would jump back to the top.
  function focusMain() {
    const main = document.getElementById("main-content");
    if (!main) return;
    main.tabIndex = -1;
    main.focus({ preventScroll: true, focusVisible: false });
    main.removeAttribute("tabindex");
  }

  // To where the visitor was: a half-filled form field, say.
  function returnFocus(dialog: HTMLElement) {
    return () => {
      // The dialog leaves after its fade; by then the visitor may have chosen another field.
      const now = document.activeElement;
      if (now && now !== document.body && !dialog.contains(now)) return;
      if (focusedBefore instanceof HTMLElement) focusedBefore.focus({ preventScroll: true });
      // Nothing had it, or what did is gone or hidden and does not take it.
      if (document.activeElement === document.body) focusMain();
    };
  }

  const holdLayer = (_: Element) => ({ duration: 400 });

  // Caught on the way down, so one Escape does not also close the menu behind (Nav.svelte).
  function onkeydowncapture(event: KeyboardEvent) {
    if (!showLandscapeModal) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      dismiss();
    }
    if (event.key === "Tab") {
      event.preventDefault();
      focusClose(); // a tap on the black background takes the focus off it
    }
  }

  onMount(() => {
    isTouchDevice = navigator.maxTouchPoints > 0;
    dismissed = wasDismissed();
    if (isTouchDevice) {
      checkOrientation();
      window.addEventListener("resize", checkOrientation);
      return () => window.removeEventListener("resize", checkOrientation);
    }
  });
</script>

<svelte:window {onkeydowncapture} />

{#if showLandscapeModal}
  <!-- Svelte makes the dialog inert while it fades, so the second tap of a double tap would land
       on the page. This layer takes it. The empty span keeps it up for 400ms even when the fade is
       cut short (on the layer itself, the transition would make that inert too). -->
  <div class="fixed inset-0 z-50">
    <span out:holdLayer></span>
    <div
      bind:this={dialogEl}
      {@attach returnFocus}
      transition:fade
      onintrostart={focusClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="landscape-heading"
      class="w-screen h-screen fixed bg-black flex flex-col gap-8 justify-center items-center top-0 left-0 z-50"
    >
      <h3 id="landscape-heading" class="text-white">Please Switch to Portrait Mode</h3>
      <DefaultButton onclick={dismiss} class="min-h-11 min-w-28">Close</DefaultButton>
    </div>
  </div>
{/if}
