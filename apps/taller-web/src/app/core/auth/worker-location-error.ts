import { HttpErrorResponse } from "@angular/common/http";

export const workerLocationMessages = {
  WORKER_LOCATION_PERMISSION_DENIED:
    "Debes activar tu ubicación para continuar",
  WORKER_LOCATION_DENIED: "Información no disponible",
} as const;

export function workerLocationMessage(error: unknown): string | null {
  if (!(error instanceof HttpErrorResponse) || error.status !== 403)
    return null;
  const code: unknown = error.error?.code;
  return code === "WORKER_LOCATION_PERMISSION_DENIED" ||
    code === "WORKER_LOCATION_DENIED"
    ? workerLocationMessages[code]
    : null;
}

export function workerAccessMessage(error: unknown): string | null {
  if (!(error instanceof HttpErrorResponse)) return null;
  switch (error.status) {
    case 401:
      return "Tu sesión ha caducado. Vuelve a iniciar sesión.";
    case 403:
      return "Tu cuenta no tiene permiso para realizar esta acción.";
    case 404:
      return "Esta orden no está disponible o ya no está asignada a tu cuenta.";
    default:
      return null;
  }
}
