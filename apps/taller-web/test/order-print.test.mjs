import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import ts from "typescript";
import "@angular/compiler";
import {
  createEnvironmentInjector,
  EnvironmentInjector,
  inject,
  runInInjectionContext,
  signal,
} from "@angular/core";
import {
  HttpBackend,
  HttpClient,
  HttpErrorResponse,
} from "@angular/common/http";
import {
  provideHttpClientTesting,
  HttpTestingController,
} from "@angular/common/http/testing";
import { DomSanitizer } from "@angular/platform-browser";
import { of, Subject, TimeoutError } from "rxjs";

registerHooks({
  resolve(specifier, context, next) {
    if (
      context.parentURL?.endsWith(".ts") &&
      specifier.startsWith(".") &&
      !specifier.endsWith(".ts")
    )
      return next(specifier + ".ts", context);
    return next(specifier, context);
  },
  load(url, context, next) {
    if (!url.endsWith(".ts")) return next(url, context);
    return {
      format: "module",
      shortCircuit: true,
      source: ts.transpileModule(readFileSync(new URL(url), "utf8"), {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
          experimentalDecorators: true,
        },
      }).outputText,
    };
  },
});
const { OrderPrintComponent } =
  await import("../src/app/features/orders/order-print.component.ts");
const { OrdersService } =
  await import("../src/app/features/orders/orders.service.ts");
const { PdfPreviewComponent } =
  await import("../src/app/shared/pdf/pdf-preview.component.ts");
const { pdfErrorMessage } =
  await import("../src/app/shared/pdf/pdf-response.ts");
const { AuthService } = await import("../src/app/core/auth/auth.service.ts");
const { authInterceptor } =
  await import("../src/app/core/auth/auth.interceptor.ts");

const blob = () =>
  new Blob(["%PDF-1.7\nTest document"], { type: "application/pdf" });
const settle = () => new Promise((resolve) => setImmediate(resolve));

function fixture(t, mode = "monetary", overrides = {}) {
  const urls = [],
    revoked = [];
  t.mock.method(URL, "createObjectURL", (value) => {
    assert.ok(value instanceof Blob);
    const url = `blob:pdf-${urls.length}`;
    urls.push(url);
    return url;
  });
  t.mock.method(URL, "revokeObjectURL", (url) => revoked.push(url));
  const previousWindow = globalThis.window;
  globalThis.window = { open: () => null };
  const user = signal({
    id: "user-a",
    companyId: "tenant-a",
    role: "user",
    permissions: ["orders.view"],
    mustChangePassword: false,
    subscription: {
      planCode: "history",
      usable: true,
      features: ["history_orders"],
    },
    ...overrides,
  });
  const auth = {
    user,
    token: "access-token",
    contextUpdated: new Subject(),
    refreshes: 0,
    hasFeature: (feature) =>
      !!user()?.subscription?.usable &&
      user().subscription.features.includes(feature),
    hasPermission: (permission) =>
      user()?.role === "company_admin" ||
      !!user()?.permissions.includes(permission),
    refreshAccessToken() {
      this.refreshes++;
      this.token = "renewed-token";
      return of(this.token);
    },
    expireSession() {
      user.set(null);
    },
  };
  const injector = createEnvironmentInjector(
    [
      ...provideHttpClientTesting(),
      {
        provide: HttpClient,
        useFactory: () => {
          const backend = inject(HttpBackend),
            env = inject(EnvironmentInjector);
          return new HttpClient({
            handle: (request) =>
              runInInjectionContext(env, () =>
                authInterceptor(request, (next) => backend.handle(next)),
              ),
          });
        },
      },
      { provide: OrdersService, useFactory: () => new OrdersService() },
      { provide: AuthService, useValue: auth },
      {
        provide: DomSanitizer,
        useValue: { bypassSecurityTrustResourceUrl: (url) => url },
      },
    ],
    null,
  );
  const http = injector.get(HttpTestingController);
  const preview = runInInjectionContext(
    injector,
    () => new PdfPreviewComponent(),
  );
  const dialog = {
    open: false,
    showModal() {
      this.open = true;
    },
    close() {
      this.open = false;
    },
  };
  preview.dialog = { nativeElement: dialog };
  const button = runInInjectionContext(
    injector,
    () => new OrderPrintComponent(),
  );
  button.order = { id: "order-a", folio: "42", mode };
  button.preview = preview;
  t.after(() => {
    try {
      http.verify();
    } finally {
      if (!injector.destroyed) injector.destroy();
      if (previousWindow === undefined) delete globalThis.window;
      else globalThis.window = previousWindow;
    }
  });
  function request() {
    const path = mode === "simple" ? "history-orders" : "orders";
    const call = http.expectOne((r) => r.url.endsWith(`/${path}/order-a/pdf`));
    assert.equal(call.request.responseType, "blob");
    assert.equal(call.request.method, "GET");
    assert.equal(
      call.request.headers.get("Authorization"),
      `Bearer ${auth.token}`,
    );
    assert.equal(call.request.withCredentials, true);
    return call;
  }
  async function load() {
    button.print();
    request().flush(blob(), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="orden-42.pdf"',
      },
    });
    await settle();
  }
  return {
    auth,
    button,
    preview,
    injector,
    http,
    dialog,
    request,
    load,
    urls,
    revoked,
  };
}

