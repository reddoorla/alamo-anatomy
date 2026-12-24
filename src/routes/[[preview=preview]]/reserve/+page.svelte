<script lang="ts">
  import { PrismicRichText } from "@prismicio/svelte";
  import { enhance } from "$app/forms";
  import * as env from "$app/env/public";
  import { loadTurnstile } from "$lib/turnstile";
  import ContentWidth from "$lib/components/ContentWidth.svelte";
  import DefaultButton from "$lib/components/DefaultButton.svelte";
  import Field, { controlClass } from "$lib/components/Field.svelte";
  import { datepicker } from "$lib/utils/datepicker";

  let { data, form } = $props();
  const d = $derived(data.page.data);

  let submitting = $state(false);
  let startDate = $state("");
  let endDate = $state("");

  // Optional Cloudflare Turnstile — dark until PUBLIC_TURNSTILE_SITE_KEY is set;
  // rendered explicitly (works on full load + SPA nav). createIngestAction reads
  // the injected cf-turnstile-response input and forwards it for central verify.
  const turnstileSiteKey = env.PUBLIC_TURNSTILE_SITE_KEY?.trim();
  let turnstileEl = $state<HTMLDivElement>();

  $effect(() => {
    const el = turnstileEl;
    if (!turnstileSiteKey || !el) return;
    let widgetId: string | undefined;
    let cancelled = false;
    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !el.isConnected) return;
        widgetId = turnstile.render(el, { sitekey: turnstileSiteKey });
      })
      .catch((err) => {
        console.warn("[turnstile] widget did not render:", err);
      });
    return () => {
      cancelled = true;
      if (widgetId !== undefined) {
        try {
          window.turnstile?.remove(widgetId);
        } catch {
          // already torn down (e.g. by navigation)
        }
      }
    };
  });
</script>

