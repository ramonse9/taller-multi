import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewChild,
  inject,
  signal,
} from "@angular/core";
import { HttpResponse } from "@angular/common/http";
import { DomSanitizer, SafeResourceUrl } from "@angular/platform-browser";
import { Observable, Subscription, switchMap, timeout } from "rxjs";
import {
  pdfErrorMessage,
  readPdfResponse,
  safePdfFilename,
} from "./pdf-response";

@Component({
  selector: "app-pdf-preview",
  templateUrl: "./pdf-preview.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdfPreviewComponent {
  @ViewChild("dialog") private dialog?: ElementRef<HTMLDialogElement>;
  @ViewChild("viewer") private viewer?: ElementRef<HTMLIFrameElement>;
  private readonly sanitizer = inject(DomSanitizer);
  private readonly destroyRef = inject(DestroyRef);
  private request?: () => Observable<HttpResponse<Blob>>;
  private subscription?: Subscription;
  private generation = 0;
  private blob: Blob | null = null;
  private popup: Window | null = null;
  private popupUrl: string | null = null;
  private popupTimer?: ReturnType<typeof setInterval>;
  readonly opened = signal(false);
  readonly loading = signal(false);
  readonly ready = signal(false);
  readonly error = signal("");
  readonly notice = signal("");
  readonly filename = signal("documento.pdf");
  readonly url = signal<string | null>(null);
  readonly viewerUrl = signal<SafeResourceUrl | null>(null);

  constructor() {
    this.destroyRef.onDestroy(() => this.reset());
  }

  open(request: () => Observable<HttpResponse<Blob>>, filename: string): void {
    if (this.opened()) return;
    this.request = request;
    this.filename.set(safePdfFilename(filename));
    this.opened.set(true);
    this.dialog?.nativeElement.showModal();
    this.load();
  }

  load(): void {
    if (!this.opened() || this.loading() || !this.request) return;
    const generation = ++this.generation;
    this.releaseDocument();
    this.closePopup();
    this.error.set("");
    this.notice.set("");
    this.loading.set(true);
    this.subscription = this.request()
      .pipe(
        timeout(60_000),
        switchMap((response) => readPdfResponse(response, this.filename())),
      )
      .subscribe({
        next: ({ blob, filename }) => {
          this.blob = blob;
          const url = URL.createObjectURL(blob);
          this.url.set(url);
          // Only a locally created URL for a validated PDF is trusted for the iframe.
          this.viewerUrl.set(
            this.sanitizer.bypassSecurityTrustResourceUrl(url),
          );
          this.filename.set(filename);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          void pdfErrorMessage(error).then((message) => {
            if (generation !== this.generation) return;
            this.error.set(message);
            this.loading.set(false);
          });
        },
      });
  }

  print(): void {
    if (!this.ready() || !this.blob) return;
    try {
      const viewer = this.viewer?.nativeElement.contentWindow;
      if (!viewer) throw new Error("Viewer unavailable");
      viewer.focus();
      viewer.print();
    } catch {
      this.notice.set(
        "El navegador no permite imprimir desde este visor. Abre el PDF en otra pestaña o descárgalo para imprimirlo.",
      );
    }
  }

  openTab(): void {
    if (!this.blob) return;
    if (this.popup && !this.popup.closed) {
      this.popup.focus();
      return;
    }
    this.closePopup();
    try {
      // Called directly from the user's click, after the PDF has been fetched.
      const popup = window.open("about:blank", "_blank");
      if (!popup) {
        this.notice.set(
          "El navegador bloqueó la nueva pestaña. Permite las ventanas emergentes para este sitio o usa Descargar PDF.",
        );
        return;
      }
      this.popup = popup;
      popup.opener = null;
      this.popupUrl = URL.createObjectURL(this.blob);
      popup.location.replace(this.popupUrl);
      this.notice.set("");
      this.popupTimer = setInterval(() => {
        if (popup.closed) this.closePopup();
      }, 1000);
    } catch {
      this.closePopup();
      this.notice.set(
        "No pudimos abrir la pestaña. Puedes descargar el PDF para verlo e imprimirlo.",
      );
    }
  }

  close(): void {
    ++this.generation;
    this.subscription?.unsubscribe();
    this.subscription = undefined;
    this.request = undefined;
    this.opened.set(false);
    this.loading.set(false);
    this.releaseDocument();
    this.dialog?.nativeElement.close();
  }

  closeFromBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.close();
  }

  reset(): void {
    this.close();
    this.closePopup();
  }

  private releaseDocument(): void {
    this.ready.set(false);
    this.viewerUrl.set(null);
    const url = this.url();
    this.url.set(null);
    if (url) URL.revokeObjectURL(url);
    this.blob = null;
  }

  private closePopup(): void {
    if (this.popupTimer !== undefined) clearInterval(this.popupTimer);
    this.popupTimer = undefined;
    this.popup?.close();
    this.popup = null;
    if (this.popupUrl) URL.revokeObjectURL(this.popupUrl);
    this.popupUrl = null;
  }
}