for (const mode of ["simple", "monetary"]) {
  test(`Historial imprime ${mode} por su endpoint, autenticado y sin solicitudes duplicadas`, async (t) => {
    const f = fixture(t, mode);
    f.button.print();
    f.button.print();
    assert.equal(f.preview.loading(), true);
    assert.equal(f.dialog.open, true);
    f.request().flush(blob(), {
      headers: { "Content-Disposition": 'inline; filename="orden-42.pdf"' },
    });
    await settle();
    assert.equal(f.preview.loading(), false);
    assert.equal(f.preview.filename(), "orden-42.pdf");
    assert.equal(f.preview.viewerUrl(), "blob:pdf-0");
    f.button.print();
    f.http.expectNone((r) => r.url.endsWith("/pdf"));
    assert.deepEqual(f.revoked, []);
    f.preview.close();
    assert.deepEqual(f.revoked, ["blob:pdf-0"]);
    assert.equal(f.preview.url(), null);
  });
}

test("el plan superior imprime simples conservadas y órdenes monetarias", async (t) => {
  const f = fixture(t, "simple", {
    subscription: {
      usable: true,
      planCode: "essential",
      features: ["service_orders"],
    },
  });
  await f.load();
  assert.equal(f.preview.error(), "");
});

for (const [label, overrides] of Object.entries({
  "sin permiso": { permissions: [] },
  plataforma: { role: "platform_admin" },
  "sin tenant": { companyId: null },
  "contraseña temporal": { mustChangePassword: true },
  "plan inactivo": {
    subscription: { usable: false, features: ["history_orders"] },
  },
  "plan sin órdenes": {
    subscription: { usable: true, features: ["vehicle_history"] },
  },
})) {
  test(`no imprime con ${label}`, (t) => {
    const f = fixture(t, "monetary", overrides);
    assert.equal(f.button.canPrint(), false);
    f.button.print();
    f.http.expectNone(() => true);
    assert.equal(f.dialog.open, false);
  });
}

test("admin consulta con permiso y company_admin conserva su acceso automático", async (t) => {
  const f = fixture(t, "monetary", { role: "admin" });
  await f.load();
  f.preview.close();
  f.auth.user.update((user) => ({
    ...user,
    role: "company_admin",
    permissions: [],
  }));
  await f.load();
  assert.equal(f.preview.error(), "");
});

test("no imprime mientras se está guardando o editando", (t) => {
  const f = fixture(t);
  f.button.disabled = true;
  f.button.print();
  f.http.expectNone(() => true);
});

