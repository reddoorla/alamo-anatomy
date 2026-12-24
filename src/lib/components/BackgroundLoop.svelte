<script lang="ts">
  import type { LoopSource } from "$lib/background-loops";

  interface Props {
    sources: LoopSource[];
    /** Whether the video plays, for the control. */
    playing: boolean;
  }

  let { sources, playing = $bindable() }: Props = $props();
  let video: HTMLVideoElement;
  // The visitor stopped it, which scrolling back must not undo.
  let stopped = false;

  // Refused when the phone saves power, say; the picture beneath stays.
  const play = () => video.play().catch(() => {});

  export function toggle() {
    stopped = !video.paused;
    if (stopped) video.pause();
    else play();
  }

  // Nothing downloads until the band is on screen, and it stops when it leaves.
  function watchView(video: HTMLVideoElement) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.at(-1)?.isIntersecting) video.pause();
      else if (!stopped) play();
    });
    observer.observe(video);
    return () => observer.disconnect();
  }
</script>

<video
  {@attach watchView}
  bind:this={video}
  onplaying={() => (playing = true)}
  onpause={() => (playing = false)}
  class="absolute inset-0 h-full w-full object-cover contrast-[1.15] -z-10"
  aria-hidden="true"
  tabindex="-1"
  preload="none"
  muted
  loop
  playsinline
  disablepictureinpicture
>
  {#each sources as source (source.src)}
    <source {...source} />
  {/each}
</video>
