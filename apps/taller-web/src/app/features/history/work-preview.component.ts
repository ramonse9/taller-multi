import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  ViewChild,
  signal,
} from "@angular/core";

@Component({
  selector: "app-work-preview",
  host: { class: "block min-w-0" },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p #content [id]="contentId" class="whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]"
      [class.line-clamp-4]="!expanded()">{{ text || 'Sin descripción registrada' }}</p>
    @if (overflows()) {
      <button type="button" class="client-action mt-2 min-h-11"
        [attr.aria-controls]="contentId" [attr.aria-expanded]="expanded()"
        (click)="toggle()">{{ expanded() ? 'Ver menos' : 'Ver más' }}</button>
    }
  `,
})
export class WorkPreviewComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input({ required: true }) text = "";
  @Input({ required: true }) contentId = "";
  @ViewChild("content") content?: ElementRef<HTMLParagraphElement>;
  readonly expanded = signal(false);
  readonly overflows = signal(false);
  private observer?: ResizeObserver;
  private frame?: number;

  ngAfterViewInit() {
    this.observer = new ResizeObserver(() => this.scheduleMeasure());
    this.observer.observe(this.content!.nativeElement);
    this.scheduleMeasure();
  }

  ngOnChanges() {
    this.expanded.set(false);
    if (this.content) this.scheduleMeasure();
  }

  toggle() {
    if (this.overflows()) this.expanded.update((value) => !value);
  }

  private scheduleMeasure() {
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => {
      this.frame = undefined;
      const element = this.content!.nativeElement;
      const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
      const overflows = element.scrollHeight > lineHeight * 4 + 1;
      this.overflows.set(overflows);
      if (!overflows) this.expanded.set(false);
    });
  }

  ngOnDestroy() {
    this.observer?.disconnect();
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
  }
}
