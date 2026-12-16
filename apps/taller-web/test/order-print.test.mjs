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
import { FormBuilder } from "@angular/forms";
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

const { VehicleHistoryPrintComponent } =
  await import("../src/app/features/vehicles/vehicle-history-print.component.ts");
const { VehiclesService } =
  await import("../src/app/features/vehicles/vehicles.service.ts");
const { CompanyLogoPage } =
  await import("../src/app/features/company-logo/company-logo.page.ts");
const { CompanyLogoService } =
  await import("../src/app/features/company-logo/company-logo.service.ts");
const { WorkshopInformationFormComponent } =
  await import("../src/app/features/company-logo/workshop-information-form.component.ts");
const { WorkshopInformationService } =
  await import("../src/app/features/company-logo/workshop-information.service.ts");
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
      { provide: VehiclesService, useFactory: () => new VehiclesService() },
      {
        provide: CompanyLogoService,
        useFactory: () => new CompanyLogoService(),
      },
      { provide: FormBuilder, useFactory: () => new FormBuilder() },
      {
        provide: WorkshopInformationService,
        useFactory: () => new WorkshopInformationService(),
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

test("los clics dentro del visor permiten descargar y solo el fondo cierra el diálogo", async (t) => {
  const f = fixture(t);
  await f.load();
  const result = f.preview.closeFromBackdrop({ target: {}, currentTarget: f.dialog });
  assert.equal(result, undefined);
  assert.equal(f.dialog.open, true);
  assert.ok(f.preview.url());
  f.preview.closeFromBackdrop({ target: f.dialog, currentTarget: f.dialog });
  assert.equal(f.dialog.open, false);
  assert.equal(f.preview.url(), null);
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

function historyFixture(t, overrides = {}) {
  const f = fixture(t, "monetary", {
    permissions: ["orders.view", "vehicles.view"],
    subscription: {
      planCode: "history",
      usable: true,
      features: ["history_orders", "vehicle_history"],
    },
    ...overrides,
  });
  const button = runInInjectionContext(
    f.injector,
    () => new VehicleHistoryPrintComponent(),
  );
  button.vehicleId = "vehicle-a";
  button.preview = f.preview;
  button.chooser = { nativeElement: { showModal() {}, close() {} } };
  const summary = (customers, missing = 0) => {
    const request = f.http.expectOne((r) =>
      r.url.endsWith("/vehicles/vehicle-a/service-history/customers"),
    );
    assert.equal(request.request.params.keys().length, 0);
    assert.equal(
      request.request.headers.get("Authorization"),
      "Bearer access-token",
    );
    request.flush({
      vehicleId: "vehicle-a",
      customers,
      customerCount: customers.length,
      totalOrders: missing + customers.reduce((n, c) => n + c.orderCount, 0),
      ordersWithoutCustomer: missing,
    });
  };
  const pdf = async (clientId) => {
    const request = f.http.expectOne((r) =>
      r.url.endsWith("/vehicles/vehicle-a/orders/pdf"),
    );
    assert.equal(request.request.params.get("clientId"), clientId ?? null);
    assert.equal(request.request.responseType, "blob");
    assert.equal(
      request.request.headers.get("Authorization"),
      "Bearer access-token",
    );
    request.flush(blob());
    await settle();
  };
  return { ...f, button, summary, pdf };
}

test("historial vacío muestra aviso sin pedir PDF", (t) => {
  const f = historyFixture(t);
  f.button.print();
  f.button.print();
  f.summary([]);
  assert.match(f.button.message(), /no tiene órdenes/);
  f.http.expectNone((r) => r.url.endsWith("/pdf"));
});
test("deshabilitar imprimir historial en el detalle cancela la consulta y bloquea nuevos clics", (t) => {
  const f = historyFixture(t);
  f.button.print();
  const pending = f.http.expectOne((r) => r.url.endsWith("/customers"));
  f.button.disabled = true;
  f.button.ngOnChanges();
  assert.equal(pending.cancelled, true);
  assert.equal(f.button.loading(), false);
  f.button.print();
  f.http.expectNone(() => true);
});
test("un único cliente con todas las órdenes imprime directamente, incluso más allá de una página", async (t) => {
  const f = historyFixture(t);
  f.button.print();
  f.summary([{ id: "original", displayName: "Original", orderCount: 75 }]);
  assert.equal(f.button.choosing(), false);
  await f.pdf("original");
});
test("todas las órdenes sin cliente imprimen el historial técnico", async (t) => {
  const f = historyFixture(t);
  f.button.print();
  f.summary([], 8);
  await f.pdf();
});
for (const missing of [0, 3]) {
  test(`varios clientes permiten seleccionar uno o el historial completo, sin cliente=${missing}`, async (t) => {
    const f = historyFixture(t);
    f.button.print();
    f.summary(
      [
        { id: "a", displayName: "Igual", orderCount: 60 },
        { id: "b", displayName: "Igual", orderCount: 2 },
      ],
      missing,
    );
    assert.equal(f.button.choosing(), true);
    f.http.expectNone((r) => r.url.endsWith("/pdf"));
    f.button.selected.set("b");
    f.button.confirm();
    f.button.confirm();
    await f.pdf("b");
  });
}
test("un cliente y órdenes sin cliente exige elegir y permite el historial completo", async (t) => {
  const f = historyFixture(t);
  f.button.print();
  f.summary([{ id: "a", displayName: "Cliente", orderCount: 2 }], 1);
  assert.equal(f.button.choosing(), true);
  f.button.confirm();
  await f.pdf();
});
test("cancelar no imprime y una selección ajena al resumen se rechaza", (t) => {
  const f = historyFixture(t);
  f.button.print();
  f.summary([{ id: "a", displayName: "A", orderCount: 2 }], 1);
  f.button.selected.set("otro");
  f.button.confirm();
  f.http.expectNone((r) => r.url.endsWith("/pdf"));
  f.button.cancel();
  f.button.confirm();
  f.http.expectNone(() => true);
});
for (const overrides of [
  { permissions: ["orders.view"] },
  { permissions: ["vehicles.view"] },
  { role: "platform_admin" },
  { subscription: { usable: false, features: [] } },
]) {
  test(`historial respeta acceso ${JSON.stringify(overrides)}`, (t) => {
    const f = historyFixture(t, overrides);
    f.button.print();
    f.http.expectNone(() => true);
  });
}
test("cambiar vehículo cancela el resumen y un fallo permite reintentar", (t) => {
  const f = historyFixture(t);
  f.button.print();
  const pending = f.http.expectOne((r) => r.url.endsWith("/customers"));
  f.button.ngOnChanges();
  assert.equal(pending.cancelled, true);
  f.button.print();
  f.http
    .expectOne((r) => r.url.endsWith("/customers"))
    .flush(
      { message: "Sin permiso" },
      { status: 403, statusText: "Forbidden" },
    );
  assert.equal(f.button.loading(), false);
  assert.match(f.button.error(), /Sin permiso/);
  f.button.print();
  f.summary([]);
});
test("un cambio de contexto descarta la selección del historial", (t) => {
  const f = historyFixture(t);
  f.button.print();
  f.summary([{ id: "a", displayName: "A", orderCount: 2 }], 1);
  f.auth.user.update((u) => ({ ...u, companyId: "otro" }));
  f.auth.contextUpdated.next();
  assert.equal(f.button.choosing(), false);
  assert.equal(f.button.summary(), null);
});

const savedWorkshop = {
  displayName: null,
  workshopDisplayName: "Taller de prueba",
  contactAddress: "Calle Ejemplo 30\nMazatlán",
  contactPhone: "+52 (669) 555-0100",
  contactEmail: "taller@example.com",
  logoSize: "medium",
};

test("información del taller carga los datos y actualiza solo los campos editados", (t) => {
  const { injector, http } = fixture(t);
  const page = runInInjectionContext(injector, () => new WorkshopInformationFormComponent());
  const path = "/company/information";
  http.expectOne((r) => r.method === "GET" && r.url.endsWith(path)).flush(savedWorkshop);
  assert.equal(page.data().workshopDisplayName, "Taller de prueba");
  assert.deepEqual(page.form.getRawValue(), {
    displayName: "",
    contactAddress: savedWorkshop.contactAddress,
    contactPhone: savedWorkshop.contactPhone,
    contactEmail: savedWorkshop.contactEmail,
    logoSize: "medium",
  });
  page.form.patchValue({ contactAddress: "  ", displayName: " Servicio del Pacífico " });
  page.save();
  page.save();
  const patch = http.expectOne((r) => r.method === "PATCH" && r.url.endsWith(path));
  assert.equal(patch.request.headers.get("Authorization"), "Bearer access-token");
  assert.deepEqual(patch.request.body, { displayName: "Servicio del Pacífico", contactAddress: null });
  patch.flush({ ...savedWorkshop, ...patch.request.body, workshopDisplayName: "Servicio del Pacífico" });
  assert.equal(page.notice(), "Se guardó la información del taller.");
  assert.equal(page.form.controls.contactAddress.value, "");
  assert.equal(page.form.dirty, false);
  page.save();
  http.expectNone((r) => r.method === "PATCH");
});

test("información del taller guarda el tamaño del logo como un cambio independiente", (t) => {
  const { injector, http } = fixture(t);
  const page = runInInjectionContext(injector, () => new WorkshopInformationFormComponent());
  http.expectOne((r) => r.method === "GET").flush(savedWorkshop);
  assert.equal(page.logoMaxHeight(), 176);
  page.form.controls.logoSize.setValue("small");
  assert.equal(page.logoMaxHeight(), 112);
  page.form.controls.logoSize.setValue("large");
  assert.equal(page.logoMaxHeight(), 240);
  page.save();
  const patch = http.expectOne((r) => r.method === "PATCH");
  assert.deepEqual(patch.request.body, { logoSize: "large" });
  patch.flush({ ...savedWorkshop, logoSize: "large" });
  assert.equal(page.data().logoSize, "large");
  http.expectNone((r) => r.method === "PUT");
});

test("información del taller permite reintentar y conserva el borrador si falla el guardado", (t) => {
  const { injector, http } = fixture(t);
  const page = runInInjectionContext(injector, () => new WorkshopInformationFormComponent());
  const unavailable = { status: 503, statusText: "Unavailable" };
  http.expectOne((r) => r.method === "GET").flush({ message: "Sin conexión" }, unavailable);
  assert.equal(page.loadError(), "Sin conexión");
  page.load();
  http.expectOne((r) => r.method === "GET").flush(savedWorkshop);
  page.form.patchValue({ contactPhone: "12x", contactEmail: "incorrecto", displayName: "a".repeat(151) });
  page.save();
  for (const field of ["contactPhone", "contactEmail", "displayName"]) assert.ok(page.fieldError(field));
  http.expectNone((r) => r.method === "PATCH");
  page.form.patchValue({ contactPhone: "+52 (669) 555-0101", contactEmail: savedWorkshop.contactEmail, displayName: "" });
  page.save();
  http.expectOne((r) => r.method === "PATCH").flush({ message: "Sin conexión" }, unavailable);
  assert.equal(page.saveError(), "Sin conexión");
  assert.equal(page.form.controls.contactPhone.value, "+52 (669) 555-0101");
  assert.equal(page.data().contactPhone, savedWorkshop.contactPhone);
});

test("la vista previa usa el borrador y el logo seleccionado sin guardar ni restablecer el formulario", async (t) => {
  const { injector, http, preview, dialog } = fixture(t);
  const page = runInInjectionContext(injector, () => new WorkshopInformationFormComponent());
  http.expectOne((r) => r.method === "GET").flush(savedWorkshop);
  const logo = new File(["logo temporal"], "taller.png", { type: "image/png" });
  page.selectedLogo = signal(logo);
  page.form.patchValue({ displayName: " Servicio del Pacífico ", contactAddress: "  ", logoSize: "large" });
  page.form.markAsDirty();
  const draft = page.form.getRawValue();

  page.openPreview(preview);
  page.openPreview(preview);
  const request = http.expectOne((r) => r.url.endsWith("/company/information/preview"));
  assert.equal(request.request.method, "POST");
  assert.equal(request.request.responseType, "blob");
  assert.equal(request.request.headers.get("Authorization"), "Bearer access-token");
  const body = request.request.body;
  assert.equal(body.get("displayName"), "Servicio del Pacífico");
  assert.equal(body.get("contactAddress"), "");
  assert.equal(body.get("contactPhone"), savedWorkshop.contactPhone);
  assert.equal(body.get("contactEmail"), savedWorkshop.contactEmail);
  assert.equal(body.get("logoSize"), "large");
  assert.equal(body.get("logo"), logo);
  assert.equal(preview.loading(), true);
  assert.equal(dialog.open, true);
  request.flush(blob(), { headers: { "Content-Type": "application/pdf" } });
  await settle();
  assert.equal(preview.loading(), false);
  assert.equal(preview.filename(), "vista-previa-taller.pdf");
  assert.ok(preview.url());
  preview.close();
  assert.equal(dialog.open, false);
  assert.deepEqual(page.form.getRawValue(), draft);
  assert.equal(page.form.dirty, true);
  assert.equal(page.selectedLogo(), logo);
  assert.deepEqual(page.data(), savedWorkshop);
  http.expectNone((r) => r.method === "PATCH" || r.method === "PUT");
});

test("la vista previa valida el borrador, muestra el error y permite reintentar sin adjuntar logo", async (t) => {
  const { injector, http, preview, dialog } = fixture(t);
  const page = runInInjectionContext(injector, () => new WorkshopInformationFormComponent());
  http.expectOne((r) => r.method === "GET").flush(savedWorkshop);
  page.form.controls.contactPhone.setValue("incorrecto");
  page.openPreview(preview);
  assert.equal(dialog.open, false);
  assert.match(page.fieldError("contactPhone"), /teléfono válido/);
  http.expectNone(() => true);

  page.form.controls.contactPhone.setValue(savedWorkshop.contactPhone);
  page.openPreview(preview);
  const request = () => http.expectOne((r) => r.url.endsWith("/company/information/preview"));
  const first = request();
  assert.equal(first.request.body.has("logo"), false);
  first.flush(new Blob(['{"message":"No pudimos preparar la muestra"}']), {
    status: 503,
    statusText: "Service Unavailable",
  });
  await settle();
  assert.equal(preview.error(), "No pudimos preparar la muestra");
  assert.equal(preview.loading(), false);
  preview.load();
  const retry = request();
  assert.equal(retry.request.body.has("logo"), false);
  assert.equal(preview.loading(), true);
  preview.close();
  assert.equal(retry.cancelled, true);
  assert.equal(page.form.controls.contactPhone.value, savedWorkshop.contactPhone);
  http.expectNone((r) => r.method === "PATCH" || r.method === "PUT");
});

test("logo conserva la imagen vigente si falla el reemplazo y libera URLs al salir", (t) => {
  const f = fixture(t);
  const page = runInInjectionContext(f.injector, () => new CompanyLogoPage());
  const get = f.http.expectOne((r) => r.url.endsWith("/company/logo"));
  assert.equal(get.request.responseType, "blob");
  get.flush(new Blob(["png"], { type: "image/png" }));
  const original = page.previewUrl();
  const file = new File(["new png"], "logo.png", { type: "image/png" });
  page.selectFile({ files: { item: () => file }, value: "" });
  page.save();
  page.save();
  const put = f.http.expectOne((r) => r.method === "PUT");
  assert.equal(put.request.body.get("logo").name, "logo.png");
  put.flush(
    { message: "Cloudinary temporalmente no disponible" },
    { status: 502, statusText: "Bad Gateway" },
  );
  assert.equal(page.previewUrl(), original);
  assert.equal(page.file(), file);
  assert.equal(page.busy(), false);
  assert.deepEqual(f.revoked, []);
  f.injector.destroy();
  assert.deepEqual(f.revoked, [original]);
});

test("logo valida tamaño y formato, admite ausencia y cancela consultas pendientes", (t) => {
  const f = fixture(t);
  const page = runInInjectionContext(f.injector, () => new CompanyLogoPage());
  f.http
    .expectOne((r) => r.url.endsWith("/company/logo"))
    .flush(new Blob(), { status: 404, statusText: "Not Found" });
  assert.equal(page.mayHaveLogo(), false);
  assert.equal(page.loadError(), "");
  for (const file of [
    new File([], "empty.png", { type: "image/png" }),
    new File([new Uint8Array(2 * 1024 * 1024 + 1)], "big.png", {
      type: "image/png",
    }),
    new File(["svg"], "logo.svg", { type: "image/svg+xml" }),
  ]) {
    page.selectFile({ files: { item: () => file }, value: "" });
    page.save();
    assert.ok(page.error());
    assert.equal(page.file(), null);
  }
  f.http.expectNone(() => true);
  page.load();
  const pending = f.http.expectOne((r) => r.url.endsWith("/company/logo"));
  f.injector.destroy();
  assert.equal(pending.cancelled, true);
});

test("el guardado del logo explica que el almacenamiento no está disponible cuando recibe un 503", (t) => {
  const f = fixture(t);
  const page = runInInjectionContext(f.injector, () => new CompanyLogoPage());
  f.http.expectOne((r) => r.method === "GET").flush(new Blob(), {
    status: 404,
    statusText: "Not Found",
  });
  const file = new File(["logo"], "taller.png", { type: "image/png" });
  page.selectFile({ files: { item: () => file }, value: "" });
  page.save();
  f.http.expectOne((r) => r.method === "PUT").flush(
    { message: "Ocurrió un error interno" },
    { status: 503, statusText: "Service Unavailable" },
  );
  assert.match(page.error(), /configuración de Cloudinary/);
  assert.equal(page.file(), file);
  assert.equal(page.busy(), false);
});

test("logo se reemplaza y elimina manteniendo una sola URL vigente", (t) => {
  const f = fixture(t);
  const page = runInInjectionContext(f.injector, () => new CompanyLogoPage());
  f.http
    .expectOne((r) => r.url.endsWith("/company/logo"))
    .flush(new Blob(["old"]));
  page.selectFile({
    files: {
      item: () => new File(["new"], "logo.webp", { type: "image/webp" }),
    },
    value: "",
  });
  page.save();
  f.http.expectOne((r) => r.method === "PUT").flush(null);
  f.http.expectOne((r) => r.method === "GET").flush(new Blob(["new"]));
  assert.deepEqual(f.revoked, ["blob:pdf-0"]);
  globalThis.window.confirm = () => true;
  page.remove();
  page.remove();
  f.http.expectOne((r) => r.method === "DELETE").flush(null);
  assert.equal(page.previewUrl(), null);
  assert.equal(page.mayHaveLogo(), false);
  assert.deepEqual(f.revoked, ["blob:pdf-0", "blob:pdf-1"]);
});
