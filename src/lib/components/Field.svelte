<script module lang="ts">
  /** The look of a text control. The caller adds the focus ring that shows on its background. */
  export const controlClass =
    "w-full bg-white text-dark text-base rounded-sm p-4 outline-none focus:ring-2 [color-scheme:light]";
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";

  interface Props {
    label: string;
    name?: string;
    type?: "text" | "email" | "tel" | "number";
    required?: boolean;
    min?: string;
    autocomplete?: HTMLInputAttributes["autocomplete"];
    /** Set for a textarea of this many rows. */
    rows?: number;
    /** The focus ring's colour class, e.g. "focus:ring-dark". */
    ring?: string;
    /** A control of the caller's own, in place of the input or textarea. */
    children?: Snippet;
  }

  let {
    label,
    name,
    type = "text",
    required = false,
    min,
    autocomplete,
    rows,
    ring = "focus:ring-dark",
    children,
  }: Props = $props();
</script>

<!-- The label wraps its control, so it also names the input flatpickr puts in place of a date field. -->
<label class="flex-1 min-w-0 flex flex-col justify-end gap-2">
  <span class="text-xs uppercase tracking-wider">
    {label}{#if required}<span aria-hidden="true">*</span>{/if}
  </span>
  {#if children}
    {@render children()}
  {:else if rows}
    <textarea {name} {required} {rows} class="{controlClass} {ring} resize-y"></textarea>
  {:else}
    <input {type} {name} {required} {min} {autocomplete} class="{controlClass} {ring}" />
  {/if}
</label>