test("un 401 reutiliza el interceptor y reintenta con el token renovado", async (t) => {
  const f = fixture(t);
  f.button.print();
  f.request().flush(new Blob(), { status: 401, statusText: "Unauthorized" });
  assert.equal(f.auth.refreshes, 1);
  f.request().flush(blob());
  await settle();
  assert.equal(f.preview.error(), "");
  assert.equal(f.urls.length, 1);
});

test("los errores JSON dentro de Blob se muestran y permiten reintentar", async (t) => {
  const f = fixture(t);
  f.button.print();
  f.request().flush(
    new Blob([JSON.stringify({ message: "Permiso requerido: orders.view" })], {
      type: "application/json",
    }),
    { status: 403, statusText: "Forbidden" },
  );
  await settle();
  assert.match(f.preview.error(), /permiso necesario/);
  assert.equal(f.urls.length, 0);
  f.preview.load();
  f.preview.load();
  f.request().flush(blob());
  await settle();
  assert.equal(f.preview.error(), "");
  assert.equal(f.preview.filename(), "orden-servicio-42.pdf");
});

test("no confía en HTML, documentos vacíos ni firmas incorrectas", async (t) => {
  const f = fixture(t);
  for (const response of [
    new Blob(),
    new Blob(["<html>login</html>"], { type: "text/html" }),
    new Blob(["invalid"], { type: "application/pdf" }),
  ]) {
    f.button.print();
    f.request().flush(response);
    await settle();
    assert.match(f.preview.error(), /PDF válido/);
    assert.equal(f.urls.length, 0);
    f.preview.close();
  }
});

test("el nombre de descarga no admite rutas ni caracteres de control", async (t) => {
  const f = fixture(t);
  f.button.print();
  f.request().flush(blob(), {
    headers: {
      "Content-Disposition": 'inline; filename="../../malicioso.pdf"',
    },
  });
  await settle();
  assert.equal(f.preview.filename(), "orden-servicio-42.pdf");
});

test("cancelar, cambiar de orden o destruir cancela HTTP y descarta respuestas tardías", async (t) => {
  const f = fixture(t);
  f.button.print();
  const canceled = f.request();
  f.preview.close();
  assert.equal(canceled.cancelled, true);
  f.button.print();
  const changed = f.request();
  f.button.ngOnChanges();
  assert.equal(changed.cancelled, true);
  f.button.print();
  f.request().flush(blob());
  f.injector.destroy();
  await settle();
  assert.equal(f.urls.length, 0);
});

test("un cambio de permisos o tenant elimina el documento anterior", async (t) => {
  const f = fixture(t);
  await f.load();
  f.auth.user.update((user) => ({ ...user, companyId: "tenant-b" }));
  f.auth.contextUpdated.next();
  assert.equal(f.preview.opened(), false);
  assert.deepEqual(f.revoked, ["blob:pdf-0"]);
});

test("renovar el mismo contexto no cancela la generación", (t) => {
  const f = fixture(t);
  f.button.print();
  const request = f.request();
  f.auth.user.update((user) => ({ ...user }));
  f.auth.contextUpdated.next();
  assert.equal(request.cancelled, false);
  f.preview.close();
  assert.equal(request.cancelled, true);
});

test("un error leído después del cierre no contamina la siguiente apertura", async (t) => {
  const f = fixture(t);
  f.button.print();
  f.request().flush(new Blob(['{"message":"antiguo"}']), {
    status: 404,
    statusText: "Not Found",
  });
  f.preview.close();
  await f.load();
  assert.equal(f.preview.error(), "");
});

test("el bloqueo de ventanas mantiene el visor y la descarga sin repetir HTTP", async (t) => {
  const f = fixture(t);
  await f.load();
  f.preview.openTab();
  assert.match(f.preview.notice(), /bloqueó/);
  assert.ok(f.preview.url());
  assert.equal(f.urls.length, 1);
  f.http.expectNone(() => true);
});

