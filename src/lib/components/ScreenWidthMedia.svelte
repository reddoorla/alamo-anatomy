<script lang="ts">
  import { PrismicImage } from "@prismicio/svelte";
  import Img from "@zerodevx/svelte-img";
  import { onMount, tick } from "svelte";
  import { cappedWidths } from "@reddoorla/maintenance/images";
  import { backgroundLoop } from "$lib/background-loops";
  import { prefersReducedMotion } from "$lib/utils/reduced-motion";
  import BackgroundLoop from "./BackgroundLoop.svelte";

  let {
    src = "",
    field = undefined,
    altText = "background image",
    vimeoId = "",
    darken = false,
    backdrop = false,
    percentHeight = 80,
    class: passedClasses = "",
    children = undefined,
  } = $props();

  let viewportHeight: number = $state(1024);
  let viewportWidth: number = $state(768);
  let videoError: boolean = $state(false);
  let iframeElement: HTMLIFrameElement | undefined = $state();

  // Set in the browser, so a visitor who asks for less motion never starts a download. They
  // keep the still picture, which is also what everyone sees until the video plays.
  let allowMotion = $state(false);
  let playing = $state(false);
  let loop = $state<BackgroundLoop>();
  // The control appears with the first frame: a video that never plays needs none.
  let started = $state(false);
  const sources = $derived(backgroundLoop(vimeoId));
  const coverStyle = $derived(
    ((viewportHeight * percentHeight) / 100) * 16 > viewportWidth * 9
      ? `height: ${percentHeight}lvh; min-width: 100%`
      : `width: 100vw; min-height: ${percentHeight}lvh`,
  );

  $effect(() => {
    if (playing) started = true;
  });

  onMount(async () => {
    allowMotion = !prefersReducedMotion();
    await tick();
    if (iframeElement) {
      const initPlayer = () => {
        if (!window.Vimeo?.Player || !iframeElement) return;
        const player = new window.Vimeo.Player(iframeElement);

        player.on("error", () => {
          videoError = true;
        });

        player.ready().catch(() => {
          videoError = true;
        });
      };

      if (window.Vimeo?.Player) {
        initPlayer();
      } else {
        const existing = document.querySelector(
          'script[src="https://player.vimeo.com/api/player.js"]',
        );
        if (existing) {
          existing.addEventListener("load", initPlayer);
        } else {
          const script = document.createElement("script");
          script.src = "https://player.vimeo.com/api/player.js";
          script.onload = initPlayer;
          document.head.appendChild(script);
        }
      }
    }
  });
</script>

<svelte:window bind:innerHeight={viewportHeight} bind:innerWidth={viewportWidth} />

<section
  class="w-screen overflow-clip {backdrop ? 'fixed -z-10 top-0 left-0' : 'relative'}"
  style="height: {percentHeight}lvh"
>
  <div
    class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 aspect-video"
    style={coverStyle}
  >
    {#if !field && typeof src === "string" && src}
      <img
        {src}
        alt={altText}
        class="absolute bottom-0 left-0 h-full w-full object-cover {passedClasses} -z-10"
      />
    {:else if src}
      <Img
        {src}
        alt={altText}
        class="absolute bottom-0 left-0 h-full w-full object-cover {passedClasses} -z-10"
      />
    {:else if field}
      <!-- Full-bleed backdrop: genuinely 100vw, and usually the LCP element, so
           it stays eager and gets fetch priority. -->
      <PrismicImage
        {field}
        widths={cappedWidths(field)}
        sizes="100vw"
        fetchpriority="high"
        class="absolute h-full w-full object-cover -z-10 {passedClasses}"
      />
    {/if}

    {#if allowMotion && sources}
      <BackgroundLoop {sources} bind:this={loop} bind:playing />
    {:else if allowMotion && vimeoId && !videoError}
      <iframe
        bind:this={iframeElement}
        title="background video"
        src="https://player.vimeo.com/video/{vimeoId}?background=1&muted=1&loop=1&autoplay=1&dnt=1"
        class="aspect-video absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 contrast-[1.15] -z-10 border-0"
        style="width: max(100%, 1000px)"
        allow="autoplay; fullscreen"
      ></iframe>
    {/if}

    {#if darken}
      <div
        class="bg-darken-gradient pointer-events-none absolute w-full h-full top-0 left-0 -z-10"
      ></div>
    {/if}
  </div>
  {@render children?.()}

  {#if started}
    <button
      type="button"
      onclick={() => loop?.toggle()}
      aria-label={playing ? "Pause background video" : "Play background video"}
      class="absolute bottom-4 right-[4vw] z-10 size-11 flex items-center justify-center rounded-full bg-dark/80 text-light hover:bg-dark hover:text-white transition"
    >
      <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
        {#if playing}
          <rect x="2" y="1" width="3.5" height="12" />
          <rect x="8.5" y="1" width="3.5" height="12" />
        {:else}
          <path d="M3 1L13 7L3 13Z" />
        {/if}
      </svg>
    </button>
  {/if}
</section>

<style>
  .bg-darken-gradient {
    background:
      linear-gradient(0deg, rgba(0, 38, 62, 0.5) 0%, rgba(0, 38, 62, 0.5) 100%),
      linear-gradient(180deg, rgba(0, 38, 62, 0.75) -3.96%, rgba(0, 38, 62, 0) 49.92%);
  }
</style>
