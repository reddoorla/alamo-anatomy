import flatpickr from "flatpickr";
import type { Options } from "flatpickr/dist/types/options";

export function datepicker(node: HTMLInputElement, options: Options = {}) {
  const twoYearsOut = new Date();
  twoYearsOut.setFullYear(twoYearsOut.getFullYear() + 2);

  const fp = flatpickr(node, {
    dateFormat: "Y-m-d",
    minDate: "today",
    maxDate: twoYearsOut,
    altInput: true,
    altFormat: "F j, Y",
    ...options,
  });

  // On a phone flatpickr swaps in a native date input, but gives it a positive tabindex, which
  // pulls it ahead of every other control, and drops `required`.
  if (fp.mobileInput) {
    fp.mobileInput.removeAttribute("tabindex");
    fp.mobileInput.required = node.required;
  }

  return {
    update(newOptions: Options = {}) {
      Object.entries(newOptions).forEach(([key, value]) => {
        fp.set(key as keyof Options, value);
      });
    },
    destroy() {
      fp.destroy();
    },
  };
}
