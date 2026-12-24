<script lang="ts">
  import typeLight from "$lib/assets/images/logos/typeLight.svg";

  import { fade } from "svelte/transition";
  import { afterNavigate } from "$app/navigation";
  import { page } from "$app/state";
  import ContentWidth from "./ContentWidth.svelte";
  import DefaultButton from "./DefaultButton.svelte";

  let menuOpen = $state(false);
  let toggle: HTMLButtonElement;
  let scrollY = $state(0);
  const isHome = $derived(page.url.pathname === "/" || page.url.pathname === "/preview");
  const showLogo = $derived(
    !isHome || (typeof window !== "undefined" && scrollY > window.innerHeight * 0.6 - 64),
  );

  $effect(() => {
    if (typeof document !== "undefined") {
      document.body.style.overflow = menuOpen ? "hidden" : "";
      // The open menu covers the page, so the page behind it leaves the Tab order.
      for (const el of document.querySelectorAll('a[href="#main-content"], main, footer')) {
        el.toggleAttribute("inert", menuOpen);
      }
    }
  });

  // The header's own links and the browser's Back leave the page without a click in the menu.
  afterNavigate(() => {
    menuOpen = false;
  });

  function closeMenu() {
    menuOpen = false;
    toggle.focus();
  }

  function onMenuClick(event: MouseEvent) {
    // A link moves to its page, which takes the focus; a click beside the links only closes.
    if ((event.target as Element).closest("a")) menuOpen = false;
    else closeMenu();
  }

  function onkeydown(event: KeyboardEvent) {
    if (menuOpen && event.key === "Escape") closeMenu();
  }

  const links = [
    { href: "/", label: "Home" },
    { href: "/about", label: "About Us" },
    { href: "/facility", label: "Our Facility" },
    { href: "/reserve", label: "Reserve Lab" },
    { href: "/contact", label: "Contact Us" },
  ];
</script>

<svelte:window bind:scrollY {onkeydown} />

<nav aria-label="Header" class="fixed top-0 left-0 w-full z-50 h-16 bg-dark/80 backdrop-blur-lg">
  <ContentWidth class="flex items-center h-full justify-between">
    <a
      href="/"
      inert={!showLogo}
      class="transition-opacity duration-300 {showLogo
        ? 'opacity-100'
        : 'opacity-0 pointer-events-none'}"
    >
      <img src={typeLight} alt="AATI" class="h-8 w-auto" />
    </a>

    <div class="h-full flex items-center relative gap-4">
      <DefaultButton href="/contact">Contact Us</DefaultButton>
      <button
        bind:this={toggle}
        onclick={() => (menuOpen = !menuOpen)}
        class="px-3 py-3.5 -mx-3 -my-3.5 text-light hover:text-white transition duration-400 text-2xl flex items-center justify-center"
        aria-label="Toggle menu"
        aria-expanded={menuOpen}
        aria-controls="site-menu"
      >
        <svg
          width="20"
          height="16"
          viewBox="0 0 20 16"
          fill="currentColor"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect width="20" height="2" rx="1" />
          <rect y="7" width="20" height="2" rx="1" />
          <rect y="14" width="20" height="2" rx="1" />
        </svg>
      </button>
    </div>
  </ContentWidth>
</nav>

{#if menuOpen}
  <!-- The click only adds "close" to a click beside the links; Escape and the toggle do it by keyboard. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <nav
    id="site-menu"
    aria-label="Main"
    {@attach (menu) => menu.querySelector("a")?.focus()}
    class="fixed inset-0 z-40 bg-dark/90 backdrop-blur-lg flex flex-col items-center justify-center-safe overflow-y-auto no-scrollbar gap-8 [@media(max-height:480px)]:gap-4 [@media(max-height:480px)]:pt-16 text-white text-2xl"
    onclick={onMenuClick}
    transition:fade
  >
    {#each links as { href, label } (href)}
      <a {href} class="hover:opacity-70 transition">
        <span class="block text-2xl leading-[1.45em]">{label}</span>
      </a>
    {/each}
  </nav>
{/if}
