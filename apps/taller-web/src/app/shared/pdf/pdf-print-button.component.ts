import { ChangeDetectionStrategy, Component, Input } from "@angular/core";

@Component({
  selector: "button[appPdfPrintButton]",
  host: {
    "[class]": "highlighted ? highlightedClasses : 'secondary-tw min-h-11'",
  },
  template: `
    @if (highlighted) {
      <svg
        aria-hidden="true"
        class="h-5 w-5 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M6 9V3h12v6M6 17H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" />
        <path d="M6 14h12v7H6zM18 12h.01" />
      </svg>
    }
    <ng-content />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdfPrintButtonComponent {
  @Input() highlighted = true;

  protected readonly highlightedClasses =
    "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 border border-[#7ca9d6] bg-[#dbeafe] px-[0.8rem] py-2 font-semibold text-[#1e3a5f] transition-colors enabled:hover:bg-[#c8e0fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285f8a] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#5e84a6] dark:bg-[#233f58] dark:text-[#d2e8ff] dark:enabled:hover:bg-[#30516f] dark:focus-visible:outline-[#9dccff]";
}