<section class="pt-32 pb-20 lg:pt-40 lg:pb-28">
  <ContentWidth class="flex flex-col items-start text-left gap-10">
    <div class="w-full lg:w-3/4">
      <PrismicRichText field={d.s1_heading} />
    </div>

    <div class="w-full lg:w-3/4">
      <div class="mb-8">
        <PrismicRichText field={d.s1_subheading} />
      </div>

      <form
        method="POST"
        use:enhance={() => {
          submitting = true;
          return async ({ update }) => {
            await update();
            submitting = false;
          };
        }}
        class="flex flex-col gap-10"
      >
        {#if form?.error}
          <p role="alert" class="rounded-sm bg-red-50 p-4 text-red-900">{form.error}</p>
        {/if}
        <input type="hidden" name="ts" value={data.formTs} />
        <p class="hidden">
          <label>Don't fill this out: <input name="bot-field" /></label>
        </p>

        <!-- Event Details -->
        <fieldset class="flex flex-col gap-5">
          <legend><h4 class="mb-4">Event Details</h4></legend>
          <div class="flex flex-col sm:flex-row gap-5">
            <Field label="Preferred Start Date" required>
              <div class="relative">
                <input
                  type="text"
                  name="preferred_start_date"
                  required
                  bind:value={startDate}
                  use:datepicker
                  class="{controlClass} focus:ring-dark"
                />
                <svg
                  class="sm:hidden absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none w-5 h-5 text-dark/40"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
            </Field>
            <Field label="Preferred End Date" required>
              <div class="relative">
                <input
                  type="text"
                  name="preferred_end_date"
                  required
                  bind:value={endDate}
                  use:datepicker={{ minDate: startDate || "today" }}
                  class="{controlClass} focus:ring-dark"
                />
                <svg
                  class="sm:hidden absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none w-5 h-5 text-dark/40"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
            </Field>
          </div>
          <div class="flex flex-col sm:flex-row gap-5">
            <Field
              label="Number of Stations"
              name="number_of_stations"
              type="number"
              min="1"
              required
            />
            <Field label="Time Slots" name="time_slots" required />
          </div>
          <Field
            label="Estimated Number of Attendees"
            name="estimated_attendees"
            type="number"
            min="1"
            required
          />
          <Field label="Description of Event" name="event_description" rows={6} required />
        </fieldset>

        <!-- Lab Equipment -->
        <fieldset class="flex flex-col gap-5">
          <legend><h4 class="mb-4">Lab Equipment</h4></legend>
          <div class="flex flex-col sm:flex-row gap-5">
            <Field label="C-Arm Needed" name="c_arm_needed" required />
            <Field label="Drills Needed?" name="drills_needed" required />
          </div>
          <div class="flex flex-col sm:flex-row gap-5">
            <Field label="Arthroscope Needed?" name="arthroscope_needed" required />
            <Field label="Type of Tissue Needed" name="tissue_type" required />
          </div>
          <Field label="Description of Procedure" name="procedure_description" rows={6} required />
        </fieldset>

        <!-- Catering -->
        <fieldset class="flex flex-col gap-5">
          <legend><h4 class="mb-4">Catering</h4></legend>
          <div class="flex flex-col gap-2">
            {#each ["Breakfast", "Lunch", "Dinner", "Snacks", "None"] as meal (meal)}
              <label class="group flex items-center gap-3 cursor-pointer">
                <input type="checkbox" name="catering" value={meal} class="peer sr-only" />
                <span
                  class="size-4 border border-dark rounded-xs inline-block shrink-0 transition-colors duration-100 group-hover:bg-dark/10 peer-checked:bg-dark peer-focus-visible:ring-2 peer-focus-visible:ring-dark peer-focus-visible:ring-offset-2"
                ></span>
                <span>{meal}</span>
              </label>
            {/each}
          </div>
          <Field label="Additional Catering Info" name="additional_catering_info" rows={5} />
          <Field label="Diet Accommodation Requests" name="diet_accommodations" rows={5} />
        </fieldset>

        <!-- Lab Requestor Information -->
        <fieldset class="flex flex-col gap-5">
          <legend><h4 class="mb-4">Lab Requestor Information</h4></legend>
          <div class="flex flex-col sm:flex-row gap-5">
            <Field
              label="Main Contact Name"
              name="main_contact_name"
              autocomplete="name"
              required
            />
            <Field
              label="Requestor Company"
              name="requestor_company"
              autocomplete="organization"
              required
            />
          </div>
          <div class="flex flex-col sm:flex-row gap-5">
            <Field
              label="Requestor Email"
              name="requestor_email"
              type="email"
              autocomplete="email"
              required
            />
            <Field
              label="Requestor Phone"
              name="requestor_phone"
              type="tel"
              autocomplete="tel"
              required
            />
          </div>
          <div class="flex flex-col sm:flex-row gap-5">
            <Field label="Contact the Day of Lab" name="day_of_contact" required />
            <Field
              label="Accounts Payable Contact Name"
              name="ap_contact_name"
              autocomplete="billing name"
              required
            />
          </div>
          <div class="flex flex-col sm:flex-row gap-5">
            <Field
              label="AP Contact Phone #"
              name="ap_contact_phone"
              type="tel"
              autocomplete="billing tel"
              required
            />
            <Field
              label="AP Contact Email"
              name="ap_contact_email"
              type="email"
              autocomplete="billing email"
              required
            />
          </div>
          <div class="flex flex-col sm:flex-row gap-5">
            <Field
              label="Billing Street Address"
              name="billing_street"
              autocomplete="billing address-line1"
              required
            />
            <Field
              label="Billing City"
              name="billing_city"
              autocomplete="billing address-level2"
              required
            />
          </div>
          <div class="flex flex-col sm:flex-row gap-5">
            <Field
              label="Billing State"
              name="billing_state"
              autocomplete="billing address-level1"
              required
            />
            <Field
              label="Billing Zip Code"
              name="billing_zip"
              autocomplete="billing postal-code"
              required
            />
          </div>
        </fieldset>

        {#if turnstileSiteKey}
          <!-- Cloudflare Turnstile mount point; the effect renders it explicitly and
               injects a hidden cf-turnstile-response input that createIngestAction forwards. -->
          <div class="cf-turnstile" bind:this={turnstileEl}></div>
        {/if}

        <div>
          <DefaultButton dark disabled={submitting}>
            {d.s1_button_label || "Send Request"}
          </DefaultButton>
        </div>
      </form>
    </div>
  </ContentWidth>
</section>
