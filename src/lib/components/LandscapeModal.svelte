<script lang="ts">
  import { onMount } from "svelte";
  import { fade } from "svelte/transition";
  import DefaultButton from "./DefaultButton.svelte";

  const DISMISSED_KEY = "landscape-dialog-dismissed";

  let showLandscapeModal = $state(false);
  let isTouchDevice = $state(false);
  let dismissed = false;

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
    showLandscapeModal = isTouchDevice && isLandscape && isSmallScreen && !dismissed;
  }

  // The close button is the dialog's only control: it takes focus on open, Tab stays on it,
  // and focus returns to where the visitor was (a half-filled form field, say) on close.
  function holdFocus(dialog: HTMLElement) {
    const before = document.activeElement;
    dialog.querySelector("button")?.focus();
    return () => {
      // The dialog leaves after its fade; by then the visitor may have chosen another field.
      const now = document.activeElement;
      if (now && now !== document.body && !dialog.contains(now)) return;
      if (before instanceof HTMLElement && before.isConnected) before.focus();
    };
  }

  function onkeydown(event: KeyboardEvent) {
    if (!showLandscapeModal) return;
    if (event.key === "Escape") dismiss();
    if (event.key === "Tab") event.preventDefault();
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

<svelte:window {onkeydown} />

{#if showLandscapeModal}
  <div
    {@attach holdFocus}
    transition:fade
    role="dialog"
    aria-modal="true"
    aria-labelledby="landscape-heading"
    class="w-screen h-screen fixed bg-black flex flex-col gap-8 justify-center items-center top-0 left-0 z-50"
  >
    <h3 id="landscape-heading" class="text-white">Please Switch to Portrait Mode</h3>
    <DefaultButton onclick={dismiss} class="min-h-11 min-w-28">Close</DefaultButton>
  </div>
{/if}
