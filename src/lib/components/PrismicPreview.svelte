<script lang="ts">
  import { beforeNavigate, goto, refreshAll } from "$app/navigation";
  import { getToolbarSrc } from "@prismicio/client";
  import { onMount } from "svelte";
  import { PREVIEW_PREFIX, unprefixed } from "$lib/preview-path";

  const { repositoryName }: { repositoryName: string } = $props();

  const toolbarSrc = $derived(getToolbarSrc(repositoryName));

  let endingPreview = $state(false);

  onMount(() => {
    const controller = new AbortController();

    window.addEventListener(
      "prismicPreviewUpdate",
      (event) => {
        event.preventDefault();
        refreshAll();
      },
      { signal: controller.signal },
    );
    window.addEventListener(
      "prismicPreviewEnd",
      (event) => {
        event.preventDefault();
        endingPreview = true;
        goto(new URL(unprefixed(window.location.pathname), window.location.origin), {
          refreshAll: true,
          reset: false,
        });
      },
      { signal: controller.signal },
    );

    return () => controller.abort();
  });

  beforeNavigate((navigation) => {
    const fromParams: Record<string, string | undefined> = navigation.from?.params ?? {};
    if (
      navigation.to &&
      fromParams[PREVIEW_PREFIX] === PREVIEW_PREFIX &&
      !(PREVIEW_PREFIX in (navigation.to.params || {}))
    ) {
      if (endingPreview) {
        endingPreview = false;
        return;
      }

      navigation.cancel();
      goto(new URL(PREVIEW_PREFIX + navigation.to.url.pathname, navigation.to.url.origin));
    }
  });
</script>

<svelte:head>
  <script defer src={toolbarSrc}></script>
</svelte:head>
