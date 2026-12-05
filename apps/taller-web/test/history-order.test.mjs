import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import ts from "typescript";
import "@angular/compiler";
import {
  createEnvironmentInjector,
  inject,
  runInInjectionContext,
} from "@angular/core";
import { HttpBackend, HttpClient } from "@angular/common/http";
import {
  provideHttpClientTesting,
  HttpTestingController,
} from "@angular/common/http/testing";
import { ActivatedRoute, Router, convertToParamMap } from "@angular/router";
import { of } from "rxjs";

// Load the Angular components with TypeScript decorators in the project's Node test runner.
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
const { HistoryOrderDetailPage } =
  await import("../src/app/features/orders/history-order-detail.page.ts");
const { OrderWizardPage } =
  await import("../src/app/features/orders/order-wizard.page.ts");
const { OrdersService } =
  await import("../src/app/features/orders/orders.service.ts");
const { AuthService } = await import("../src/app/core/auth/auth.service.ts");
const { ThemeService } = await import("../src/app/core/theme/theme.service.ts");
const { ClientsService } =
  await import("../src/app/features/clients/clients.service.ts");
const { VehiclesService } =
  await import("../src/app/features/vehicles/vehicles.service.ts");
const { VehicleCatalogService } =
  await import("../src/app/features/vehicle-catalog/vehicle-catalog.service.ts");
const { ConceptCatalogService } =
  await import("../src/app/features/concept-catalog/concept-catalog.service.ts");
const { validHistoryWork } =
  await import("../src/app/features/orders/history-work.ts");

const order = {
  id: "visit",
  mode: "simple",
  folio: "42",
  workPerformed: "Revisión",
  status: "in_progress",
  paymentStatus: "pending",
};
function fixture(t, permissions, feature = "history_orders", routeData = {}) {
  const navigation = [];
  const injector = createEnvironmentInjector(
    [
      ...provideHttpClientTesting(),
      {
        provide: HttpClient,
        useFactory: () => new HttpClient(inject(HttpBackend)),
      },
      { provide: OrdersService, useFactory: () => new OrdersService() },
      {
        provide: AuthService,
        useValue: {
          hasFeature: (f) => f === feature,
          hasPermission: (p) => permissions.includes(p),
        },
      },
      {
        provide: Router,
        useValue: { navigate: (args) => navigation.push(args) },
      },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: { paramMap: convertToParamMap({}), data: routeData },
          paramMap: of(convertToParamMap({ id: "visit" })),
        },
      },
      ...[
        ThemeService,
        ClientsService,
        VehiclesService,
        VehicleCatalogService,
        ConceptCatalogService,
      ].map((provide) => ({ provide, useValue: {} })),
    ],
    null,
  );
  const http = injector.get(HttpTestingController);
  t.after(() => {
    try {
      http.verify();
    } finally {
      injector.destroy();
    }
  });
  function request(method, path, body = null) {
    const call = http.expectOne(
      (r) => r.method === method && r.url.endsWith("/" + path),
    );
    assert.deepEqual(call.request.body, body);
    return call;
  }
  return {
    navigation,
    request,
    component: (Type) => runInInjectionContext(injector, () => new Type()),
  };
}

test("creación simple admite varias líneas y envía solo cliente, vehículo y texto", (t) => {
  const f = fixture(t, ["orders.create", "orders.view"]);
  const page = f.component(OrderWizardPage);
  assert.equal(page.step(), 1);
  page.goTo(2);
  assert.equal(page.step(), 1);
  page.orderForm.controls.customerId.setValue("cliente");
  page.goTo(2);
  assert.equal(page.step(), 2);
  page.goTo(3);
  assert.equal(page.step(), 2);
  page.selectVehicle({ id: "vehiculo" });
  page.goTo(3);
  assert.equal(page.step(), 3);
  page.goTo(4);
  assert.equal(page.step(), 3);
  assert.equal(page.items.length, 0);
  for (const text of ["", "  \n", "x".repeat(4001)]) {
    page.work.set(text);
    page.saveHistory();
    assert.equal(page.saving(), false);
  }
  assert.ok(validHistoryWork("🚗".repeat(4000)));
  const draft = "  Cambio de bomba\nRevisión de mangueras ";
  page.work.set(draft);
  page.goTo(2);
  page.saveHistory();
  assert.equal(page.saving(), false);
  page.goTo(1);
  page.goTo(2);
  page.goTo(3);
  assert.equal(page.step(), 3);
  assert.equal(page.work(), draft);
  page.saveHistory();
  f.request("POST", "history-orders", {
    customerId: "cliente",
    vehicleId: "vehiculo",
    workPerformed: "Cambio de bomba\nRevisión de mangueras",
  }).flush(order);
  assert.deepEqual(f.navigation, [["/history", "visit"]]);
});