test("imprime el visor y ofrece alternativas si el navegador lo impide", async (t) => {
  const f = fixture(t);
  await f.load();
  let prints = 0;
  f.preview.viewer = {
    nativeElement: {
      contentWindow: {
        focus() {},
        print() {
          prints++;
        },
      },
    },
  };
  f.preview.print();
  assert.equal(prints, 0);
  f.preview.ready.set(true);
  f.preview.print();
  assert.equal(prints, 1);
  f.preview.viewer.nativeElement.contentWindow.print = () => {
    throw new Error("blocked");
  };
  f.preview.print();
  assert.match(f.preview.notice(), /descárgalo/);
});

test("la pestaña usa una URL independiente y la libera al cerrarse", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const f = fixture(t);
  await f.load();
  const popup = {
    closed: false,
    opener: {},
    focus() {},
    close() {
      this.closed = true;
    },
    location: {
      replace(url) {
        this.url = url;
      },
    },
  };
  globalThis.window.open = () => popup;
  f.preview.openTab();
  f.preview.openTab();
  assert.equal(popup.opener, null);
  assert.equal(popup.location.url, "blob:pdf-1");
  assert.equal(f.urls.length, 2);
  f.preview.close();
  assert.equal(popup.closed, false);
  assert.deepEqual(f.revoked, ["blob:pdf-0"]);
  popup.closed = true;
  t.mock.timers.tick(1000);
  assert.deepEqual(f.revoked, ["blob:pdf-0", "blob:pdf-1"]);
});

test("salir del detalle cierra pestañas y libera todas sus URLs", async (t) => {
  const f = fixture(t);
  await f.load();
  const popup = {
    closed: false,
    close() {
      this.closed = true;
    },
    location: { replace() {} },
  };
  globalThis.window.open = () => popup;
  f.preview.openTab();
  f.injector.destroy();
  assert.equal(popup.closed, true);
  assert.deepEqual(f.revoked, ["blob:pdf-0", "blob:pdf-1"]);
});

test("mensajes de conexión, sesión, ausencia y timeout son comprensibles", async () => {
  for (const [status, message] of [
    [0, /conectar/],
    [401, /sesión/],
    [403, /plan/],
    [404, /taller/],
  ]) {
    assert.match(
      await pdfErrorMessage(
        new HttpErrorResponse({ status, error: new Blob(["invalid json"]) }),
      ),
      message,
    );
  }
  assert.match(await pdfErrorMessage(new TimeoutError()), /tardó demasiado/);
});

test("actualizar la misma orden conserva el PDF y cambiar su modalidad lo cancela", async (t) => {
  const f = fixture(t);
  f.button.ngOnChanges();
  await f.load();
  f.button.order = { ...f.button.order };
  f.button.ngOnChanges();
  assert.equal(f.preview.opened(), true);
  f.button.order = { ...f.button.order, mode: "simple" };
  f.button.ngOnChanges();
  assert.equal(f.preview.opened(), false);
  assert.deepEqual(f.revoked, ["blob:pdf-0"]);
});

test("revocar el permiso de consulta elimina la vista previa", async (t) => {
  const f = fixture(t);
  await f.load();
  f.auth.user.update((user) => ({ ...user, permissions: [] }));
  f.auth.contextUpdated.next();
  assert.equal(f.button.canPrint(), false);
  assert.equal(f.preview.opened(), false);
  assert.deepEqual(f.revoked, ["blob:pdf-0"]);
});

test("un error al abrir la ventana mantiene disponible la descarga", async (t) => {
  const f = fixture(t);
  await f.load();
  globalThis.window.open = () => {
    throw new Error("Window API unavailable");
  };
  f.preview.openTab();
  assert.match(f.preview.notice(), /descargar/);
  assert.equal(f.preview.url(), "blob:pdf-0");
});
