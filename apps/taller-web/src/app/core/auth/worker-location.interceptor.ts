import { HttpErrorResponse, HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { catchError, from, map, of, switchMap, throwError } from "rxjs";
import { environment } from "../../../environments/environment";
import { canAccessWorkerOrders } from "./auth.models";
import { AuthService } from "./auth.service";
import { PhoneDeviceService } from "./phone-device.service";
import {
  LocationReadError,
  WorkerLocationService,
} from "./worker-location.service";

const workerUrl = environment.apiUrl.replace(/\/$/, "") + "/worker-orders";
// The API accepts decimal headers, including for values normally printed in scientific notation.
const decimal = new Intl.NumberFormat("en-US", {
  useGrouping: false,
  maximumSignificantDigits: 17,
});

function isWorkerRequest(method: string, url: string): boolean {
  if (!url.startsWith(workerUrl)) return false;
  const route = url.slice(workerUrl.length).split(/[?#]/, 1)[0];
  if (method === "GET" && /^(?:\/[\w-]+)?\/?$/.test(route)) return true;
  return (
    (method === "GET" || method === "POST") &&
    /^\/[\w-]+\/observations\/?$/.test(route)
  );
}

function locationFailure(cause: unknown) {
  const error =
    cause instanceof LocationReadError ? cause : new LocationReadError();
  return throwError(
    () =>
      new HttpErrorResponse({
        status: 403,
        error: {
          code: error.permissionDenied
            ? "WORKER_LOCATION_PERMISSION_DENIED"
            : "WORKER_LOCATION_DENIED",
          message: error.message,
        },
      }),
  );
}

export const workerLocationInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isWorkerRequest(request.method, request.url)) return next(request);
  const auth = inject(AuthService);
  if (!canAccessWorkerOrders(auth.user())) return next(request);
  const devices = inject(PhoneDeviceService);
  const locations = inject(WorkerLocationService);

  return auth.reloadWorkerContext().pipe(
    switchMap((user) => {
      if (user.subscription?.workerLocationRequired !== true)
        return of(request);
      if (!devices.isPhone()) return locationFailure(new LocationReadError());
      return from(locations.read(user)).pipe(
        catchError(locationFailure),
        map((reading) => {
          if (auth.user() !== user || !canAccessWorkerOrders(user)) {
            throw new HttpErrorResponse({ status: 403 });
          }
          return request.clone({
            redirect: "error",
            setHeaders: {
              "X-Worker-Latitude": decimal.format(reading.latitude),
              "X-Worker-Longitude": decimal.format(reading.longitude),
              "X-Worker-Accuracy": decimal.format(reading.accuracy),
              "X-Worker-Timestamp": String(reading.timestamp),
            },
          });
        }),
      );
    }),
    switchMap(next),
  );
};