test("edición, pagos y estado operativo usan peticiones independientes tras subir de plan", (t) => {
  const f = fixture(
    t,
    ["orders.edit", "orders.change_status"],
    "service_orders",
  );
  const page = f.component(HistoryOrderDetailPage);
  f.request("GET", "history-orders/visit").flush(order);
  page.edit();
  page.draft.set("  ");
  page.saveWork();
  assert.equal(page.saving(), false);
  page.draft.set("Uno\nDos");
  page.saveWork();
  const updated = { ...order, workPerformed: "Uno\nDos" };
  f.request("PATCH", "history-orders/visit", {
    workPerformed: updated.workPerformed,
  }).flush(
    { message: "Trabajo rechazado" },
    { status: 400, statusText: "Bad Request" },
  );
  assert.equal(page.order().workPerformed, order.workPerformed);
  assert.equal(page.draft(), updated.workPerformed);
  assert.equal(page.editing(), true);
  page.saveWork();
  f.request("PATCH", "history-orders/visit", {
    workPerformed: updated.workPerformed,
  }).flush(updated);
  page.pay("deposit");
  f.request("PATCH", "history-orders/visit/payment-status", {
    paymentStatus: "deposit",
  }).flush(
    { message: "Error de actualización" },
    { status: 409, statusText: "Conflict" },
  );
  assert.equal(page.order().paymentStatus, "pending");
  assert.equal(page.error(), "Error de actualización");
  for (const paymentStatus of ["deposit", "paid"]) {
    page.pay(paymentStatus);
    f.request("PATCH", "history-orders/visit/payment-status", {
      paymentStatus,
    }).flush({ ...updated, paymentStatus });
    assert.equal(page.order().paymentStatus, paymentStatus);
    assert.equal(page.order().status, "in_progress");
  }
  page.changeStatus("completed");
  f.request("POST", "history-orders/visit/status", {
    status: "completed",
  }).flush({ ...updated, status: "completed", paymentStatus: "paid" });
  assert.equal(page.canEdit(), false);
  assert.equal(page.order().paymentStatus, "paid");
});
test("solo consulta conserva el detalle sin escrituras", (t) => {
  const f = fixture(t, ["orders.view"]);
  const page = f.component(HistoryOrderDetailPage);
  f.request("GET", "history-orders/visit").flush(order);
  assert.equal(page.canEdit(), false);
  assert.equal(page.canPay(), false);
  assert.deepEqual(page.transitions(), []);
  page.edit();
  page.saveWork();
  page.pay("paid");
  page.changeStatus("completed");
  assert.equal(page.editing(), false);
  assert.deepEqual(page.order(), order);
});
test("el plan superior conserva el asistente con conceptos", (t) => {
  const page = fixture(t, ["orders.create"], "service_orders").component(
    OrderWizardPage,
  );
  assert.equal(page.simple, false);
  assert.equal(page.items.length, 1);
});

test("el permiso de cobro permite corregir solo el pago de una orden terminada", (t) => {
  const f = fixture(t, ["orders.view", "orders.manage_payment"]);
  const page = f.component(HistoryOrderDetailPage);
  f.request("GET", "history-orders/visit").flush({
    ...order,
    status: "completed",
  });
  assert.equal(page.canEdit(), false);
  assert.deepEqual(page.transitions(), []);
  page.pay("deposit");
  f.request("PATCH", "history-orders/visit/payment-status", {
    paymentStatus: "deposit",
  }).flush({ ...order, status: "completed", paymentStatus: "deposit" });
  assert.equal(page.order().status, "completed");
});

test("una visita monetaria anterior usa únicamente la proyección de servicio", (t) => {
  const f = fixture(
    t,
    ["orders.edit", "orders.change_status", "orders.manage_payment"],
    "history_orders",
    { serviceProjection: true },
  );
  const page = f.component(HistoryOrderDetailPage);
  const visit = {
    ...order,
    view: "service_history",
    mode: "monetary",
    paymentStatus: null,
    workPerformed: "Cambio de bomba\nRevisión de mangueras",
  };
  f.request("GET", "service-history/visit").flush(visit);
  assert.deepEqual(page.order(), visit);
  assert.equal(page.canEdit(), false);
  assert.equal(page.canPay(), false);
  assert.deepEqual(page.transitions(), []);
  page.edit();
  page.pay("paid");
  page.changeStatus("completed");
});
