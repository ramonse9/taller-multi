import { HttpErrorResponse, HttpResponse } from "@angular/common/http";
import { TimeoutError } from "rxjs";
import { apiErrorMessage } from "../../core/http/api-error";

export async function readPdfResponse(
  response: HttpResponse<Blob>,
  fallback: string,
) {
  const blob = response.body;
  const type = (response.headers.get("Content-Type") || blob?.type || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (
    !blob?.size ||
    type !== "application/pdf" ||
    (await blob.slice(0, 5).text()) !== "%PDF-"
  ) {
    throw new Error("El servidor no devolvió un PDF válido. Intenta de nuevo.");
  }
  const disposition = response.headers.get("Content-Disposition") || "";
  const name =
    /filename="([^"]+)"/i.exec(disposition)?.[1] ??
    /filename=([^;\s]+)/i.exec(disposition)?.[1];
  return { blob, filename: safePdfFilename(name, fallback) };
}

export function safePdfFilename(
  name: string | undefined,
  fallback = "documento.pdf",
): string {
  const safe = (value: string | undefined) =>
    !!value && /^[a-z0-9][a-z0-9_-]{0,100}\.pdf$/i.test(value);
  return safe(name) ? name! : safe(fallback) ? fallback : "documento.pdf";
}

export async function pdfErrorMessage(error: unknown): Promise<string> {
  if (error instanceof TimeoutError)
    return "La generación tardó demasiado. Intenta de nuevo.";
  if (error instanceof HttpErrorResponse) {
    let normalized = error;
    if (error.error instanceof Blob) {
      try {
        normalized = new HttpErrorResponse({
          error: JSON.parse(await error.error.text()),
          status: error.status,
          statusText: error.statusText,
          headers: error.headers,
          url: error.url ?? undefined,
        });
      } catch {
        /* Use the status-specific fallback if the error body is not JSON. */
      }
    }
    const fallback =
      error.status === 401
        ? "Tu sesión ya no está disponible. Vuelve a iniciar sesión."
        : error.status === 403
          ? "Tu cuenta o plan no permite imprimir esta orden."
          : error.status === 404
            ? "La orden ya no está disponible para tu taller."
            : "No pudimos generar el PDF. Intenta de nuevo.";
    return apiErrorMessage(normalized, fallback);
  }
  return error instanceof Error
    ? error.message
    : "No pudimos generar el PDF. Intenta de nuevo.";
}
