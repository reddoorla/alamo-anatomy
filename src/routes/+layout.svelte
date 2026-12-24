<script lang="ts">
  import PrismicPreview from "$lib/components/PrismicPreview.svelte";
  import { page } from "$app/state";
  import { afterNavigate } from "$app/navigation";
  import { repositoryName } from "$lib/prismicio";
  import { siteHref, siteOrigin } from "$lib/site-origin";
  import { SITE_NAME, pageTitle } from "$lib/page-title";
  import "../app.css";
  import LandscapeModal from "$lib/components/LandscapeModal.svelte";
  import TransitionOverlay from "$lib/components/TransitionOverlay.svelte";
  import Nav from "$lib/components/Nav.svelte";
  import Footer from "$lib/components/Footer.svelte";

  let { children, data } = $props();

  // Prerendered pages see kit 3's placeholder origin; siteOrigin swaps in the
  // production URL the build was given.
  const origin = $derived(siteOrigin(page.url));
  const href = $derived(siteHref(page.url));
  const title = $derived(pageTitle(page.data.title));
  const socialTitle = $derived(page.data.meta_title || title);

  const isPreviewOrDev = $derived(import.meta.env.DEV || page.url.pathname.startsWith("/preview"));

  const unprefixed = (pathname: string) => pathname.replace(/^\/preview/, "") || "/";

  // Force instant scroll-to-top on route change (overrides html { scroll-behavior: smooth })
  afterNavigate(({ from, to, type }) => {
    if (type === "popstate") return; // back/forward — let SvelteKit restore
    if (from && to && unprefixed(from.url.pathname) === to.url.pathname) return;
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    requestAnimationFrame(() => {
      document.documentElement.style.scrollBehavior = "";
    });
  });

  const jsonLd = $derived(
    JSON.stringify({
      "@context": "https://schema.org",
      "@type": "MedicalBusiness",
      name: "Alamo Anatomy Training Institute",
      alternateName: "AATI",
      url: origin,
      telephone: "+1-210-488-4001",
      address: {
        "@type": "PostalAddress",
        streetAddress: "4590 Lockhill Selma Rd",
        addressLocality: "San Antonio",
        addressRegion: "TX",
        postalCode: "78249",
        addressCountry: "US",
      },
      openingHours: "Mo-Su 06:00-20:00",
    }),
  );
</script>

<svelte:head>
  <title>{title}</title>
  <link rel="canonical" {href} />
  <meta property="og:url" content={href} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content={SITE_NAME} />
  {#if page.data.meta_description}
    <meta name="description" content={page.data.meta_description} />
    <meta property="og:description" content={page.data.meta_description} />
    <meta name="twitter:description" content={page.data.meta_description} />
  {/if}
  <meta property="og:title" content={socialTitle} />
  <meta name="twitter:title" content={socialTitle} />
  <meta property="og:image" content={page.data.meta_image ?? `${origin}/og-default.png`} />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content={page.data.meta_image ?? `${origin}/og-default.png`} />

  <!-- JSON-LD: Local Business (tag tokens split so the Svelte parser doesn't enter script mode) -->
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html `<scr` + `ipt type="application/ld+json">${jsonLd}</scr` + `ipt>`}

  <!-- Prismic toolbar — only for editors viewing previews or in dev -->
  {#if isPreviewOrDev}
    <script
      async
      defer
      src="https://static.cdn.prismic.io/prismic.js?new=true&repo={repositoryName}"
    ></script>
  {/if}
</svelte:head>
<a
  href="#main-content"
  class="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-100 focus:bg-dark focus:text-light focus:px-4 focus:py-2 focus:rounded focus:outline-none focus:ring-2 focus:ring-light"
>
  Skip to main content
</a>
<div class="flex flex-col min-h-screen">
  <Nav />

  <!-- The landscape dialog sends the focus here on close; a ring would frame the whole page. -->
  <main id="main-content" tabindex="-1" class="outline-none">
    {@render children?.()}
  </main>

  <Footer />
</div>
<TransitionOverlay />
<LandscapeModal />
{#if data.isPreviewSession}
  <PrismicPreview {repositoryName} />
{/if}
