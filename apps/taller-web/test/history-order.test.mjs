import { getEventListeners } from "node:events";
import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import ts from "typescript";
import "@angular/compiler";
import {
  createEnvironmentInjector,
  DOCUMENT,
  inject,
  QueryList,
  runInInjectionContext,
  signal,
} from "@angular/core";
import { HttpBackend, HttpClient } from "@angular/common/http";
import {
  provideHttpClientTesting,
  HttpTestingController,
} from "@angular/common/http/testing";
import { ActivatedRoute, NavigationSkipped, NavigationSkippedCode, Router, convertToParamMap } from "@angular/router";
import { BehaviorSubject, of, Subject } from "rxjs";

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
const { OrderDetailPage } =
  await import("../src/app/features/orders/order-detail.page.ts");
const { OrderWizardPage } =
  await import("../src/app/features/orders/order-wizard.page.ts");
const { OrdersService } =
  await import("../src/app/features/orders/orders.service.ts");
const { AuthService } = await import("../src/app/core/auth/auth.service.ts");
const { ThemeService } = await import("../src/app/core/theme/theme.service.ts");
const { ClientsService } =
  await import("../src/app/features/clients/clients.service.ts");
const { CollaboratorsService } =
  await import("../src/app/features/collaborators/collaborators.service.ts");
const { CollaboratorsPage } =
  await import("../src/app/features/collaborators/collaborators.page.ts");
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
  tracking: { operationalStatusEnabled: true, paymentEnabled: true },
  actions: { edit: true, changePayment: true, allowedStatuses: ["completed", "cancelled"] },
};
function fixture(
  t,
  permissions,
  feature = "history_orders",
  routeData = {},
  orderId = null,
  vehiclesService = { list: () => of([]) },
) {
  const navigation = [];
  const routerEvents = new Subject();
  const route = {
    snapshot: {
      paramMap: convertToParamMap(orderId ? { id: orderId } : {}),
      data: routeData,
      fragment: null,
    },
    paramMap: of(convertToParamMap({ id: "visit" })),
  };
  const document = Object.assign(new EventTarget(), {
    visibilityState: "visible",
    defaultView: new EventTarget(),
  });
  const injector = createEnvironmentInjector(
    [
      ...provideHttpClientTesting(),
      { provide: DOCUMENT, useValue: document },
      {
        provide: HttpClient,
        useFactory: () => new HttpClient(inject(HttpBackend)),
      },
      { provide: OrdersService, useFactory: () => new OrdersService() },
      {
        provide: AuthService,
        useValue: {
          user: () => ({ companyId: "taller-a", subscription: { planCode: feature === "history_orders" ? "history" : "essential", historyTrackOperationalStatus: true, historyTrackPayment: true } }),
          contextUpdated: new Subject(),
          hasFeature: (f) => f === feature,
          hasPermission: (p) => permissions.includes(p),
        },
      },
      {
        provide: Router,
        useValue: { navigate: (args) => navigation.push(args), events: routerEvents },
      },
      {
        provide: ActivatedRoute,
        useValue: route,
      },
      { provide: VehiclesService, useValue: vehiclesService },
      { provide: ClientsService, useFactory: () => new ClientsService() },
      { provide: CollaboratorsService, useFactory: () => new CollaboratorsService() },
      ...[
        ThemeService,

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
    http,
    document,
    orders: injector.get(OrdersService),
    auth: injector.get(AuthService),
    navigation,
    route,
    routerEvents,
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

test("los atajos suman semanas o meses naturales sin cambiar de día por la zona del navegador", async () => {
  const { reminderPresetDate, validReminderDate } =
    await import("../src/app/features/orders/order-reminder-date.ts");
  assert.equal(reminderPresetDate("2026-12-26", "twoWeeks"), "2027-01-09");
  assert.equal(reminderPresetDate("2027-01-31", "oneMonth"), "2027-02-28");
  assert.equal(reminderPresetDate("2028-01-31", "oneMonth"), "2028-02-29");
  assert.equal(reminderPresetDate("2026-12-31", "twoMonths"), "2027-02-28");
  assert.equal(reminderPresetDate("2026-08-31", "oneMonth"), "2026-09-30");
  assert.equal(reminderPresetDate("2026-01-31", "twoMonths"), "2026-03-31");
  assert.equal(reminderPresetDate("2026-01-31", "threeMonths"), "2026-04-30");
  assert.equal(reminderPresetDate("2027-08-31", "sixMonths"), "2028-02-29");
  assert.equal(reminderPresetDate("2026-02-30", "twoWeeks"), null);
  assert.equal(validReminderDate("2026-01-01T00:00:00Z"), false);
});

test("los atajos usan el día del taller y una edición manual cancela la respuesta pendiente", async (t) => {
  const { OrderReminderForm, OrderReminderFormComponent } =
    await import("../src/app/features/orders/order-reminder-form.component.ts");
  const f = fixture(t, ["orders.view", "orders.edit"]);
  const component = f.component(OrderReminderFormComponent);
  const form = new OrderReminderForm();
  component.form = () => form;
  component.toggle(true);
  component.selectPreset("oneMonth");
  f.request("GET", "order-reminders/notifications").flush({
    localDate: "2028-01-31",
    upcomingFrom: "2028-02-07",
  });
  assert.equal(form.controls.dueOn.value, "2028-02-29");
  assert.equal(component.selectedPreset(), "oneMonth");
  component.selectPreset("twoWeeks");
  const previous = f.request("GET", "order-reminders/notifications");
  component.selectPreset("twoMonths");
  assert.equal(previous.cancelled, true);
  const pending = f.request("GET", "order-reminders/notifications");
  form.controls.dueOn.setValue("2028-04-03");
  component.clearPresetRequest();
  assert.equal(pending.cancelled, true);
  assert.equal(form.controls.dueOn.value, "2028-04-03");
  assert.equal(component.selectedPreset(), undefined);
  component.selectPreset("twoWeeks");
  f.request("GET", "order-reminders/notifications").flush(null, {
    status: 503,
    statusText: "Unavailable",
  });
  assert.match(component.dateError(), /manualmente/);
  assert.equal(form.controls.dueOn.value, "2028-04-03");
  assert.equal(form.loadingDate(), false);
});

test("la fecha manual resalta el atajo equivalente y deselecciona al cambiarla o borrarla", async (t) => {
  const { OrderReminderForm, OrderReminderFormComponent } =
    await import("../src/app/features/orders/order-reminder-form.component.ts");
  const f = fixture(t, ["orders.view", "orders.edit"]);
  const component = f.component(OrderReminderFormComponent);
  const form = new OrderReminderForm();
  component.form = () => form;
  component.toggle(true);

  form.controls.dueOn.setValue("2028-04-30");
  component.onManualDateChange();
  f.request("GET", "order-reminders/notifications").flush({
    localDate: "2028-01-31",
    upcomingFrom: "2028-02-07",
  });
  assert.equal(component.selectedPreset(), "threeMonths");

  form.controls.dueOn.setValue("2028-07-31");
  component.onManualDateChange();
  const request = f.request("GET", "order-reminders/notifications");
  assert.equal(component.selectedPreset(), "sixMonths");
  request.flush({ localDate: "2028-02-01", upcomingFrom: "2028-02-08" });
  assert.equal(component.selectedPreset(), undefined);
  assert.equal(form.controls.dueOn.value, "2028-07-31");

  form.controls.dueOn.setValue("2028-02-15");
  assert.equal(component.selectedPreset(), "twoWeeks");
  form.controls.dueOn.setValue("");
  component.onManualDateChange();
  f.http.expectNone(() => true);
  assert.equal(component.selectedPreset(), undefined);
});

test("ambas altas incluyen el recordatorio solo si está activado y es válido", (t) => {
  for (const feature of ["history_orders", "service_orders"]) {
    const f = fixture(
      t,
      ["orders.create", "orders.view", "orders.edit"],
      feature,
    );
    const page = f.component(OrderWizardPage);
    page.orderForm.patchValue({ customerId: "c", vehicleId: "v" });
    page.step.set(3);
    page.work.set("Revisión");
    const simple = feature === "history_orders";
    if (!simple)
      page.items
        .at(0)
        .patchValue({ description: "Revisión", quantity: 1, unitPrice: 100 });
    const save = () => (simple ? page.saveHistory() : page.saveOrder());
    const endpoint = simple ? "/history-orders" : "/orders";
    const body = () =>
      f.http.expectOne((r) => r.method === "POST" && r.url.endsWith(endpoint));
    page.reminder.active.set(true);
    page.reminder.patchValue({ message: "   ", dueOn: "2027-02-29" });
    save();
    f.http.expectNone(() => true);
    assert.equal(page.reminder.controls.message.touched, true);
    page.reminder.patchValue({ message: "x".repeat(201), dueOn: "2028-02-29" });
    save();
    f.http.expectNone(() => true);
    page.reminder.patchValue({ message: "  Revisar balatas  " });
    save();
    const request = body();
    assert.deepEqual(request.request.body.reminder, {
      message: "Revisar balatas",
      dueOn: "2028-02-29",
    });
    request.flush({ id: "orden" });
    page.reminder.active.set(false);
    save();
    const omitted = body();
    assert.equal(Object.hasOwn(omitted.request.body, "reminder"), false);
    omitted.flush({ id: "orden" });
  }
});

async function reminderPanelFixture(t, permissions, mode = "simple") {
  const { OrderRemindersPanelComponent } =
    await import("../src/app/features/orders/order-reminders-panel.component.ts");
  const f = fixture(t, permissions);
  const user = signal({
    id: "u",
    companyId: "taller-a",
    role: "user",
    mustChangePassword: false,
    permissions,
    subscription: { planCode: "history" },
  });
  f.auth.user = user;
  f.auth.hasPermission = (permission) => user().permissions.includes(permission);
  const panel = f.component(OrderRemindersPanelComponent);
  panel.orderId = "orden";
  panel.mode = mode;
  panel.ngOnChanges();
  return { ...f, panel, user, path: `order-reminders/${mode}/orden` };
}

const pendingReminder = {
  id: "reminder-1",
  orderId: "orden",
  orderMode: "simple",
  status: "pending",
  timing: "today",
  dueOn: "2028-02-29",
  message: "Revisar balatas",
  createdAt: "2028-02-01T18:00:00Z",
  updatedAt: "2028-02-01T18:00:00Z",
};

test("el detalle distingue pendientes, vencidos, próximos y resueltos y respeta el acceso de solo consulta", async (t) => {
  const f = await reminderPanelFixture(t, ["orders.view"]);
  const today = pendingReminder;
  const overdue = { ...today, id: "reminder-2", timing: "overdue" };
  const resolved = {
    ...today,
    id: "reminder-3",
    status: "attended",
    timing: null,
  };
  const upcoming = {
    ...today,
    id: "reminder-4",
    dueOn: "2028-03-07",
    timing: "upcoming",
  };
  const pending = { ...today, id: "reminder-5", dueOn: "2028-03-06", timing: "pending" };
  f.request("GET", f.path).flush([today, overdue, pending, upcoming, resolved]);
  assert.deepEqual(
    f.panel.reminders().map((r) => f.panel.statusLabel(r)),
    ["Pendiente", "Vencido", "Pendiente", "Próximo", "Atendido"],
  );
  assert.match(f.panel.formatDate(today.dueOn), /^29\b/);
  assert.equal(f.panel.canManage(), false);
  f.panel.openEditor();
  f.panel.openEditor(today);
  f.panel.resolve(today.id, "attended");
  f.panel.askCancellation(today.id);
  assert.equal(f.panel.editor(), null);
  assert.equal(f.panel.cancelTarget(), null);
  f.http.expectNone(() => true);
});

test("el detalle técnico permite agregar, reprogramar y resolver sin editar la orden", async (t) => {
  const f = await reminderPanelFixture(
    t,
    ["orders.view", "orders.edit"],
    "monetary",
  );
  const first = { ...pendingReminder, orderMode: "monetary" };
  const second = { ...first, id: "reminder-2" };
  const { panel, request, path } = f;
  request("GET", path).flush([first]);
  panel.openEditor();
  panel.save();
  f.http.expectNone(() => true);
  assert.equal(panel.form.controls.message.touched, true);
  panel.form.patchValue({ message: "  Revisar balatas ", dueOn: first.dueOn });
  panel.save();
  request("POST", path, {
    message: "Revisar balatas",
    dueOn: first.dueOn,
  }).flush(second);
  assert.equal(panel.editor(), null);
  assert.equal(panel.reminders().length, 2);
  panel.openEditor(first);
  assert.equal(panel.form.controls.message.value, first.message);
  panel.form.patchValue({ message: "Revisar frenos", dueOn: "2028-03-03" });
  panel.save();
  const updated = {
    ...first,
    message: "Revisar frenos",
    dueOn: "2028-03-03",
    timing: "pending",
  };
  request("PATCH", `${path}/${first.id}`, {
    message: updated.message,
    dueOn: updated.dueOn,
  }).flush(updated);
  panel.resolve(first.id, "attended");
  panel.resolve(first.id, "attended");
  request("PATCH", `${path}/${first.id}/status`, { status: "attended" }).flush({
    ...updated,
    status: "attended",
    timing: null,
  });
  panel.openEditor(updated);
  assert.equal(panel.editor(), null);
  panel.resolve(second.id, "cancelled");
  f.http.expectNone(() => true);
  panel.askCancellation(second.id);
  panel.resolve(second.id, "cancelled");
  request("PATCH", `${path}/${second.id}/status`, {
    status: "cancelled",
  }).flush({ ...second, status: "cancelled", timing: null });
  assert.deepEqual(
    panel.reminders().map((r) => panel.statusLabel(r)),
    ["Cancelado", "Atendido"],
  );
});

test("al cambiar de orden o de permisos se descartan respuestas y datos anteriores", async (t) => {
  const f = await reminderPanelFixture(t, ["orders.view", "orders.edit"]);
  const previous = f.request("GET", f.path);
  f.panel.orderId = "otra";
  f.panel.ngOnChanges();
  assert.equal(previous.cancelled, true);
  const next = f.request("GET", "order-reminders/simple/otra");
  f.user.update((user) => ({ ...user, permissions: [] }));
  f.auth.contextUpdated.next();
  assert.equal(next.cancelled, true);
  assert.equal(f.panel.canView(), false);
  assert.deepEqual(f.panel.reminders(), []);
  f.http.expectNone(() => true);
});

test("el enlace espera al recordatorio exacto y vuelve a resaltarlo al pulsar el mismo aviso", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const f = await reminderPanelFixture(t, ["orders.view"]);
  f.route.snapshot.fragment = pendingReminder.id;
  f.panel.rows = new QueryList();
  f.panel.ngAfterViewInit();
  const navigateToSameNotice = () => f.routerEvents.next(new NavigationSkipped(
    2, `/history/orden#${pendingReminder.id}`, "", NavigationSkippedCode.IgnoredSameUrlNavigation,
  ));
  navigateToSameNotice();
  await Promise.resolve();
  assert.equal(f.panel.highlightedReminder(), null);

  const scroll = t.mock.fn();
  const focus = t.mock.fn();
  const target = { id: pendingReminder.id, ownerDocument: { defaultView: { matchMedia: () => ({ matches: true }) } }, scrollIntoView: scroll, focus };
  f.request("GET", f.path).flush([pendingReminder]);
  f.panel.rows.reset([{ nativeElement: { id: "another-reminder" } }, { nativeElement: target }]);
  f.panel.rows.notifyOnChanges();
  await Promise.resolve();
  assert.equal(f.panel.highlightedReminder(), pendingReminder.id);
  assert.deepEqual(scroll.mock.calls[0].arguments, [{ block: "center", behavior: "instant" }]);
  assert.deepEqual(focus.mock.calls[0].arguments, [{ preventScroll: true }]);

  t.mock.timers.tick(4000);
  assert.equal(f.panel.highlightedReminder(), null);
  navigateToSameNotice();
  await Promise.resolve();
  assert.equal(f.panel.highlightedReminder(), pendingReminder.id);
  assert.equal(scroll.mock.callCount(), 2);
  f.http.expectNone(() => true);
});

test("el detalle de servicio carga la nueva orden al navegar desde un aviso y cancela la consulta anterior", (t) => {
  const f = fixture(t, ["orders.view"], "service_orders");
  const params = new BehaviorSubject(convertToParamMap({ id: "primera" }));
  f.route.paramMap = params;
  const page = f.component(OrderDetailPage);
  page.ngOnInit();
  const previous = f.request("GET", "orders/primera");
  params.next(convertToParamMap({ id: "segunda" }));
  assert.equal(previous.cancelled, true);
  assert.equal(page.orderId, "segunda");
  assert.equal(page.order(), null);
  f.request("GET", "orders/segunda").flush({ id: "segunda", status: "in_progress" });
  assert.equal(page.order().id, "segunda");
  assert.equal(page.loading(), false);
});

const previousObservation = {
  id: "1", observation: "Filtro — 2 pza", createdByName: "Eva", createdAt: "2026-12-22T13:00:00Z",
};
const currentObservation = {
  id: "2", observation: "Revisar\n" + "x".repeat(492), createdByName: "Ana", createdAt: "2026-12-23T17:32:00Z",
};

for (const [Page, path, mode] of [
  [OrderDetailPage, "orders/visit", "monetary"],
  [HistoryOrderDetailPage, "history-orders/visit", "simple"],
]) {
  function detail(t) {
    const f = fixture(t, ["orders.view", "orders.edit", "orders.change_status"],
      mode === "simple" ? "history_orders" : "service_orders");
    const user = signal({
      id: "admin", role: "company_admin", companyId: "taller-a",
      subscription: { usable: true, orderAssignment: { enabled: true, workerAccessEnabled: true } },
    });
    f.auth.user = user;
    const page = f.component(Page);
    page.ngOnInit?.();
    const initial = { ...order, mode, workshopTime: "10:35" };
    f.request("GET", path).flush(initial);
    return { ...f, page, initial, user };
  }

  test(path + " actualiza al volver una sola vez, sin carga visible ni consultas periódicas", t => {
    t.mock.timers.enable({ apis: ["setInterval"] });
    const { document, page, http, request, initial } = detail(t);
    const focus = () => document.defaultView.dispatchEvent(new Event("focus"));
    const visibility = () => document.dispatchEvent(new Event("visibilitychange"));
    const show = persisted => document.defaultView.dispatchEvent(
      Object.assign(new Event("pageshow"), { persisted }),
    );
    show(false);
    document.visibilityState = "hidden";
    visibility();
    focus();
    http.expectNone(() => true);
    document.visibilityState = "visible";
    visibility();
    assert.equal(page.showSpinner(), false);
    assert.equal(page.loading(), false);
    assert.equal(page.order(), initial);
    const observations = [previousObservation, currentObservation];
    request("GET", path).flush({ ...initial, observations, workshopTime: "11:15" });
    assert.deepEqual(page.observations(), observations);
    focus();
    show(true);
    assert.equal(page.updatedAt(), "11:15 a. m.");
    t.mock.timers.tick(60000);
    http.expectNone(() => true);
    focus();
    const pending = request("GET", path);
    t.mock.timers.tick(1000);
    visibility();
    pending.flush(null, { status: 503, statusText: "Unavailable" });
    assert.equal(page.error(), "");
    assert.equal(page.updatedAt(), "11:15 a. m.");
    assert.deepEqual(page.observations(), observations);
    t.mock.timers.tick(1000);
    show(true);
    request("GET", path).flush(null, { status: 403, statusText: "Forbidden" });
    assert.equal(page.order(), null);
    assert.ok(page.error());
  });

  test(path + " retira el error de consulta al recuperar conexión en segundo plano", t => {
    const { document, page, request, initial } = detail(t);
    page.refresh();
    request("GET", path).flush(null, { status: 0, statusText: "Offline" });
    assert.ok(page.error());
    document.defaultView.dispatchEvent(new Event("focus"));
    assert.ok(page.error());
    request("GET", path).flush({ ...initial, workshopTime: "11:35" });
    assert.equal(page.error(), "");
    assert.equal(page.updatedAt(), "11:35 a. m.");
  });

  test(path + " una lectura automática no oculta un fallo al guardar el responsable", t => {
    const { document, page, request, initial } = detail(t);
    page.setAssignee("eva");
    request("PATCH", "service-history/" + mode + "/visit/assignee", { assigneeId: "eva" }).flush(
      { message: "No se pudo asignar al responsable." },
      { status: 409, statusText: "Conflict" },
    );
    document.defaultView.dispatchEvent(new Event("focus"));
    request("GET", path).flush({ ...initial, workshopTime: "12:10" });
    assert.equal(page.updatedAt(), "12:10 p. m.");
    assert.equal(page.error(), "No se pudo asignar al responsable.");
  });

  test(path + " no interrumpe ediciones y elimina los listeners al salir", t => {
    const { document, page, http, initial } = detail(t);
    if (mode === "simple") page.edit();
    else page.note.setValue("Borrador");
    document.defaultView.dispatchEvent(new Event("focus"));
    http.expectNone(() => true);
    assert.equal(page.order(), initial);
    for (const [target, name] of [
      [document, "visibilitychange"],
      [document.defaultView, "focus"],
      [document.defaultView, "pageshow"],
    ]) {
      assert.equal(getEventListeners(target, name).length, 1);
      t.after(() => assert.equal(getEventListeners(target, name).length, 0));
    }
  });

  test(path + " actualiza recordatorios en silencio y respeta la edición iniciada durante la espera", async t => {
    const { OrderRemindersPanelComponent } =
      await import("../src/app/features/orders/order-reminders-panel.component.ts");
    const { page, component, request, initial, document } = detail(t);
    const panel = component(OrderRemindersPanelComponent);
    page.reminders = panel;
    panel.orderId = "visit";
    panel.mode = mode;
    panel.ngOnChanges();
    const list = () => request("GET", "order-reminders/" + mode + "/visit");
    list().flush([pendingReminder]);
    document.defaultView.dispatchEvent(new Event("focus"));
    request("GET", path).flush(initial);
    assert.equal(panel.loading(), false);
    panel.openEditor(pendingReminder);
    list().flush([]);
    assert.ok(panel.editor());
    assert.deepEqual(panel.reminders(), [pendingReminder]);
  });

  test(path + " cambia la hora local solo tras consultar con éxito y la borra al cambiar de taller", t => {
    const { page, request, initial, user, auth } = detail(t);
    assert.equal(page.updatedAt(), "10:35 a. m.");
    page.refresh();
    assert.equal(page.refreshing(), true);
    request("GET", path).flush(null, { status: 503, statusText: "Unavailable" });
    assert.equal(page.updatedAt(), "10:35 a. m.");
    assert.equal(page.refreshing(), false);
    for (const [workshopTime, label] of [["12:01", "12:01 p. m."], ["22:35", "10:35 p. m."], ["00:09", "12:09 a. m."]]) {
      page.refresh();
      request("GET", path).flush({ ...initial, workshopTime });
      assert.equal(page.updatedAt(), label);
      assert.equal(page.error(), "");
    }
    user.set({ ...user(), companyId: "otro" });
    auth.contextUpdated.next();
    assert.equal(page.updatedAt(), "");
    request("GET", path).flush(null, { status: 403, statusText: "Forbidden" });
    assert.equal(page.updatedAt(), "");
  });

  test(path + " actualiza todo el detalle y los recordatorios sin duplicar consultas", async t => {
    const { page, request, auth, component, initial } = detail(t);
    const { OrderRemindersPanelComponent } =
      await import("../src/app/features/orders/order-reminders-panel.component.ts");
    const panel = component(OrderRemindersPanelComponent);
    panel.orderId = "visit";
    panel.mode = mode;
    page.reminders = panel;
    panel.ngOnChanges();
    const reminders = () => request("GET", "order-reminders/" + mode + "/visit");
    reminders().flush([]);
    page.refresh();
    page.refresh();
    auth.contextUpdated.next();
    assert.equal(page.refreshing(), true);
    assert.equal(page.loading(), false);
    assert.equal(page.order(), initial);
    const updated = {
      ...initial, status: "completed", paymentStatus: "paid", isPaid: true,
      assignee: { id: "a", fullName: "Ana" },
      observations: [previousObservation, currentObservation],
    };
    request("GET", path).flush(updated);
    reminders().flush([pendingReminder]);
    assert.deepEqual(page.order(), updated);
    assert.deepEqual(page.observations(), updated.observations);
    assert.deepEqual(panel.reminders(), [pendingReminder]);
    if (mode === "monetary") assert.equal(page.statusSelection.value, "completed");
    panel.openEditor(pendingReminder);
    page.refresh();
    assert.ok(panel.editor());
    assert.equal(page.refreshing(), false);
  });

  test(path + " conserva borradores iniciados durante la consulta y al renovar sesión", t => {
    const { page, auth, request, initial } = detail(t);
    page.refresh();
    const late = request("GET", path);
    if (mode === "simple") {
      page.edit();
      page.draft.set("Trabajo pendiente");
      page.intake.controls.mileageKm.setValue("43210");
    } else page.note.setValue("Nota pendiente");
    late.flush({ ...initial, status: "completed", workshopTime: "11:45" });
    assert.equal(page.updatedAt(), "10:35 a. m.");
    auth.contextUpdated.next();
    page.refresh();
    assert.equal(page.order(), initial);
    if (mode === "simple") {
      assert.equal(page.editing(), true);
      assert.equal(page.draft(), "Trabajo pendiente");
      assert.equal(page.intake.controls.mileageKm.value, "43210");
    } else assert.equal(page.note.value, "Nota pendiente");
  });

  test(path + " respeta la selección del responsable y la edición de contactos", t => {
    const { page, http } = detail(t);
    page.assignee = { draft: () => "ana", value: () => "" };
    page.refresh();
    page.assignee = undefined;
    page.contacts = [{ loading: () => false, editingClient: () => ({ id: "c" }) }];
    page.refresh();
    http.expectNone(() => true);
  });

  test(path + " confirma solo el responsable sin descartar borradores ni aplicar lecturas anteriores", t => {
    const { page, request, http, initial } = detail(t);
    const eva = { id: "eva", fullName: "Eva", isActive: true };
    page.refresh(true);
    const stale = request("GET", path);
    page.assignee = { draft: () => eva.id, options: () => [eva] };
    if (mode === "simple") page.reminders = { editor: signal({ message: "Revisar frenos" }) };
    else page.note.setValue("Nota pendiente");
    page.setAssignee(eva.id);
    assert.equal(stale.cancelled, true);
    request("PATCH", "service-history/" + mode + "/visit/assignee", { assigneeId: eva.id })
      .flush(null, { status: 204, statusText: "No Content" });
    assert.deepEqual(page.order(), { ...initial, assignee: eva });
    if (mode === "simple") assert.equal(page.reminders.editor().message, "Revisar frenos");
    else assert.equal(page.note.value, "Nota pendiente");
    http.expectNone(() => true);
  });

  test(path + " descarta una asignación en curso si se retira la función de la suscripción", t => {
    const { page, request, user, auth, initial } = detail(t);
    const eva = { id: "eva", fullName: "Eva", isActive: true };
    page.assignee = { draft: () => eva.id, options: () => [eva] };
    page.setAssignee(eva.id);
    const pending = request("PATCH", "service-history/" + mode + "/visit/assignee", { assigneeId: eva.id });
    user.set({ ...user(), subscription: { usable: true, orderAssignment: { enabled: false } } });
    auth.contextUpdated.next();
    assert.equal(pending.cancelled, true);
    request("GET", path).flush({ ...initial, assignee: null });
    assert.equal(page.canAssign(), false);
    assert.equal(page.notice(), "");
    assert.equal(page.saving(), false);
  });

  test(path + " prioriza guardar y cancela operaciones al cambiar de taller", t => {
    const { page, auth, request, initial, user } = detail(t);
    page.refresh();
    const stale = request("GET", path);
    if (mode === "simple") page.pay("paid");
    else page.changePaymentStatus();
    assert.equal(stale.cancelled, true);
    page.refresh();
    auth.contextUpdated.next();
    assert.equal(page.saving(), true);
    const save = request("PATCH", path + "/payment-status",
      mode === "simple" ? { paymentStatus: "paid" } : { isPaid: true });
    user.set({ ...user(), companyId: "taller-b" });
    auth.contextUpdated.next();
    assert.equal(save.cancelled, true);
    assert.equal(page.order(), null);
    assert.equal(page.saving(), false);
    request("GET", path).flush({ ...initial, folio: "Otro taller" });
    assert.equal(page.order().folio, "Otro taller");
  });

  test(path + " conserva el detalle ante fallos de red y lo descarta al perder acceso", t => {
    const { page, request, initial } = detail(t);
    page.refresh();
    request("GET", path).flush(null, { status: 503, statusText: "Unavailable" });
    assert.equal(page.order(), initial);
    assert.equal(page.refreshing(), false);
    assert.ok(page.error());
    page.refresh();
    request("GET", path).flush(null, { status: 403, statusText: "Forbidden" });
    assert.equal(page.order(), null);
    assert.ok(page.error());
  });
}

async function reminderBellFixture(t, permissions = ["orders.view"]) {
  const { OrderReminderNotificationsComponent } =
    await import("../src/app/features/orders/order-reminder-notifications.component.ts");
  const f = fixture(t, permissions);
  const user = signal({
    id: "u",
    role: "user",
    companyId: "local-a",
    mustChangePassword: false,
    permissions,
    subscription: { planCode: "history" },
  });
  f.auth.user = user;
  f.auth.hasPermission = (permission) =>
    user().permissions.includes(permission);
  f.auth.hasFeature = (feature) =>
    feature ===
    (user().subscription.planCode === "history"
      ? "history_orders"
      : "service_orders");
  const bell = f.component(OrderReminderNotificationsComponent);
  bell.ngOnInit();
  const feed = () => f.request("GET", "order-reminders/notifications");
  return { ...f, bell, user, feed };
}

const emptyReminderFeed = {
  localDate: "2028-02-29",
  upcomingFrom: "2028-03-07",
  dueCount: 0,
  today: [],
  overdue: [],
  pending: [],
  upcoming: [],
};

test("la fecha nueva de la campana actualiza el detalle que sigue abierto", async (t) => {
  const { OrderReminderNotificationsComponent } = await import(
    "../src/app/features/orders/order-reminder-notifications.component.ts"
  );
  const f = await reminderPanelFixture(t, ["orders.view"]);
  const nextWeek = { ...pendingReminder, id: "next-week", dueOn: "2028-03-07", timing: "upcoming" };
  f.request("GET", f.path).flush([pendingReminder, nextWeek]);
  const bell = f.component(OrderReminderNotificationsComponent);
  bell.ngOnInit();
  f.request("GET", "order-reminders/notifications").flush(emptyReminderFeed);
  assert.equal(f.panel.statusLabel(pendingReminder), "Pendiente");
  assert.equal(f.panel.statusLabel(nextWeek), "Próximo");
  bell.refreshOnReturn();
  f.request("GET", "order-reminders/notifications").flush({
    ...emptyReminderFeed,
    localDate: "2028-03-01",
    upcomingFrom: "2028-03-08",
  });
  assert.equal(f.panel.statusLabel(pendingReminder), "Vencido");
  assert.equal(f.panel.statusLabel(nextWeek), "Pendiente");
  assert.equal(f.orders.reminderCalendarFor("otro-taller"), undefined);
  f.http.expectNone((r) => r.method !== "GET");
});

function notification(id, mode, dueOn) {
  return {
    id,
    dueOn,
    message: "Revisar frenos",
    order: { id: `order-${id}`, mode, folio: "2", externalFolio: null },
    customer: { id: "c", displayName: "Cliente prueba" },
    vehicle: {
      id: "v",
      brandName: "Marca",
      modelName: "Modelo",
      year: 2020,
      licensePlate: null,
    },
  };
}

test("la campana separa los contadores de vencidos y pendientes y abre la orden sin resolver el aviso", async (t) => {
  const f = await reminderBellFixture(t);
  const today = notification("today", "simple", "2028-02-29");
  const overdue = notification("overdue", "monetary", "2028-02-28");
  const pending = notification("pending", "simple", "2028-03-06");
  const upcoming = notification("upcoming", "monetary", "2028-03-07");
  const feed = {
    ...emptyReminderFeed,
    dueCount: 1,
    today: [today],
    overdue: [overdue],
    pending: [pending],
    upcoming: [upcoming],
  };
  f.feed().flush(feed);
  assert.equal(f.bell.dueCount(), 1);
  assert.equal(f.bell.pendingCount(), 2);
  assert.equal(f.bell.bellLabel(), "Notificaciones, 1 recordatorio vencido, 2 recordatorios pendientes");
  assert.deepEqual(
    f.bell.groups().map(({ label, items }) => [label, items.map(({ id }) => id)]),
    [["Vencidos", ["overdue"]], ["Pendientes", ["today", "pending"]], ["Próximos", ["upcoming"]]],
  );
  assert.deepEqual(f.bell.orderLink(today.order), ["/history", "order-today"]);
  assert.deepEqual(f.bell.orderLink(overdue.order), [
    "/history/service",
    "order-overdue",
  ]);
  f.user.update((user) => ({
    ...user,
    subscription: { planCode: "essential" },
  }));
  assert.deepEqual(f.bell.orderLink(overdue.order), [
    "/orders",
    "order-overdue",
  ]);
  f.auth.contextUpdated.next();
  f.feed().flush(feed);
  const dialog = {
    open: false,
    showModal() {
      this.open = true;
    },
    close() {
      this.open = false;
    },
  };
  f.bell.dialog = { nativeElement: dialog };
  f.bell.open();
  assert.equal(dialog.open, true);
  f.feed().flush(feed);
  f.bell.close();
  assert.equal(dialog.open, false);
  assert.equal(f.bell.dueCount(), 1);
  assert.equal(f.bell.pendingCount(), 2);
  f.http.expectNone((r) => r.method !== "GET");
});

test("la campana actualiza al regresar o guardar cambios confirmados, incluso desde el alta de una orden", async (t) => {
  const f = await reminderBellFixture(t);
  f.feed().flush(emptyReminderFeed);
  f.document.visibilityState = "hidden";
  f.bell.refreshOnReturn();
  f.http.expectNone(() => true);
  f.document.visibilityState = "visible";
  f.bell.refreshOnReturn();
  const onReturn = f.feed();
  f.bell.refreshOnReturn();
  f.http.expectNone(() => true);
  const item = notification("1", "simple", "2028-02-29");
  onReturn.flush({ ...emptyReminderFeed, today: [item] });
  assert.equal(f.bell.dueCount(), 0);
  assert.equal(f.bell.pendingCount(), 1);
  assert.equal(f.bell.bellLabel(), "Notificaciones, 1 recordatorio pendiente");
  assert.equal(f.bell.groups()[0].label, "Pendientes");
  const nextDay = {
    ...emptyReminderFeed,
    localDate: "2028-03-01",
    upcomingFrom: "2028-03-08",
  };
  f.bell.refreshOnReturn();
  f.feed().flush({ ...nextDay, dueCount: 1, overdue: [item] });
  assert.equal(f.bell.dueCount(), 1);
  assert.equal(f.bell.pendingCount(), 0);
  assert.equal(f.bell.bellLabel(), "Notificaciones, 1 recordatorio vencido");
  assert.equal(f.bell.groups()[0].label, "Vencidos");
  f.orders
    .resolveOrderReminder("simple", item.order.id, item.id, "attended")
    .subscribe();
  f.request("PATCH", "order-reminders/simple/order-1/1/status", {
    status: "attended",
  }).flush({ id: item.id });
  f.feed().flush(nextDay);
  assert.equal(f.bell.dueCount(), 0);
  assert.equal(f.bell.pendingCount(), 0);
  assert.equal(f.bell.bellLabel(), "Notificaciones");
  const reminder = { message: item.message, dueOn: item.dueOn };
  f.orders.createHistoryOrder("c", "v", "Revisión", {}, reminder).subscribe();
  f.request("POST", "history-orders", {
    customerId: "c",
    vehicleId: "v",
    workPerformed: "Revisión",
    reminder,
  }).flush({ id: item.order.id });
  f.feed().flush({ ...nextDay, dueCount: 1, overdue: [item] });
  assert.equal(f.bell.dueCount(), 1);
  f.orders
    .updateOrderReminder("simple", item.order.id, item.id, reminder)
    .subscribe({ error: () => {} });
  f.request("PATCH", "order-reminders/simple/order-1/1", reminder).flush(null, {
    status: 409,
    statusText: "Conflict",
  });
  f.http.expectNone(() => true);
});

test("la campana descarta peticiones y avisos al perder acceso o cambiar de taller", async (t) => {
  const denied = await reminderBellFixture(t, []);
  assert.equal(denied.bell.canView(), false);
  denied.http.expectNone(() => true);
  const f = await reminderBellFixture(t);
  const item = notification("1", "simple", "2028-02-28");
  const today = notification("2", "simple", "2028-02-29");
  f.feed().flush({ ...emptyReminderFeed, dueCount: 1, overdue: [item], today: [today] });
  f.bell.refresh();
  const pending = f.feed();
  f.user.update((user) => ({ ...user, companyId: "local-b" }));
  assert.equal(f.bell.dueCount(), 0);
  assert.equal(f.bell.pendingCount(), 0);
  f.auth.contextUpdated.next();
  assert.equal(pending.cancelled, true);
  f.feed().flush(emptyReminderFeed);
  f.user.update((user) => ({ ...user, permissions: [] }));
  f.auth.contextUpdated.next();
  assert.equal(f.bell.canView(), false);
  assert.equal(f.bell.feed(), null);
  f.http.expectNone(() => true);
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
  assert.equal(page.paymentError(), "Error de actualización");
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
  }).flush({ ...updated, status: "completed", paymentStatus: "paid", actions: { ...order.actions, edit: false, allowedStatuses: ["in_progress", "cancelled"] } });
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

for (const [Page, path, mode, feature] of [
  [OrderDetailPage, "orders/visit", "monetary", "service_orders"],
  [HistoryOrderDetailPage, "history-orders/visit", "simple", "history_orders"],
  [HistoryOrderDetailPage, "history-orders/visit", "simple", "service_orders"],
  [HistoryOrderDetailPage, "service-history/visit", "monetary", "history_orders"],
]) {
  const context = path + " en " + feature;
  const endpoint = "service-history/" + mode + "/visit/assignee";
  const ana = { id: "ana", fullName: "Ana", isActive: true };
  const eva = { id: "eva", fullName: "Eva", isActive: true };

  function assignedDetail(t, { permission = true, enabled = true, required = false } = {}) {
    const projection = path.startsWith("service-history/");
    const f = fixture(t, permission ? ["orders.view", "orders.edit"] : ["orders.view"],
      feature, { serviceProjection: projection });
    f.auth.user = signal({
      id: "admin", companyId: "taller-a", role: "admin",
      subscription: { usable: true, orderAssignment: { enabled, assigneeRequired: required } },
    });
    const page = f.component(Page);
    page.ngOnInit?.();
    const initial = {
      ...order, mode, status: "completed", assignee: null,
      ...(projection ? { view: "service_history", paymentStatus: null, actions: undefined }
        : mode === "simple" ? { paymentStatus: "paid", actions: { ...order.actions, edit: false } }
        : { isPaid: true }),
    };
    f.request("GET", path).flush(initial);
    return { ...f, page, initial };
  }

  test(context + " asigna, reemplaza y quita al responsable sin editar una orden cerrada", t => {
    const { page, request, initial, http } = assignedDetail(t);
    assert.equal(page.canAssign(), true);
    assert.equal(page.canEdit?.() ?? page.editable(), false);
    for (const person of [ana, eva, null]) {
      const value = person?.id ?? "";
      page.assignee = { draft: () => value, options: () => [ana, eva], load() {} };
      page.setAssignee(value);
      page.setAssignee(value);
      const patch = request("PATCH", endpoint, { assigneeId: person?.id ?? null });
      assert.equal(page.saving(), true);
      patch.flush(null, { status: 204, statusText: "No Content" });
      assert.equal(page.order().assignee, person);
      assert.equal(page.notice(), "Responsable actualizado.");
      assert.equal(page.saving(), false);
      request("GET", path).flush({ ...initial, assignee: person });
      assert.deepEqual(page.order(), { ...initial, assignee: person });
      page.setAssignee(value);
      http.expectNone(() => true);
    }
  });

  test(context + " bloquea canceladas, falta de permiso, suscripción deshabilitada y retiro obligatorio", t => {
    for (const settings of [{ permission: false }, { enabled: false }]) {
      const { page, http } = assignedDetail(t, settings);
      assert.equal(page.canAssign(), false);
      page.setAssignee("ana");
      http.expectNone(() => true);
    }
    const { page, initial, http, request } = assignedDetail(t, { required: true });
    page.order.set({ ...initial, status: "cancelled" });
    assert.equal(page.canAssign(), false);
    page.setAssignee("ana");
    page.order.set({ ...initial, status: "in_progress", assignee: ana });
    assert.equal(page.canAssign(), true);
    page.setAssignee("");
    http.expectNone(() => true);
    page.setAssignee("eva");
    request("PATCH", endpoint, { assigneeId: "eva" }).flush(null, { status: 204, statusText: "No Content" });
    request("GET", path).flush({ ...initial, assignee: eva });
    assert.equal(page.order().assignee.id, "eva");
  });
}

test("una visita monetaria anterior sin autorización usa únicamente la proyección de consulta", (t) => {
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
    actions: undefined,
    paymentStatus: null,
    workPerformed: "Cambio de bomba\nRevisión de mangueras",
  };
  f.request("GET", "service-history/visit").flush(visit);
  page.refresh();
  f.request("GET", "service-history/visit").flush(visit);
  assert.deepEqual(page.order(), visit);
  assert.equal(page.canEdit(), false);
  assert.equal(page.canPay(), false);
  assert.deepEqual(page.transitions(), []);
  page.edit();
  page.pay("paid");
  page.changeStatus("completed");
});

function previousService(t, overrides = {}, {
  permissions = ["orders.view", "orders.edit", "orders.manage_payment", "orders.change_status"],
  feature = "history_orders", trackStatus = true,
} = {}) {
  const f = fixture(t, permissions, feature, { serviceProjection: true });
  const user = f.auth.user();
  f.auth.user = signal({ ...user, subscription: { ...user.subscription, historyTrackOperationalStatus: trackStatus } });
  const page = f.component(HistoryOrderDetailPage);
  const visit = {
    id: "visit", mode: "monetary", view: "service_history", folio: "75", status: "in_progress",
    paymentStatus: null, externalFolio: "A-75", mileageKm: 58000, workPerformed: "Frenos\nAceite",
    actions: { edit: true, changePayment: false, allowedStatuses: [] },
    ...overrides,
  };
  f.request("GET", "service-history/visit").flush(visit);
  return { ...f, page, visit };
}

test("Historial corrige solo el servicio anterior y actualiza la proyección tras un 204", t => {
  const { page, visit, request, http } = previousService(t, {}, { trackStatus: false });
  assert.equal(page.canEdit(), true);
  assert.equal(page.editRestriction(), "");
  assert.equal(page.relatedRecordsEditable(), false);
  assert.equal(page.showStatus(), false);
  assert.equal(page.showPayment(), false);
  assert.equal(page.canPay(), false);
  assert.deepEqual(page.transitions(), []);
  page.pay("paid");
  page.changeStatus("completed");
  page.edit();
  assert.equal(page.draft(), visit.workPerformed);
  assert.deepEqual(page.intake.getRawValue(), { externalFolio: "A-75", mileageKm: "58000" });
  page.intake.patchValue({ externalFolio: "  B   16  ", mileageKm: "0" });
  page.draft.set("  Cambio de aceite\nRevisión  ");
  page.refresh();
  page.saveWork();
  page.saveWork();
  const changes = { externalFolio: "B 16", mileageKm: 0, workPerformed: "Cambio de aceite\nRevisión" };
  request("PATCH", "service-history/monetary/visit", changes).flush(null, { status: 204, statusText: "No Content" });
  assert.equal(page.editing(), false);
  assert.equal(page.notice(), "Servicio actualizado.");
  assert.deepEqual(page.order(), { ...visit, ...changes });
  request("GET", "service-history/visit").flush({ ...visit, ...changes, actions: undefined, workshopTime: "14:15" });
  assert.equal(page.canEdit(), false);
  assert.equal(page.updatedAt(), "2:15 p. m.");
  http.expectNone(() => true);
});

test("editar la entrada no reemplaza un trabajo original extenso ni envía campos sin cambios", t => {
  const { page, visit, request, http } = previousService(t, { workPerformed: "Concepto\n".repeat(500) });
  page.edit();
  page.saveWork();
  assert.equal(page.editing(), false);
  http.expectNone(() => true);
  page.edit();
  page.intake.patchValue({ externalFolio: "", mileageKm: "" });
  page.saveWork();
  request("PATCH", "service-history/monetary/visit", { externalFolio: null, mileageKm: null })
    .flush(null, { status: 204, statusText: "No Content" });
  request("GET", "service-history/visit").flush(null, { status: 0, statusText: "Offline" });
  assert.deepEqual(page.order(), { ...visit, externalFolio: null, mileageKm: null });
  assert.equal(page.editing(), false);
  assert.ok(page.error());
});

test("la corrección valida la entrada, protege errores y conserva el borrador para reintentar", t => {
  const { page, visit, http, request } = previousService(t);
  page.edit();
  for (const text of ["   ", "a\u0000b", "a".repeat(4001)]) {
    page.draft.set(text);
    page.saveWork();
    assert.equal(page.validDraft(), false);
  }
  page.draft.set("a".repeat(4000));
  assert.equal(page.validDraft(), true);
  page.intake.controls.mileageKm.setValue("2147483648");
  page.saveWork();
  page.intake.patchValue({ mileageKm: "58000", externalFolio: "f".repeat(51) });
  page.saveWork();
  http.expectNone(() => true);
  page.intake.controls.externalFolio.setValue(visit.externalFolio);
  page.draft.set("Solo trabajo");
  page.saveWork();
  const patch = () => request("PATCH", "service-history/monetary/visit", { workPerformed: "Solo trabajo" });
  patch().flush({ message: "Pagada, importe 500" }, { status: 400, statusText: "Bad Request" });
  assert.ok(page.workError());
  assert.doesNotMatch(page.workError(), /pagada|importe|500/i);
  assert.equal(page.order(), visit);
  assert.equal(page.editing(), true);
  assert.equal(page.draft(), "Solo trabajo");
  page.saveWork();
  patch().flush(null, { status: 204, statusText: "No Content" });
  request("GET", "service-history/visit").flush({ ...visit, workPerformed: "Solo trabajo" });
  assert.equal(page.workError(), "");
});

test("el motivo de bloqueo solo menciona el estatus cuando el taller puede verlo", t => {
  for (const status of ["completed", "cancelled"]) {
    const { page } = previousService(t, { status, actions: undefined });
    assert.match(page.editRestriction(), status === "completed" ? /terminada/ : /cancelada/);
  }
  for (const status of ["completed", "cancelled", "in_progress"]) {
    const { page, http } = previousService(t, { status, actions: undefined }, { trackStatus: false });
    assert.ok(page.editRestriction());
    assert.doesNotMatch(page.editRestriction(), /terminada|cancelada|pag|importe|costo|precio/i);
    page.edit();
    page.saveWork();
    assert.equal(page.editing(), false);
    http.expectNone(() => true);
  }
  const viewer = previousService(t, {}, { permissions: ["orders.view"] });
  assert.match(viewer.page.editRestriction(), /permiso/);
  const essential = previousService(t, {}, { feature: "service_orders" });
  assert.equal(essential.page.canEdit(), false);
  assert.match(essential.page.editRestriction(), /Órdenes/);
});

test("cambiar de taller cancela la corrección anterior y elimina el borrador", t => {
  const { auth, page, request } = previousService(t);
  page.edit();
  page.draft.set("Borrador");
  page.saveWork();
  const patch = request("PATCH", "service-history/monetary/visit", { workPerformed: "Borrador" });
  auth.user.update(user => ({ ...user, companyId: "otro" }));
  auth.contextUpdated.next();
  assert.equal(patch.cancelled, true);
  assert.equal(page.order(), null);
  assert.equal(page.draft(), "");
  assert.equal(page.editing(), false);
  request("GET", "service-history/visit").flush(null, { status: 404, statusText: "Not Found" });
});

test("Historial valida el kilometraje y envía cero y el folio normalizado", (t) => {
  const f = fixture(t, ["orders.create"]);
  const page = f.component(OrderWizardPage);
  page.orderForm.patchValue({ customerId: "c", vehicleId: "v" });
  page.work.set("Afinación");
  page.goTo(3);
  for (const value of ["-1", "1.5", "2147483648", "abc"]) {
    page.intake.controls.mileageKm.setValue(value);
    page.saveHistory();
    assert.equal(page.intake.invalid, true);
    assert.equal(page.saving(), false);
  }
  page.intake.controls.mileageKm.setValue("2147483647");
  assert.equal(page.intake.valid, true);
  page.intake.patchValue({ mileageKm: "0", externalFolio: "  T   08 " });
  page.saveHistory();
  f.request("POST", "history-orders", {
    customerId: "c",
    vehicleId: "v",
    workPerformed: "Afinación",
    mileageKm: 0,
    externalFolio: "T 08",
  }).flush(order);
});

test("editar la entrada simple conserva los demás datos y permite borrarlos", (t) => {
  const f = fixture(t, ["orders.edit"]);
  const page = f.component(HistoryOrderDetailPage);
  const original = { ...order, mileageKm: 0, externalFolio: "T-8" };
  f.request("GET", "history-orders/visit").flush(original);
  page.edit();
  assert.equal(page.intake.controls.mileageKm.value, "0");
  page.intake.controls.mileageKm.setValue("85000");
  page.saveWork();
  f.request("PATCH", "history-orders/visit", { mileageKm: 85000 }).flush({
    ...original,
    mileageKm: 85000,
  });
  page.edit();
  page.intake.patchValue({ externalFolio: "", mileageKm: "" });
  page.saveWork();
  f.request("PATCH", "history-orders/visit", {
    externalFolio: null,
    mileageKm: null,
  }).flush(order);
});

test("el asistente monetario conserva conceptos y precios al crear y editar la entrada", (t) => {
  const f = fixture(t, ["orders.create"], "service_orders");
  const page = f.component(OrderWizardPage);
  page.orderForm.patchValue({ customerId: "c", vehicleId: "v" });
  page.intake.patchValue({ externalFolio: "T-9", mileageKm: "82400" });
  page.items
    .at(0)
    .patchValue({ description: "Afinación", quantity: 2, unitPrice: 150 });
  const item = {
    itemId: undefined,
    productServiceId: null,
    kind: "service",
    description: "Afinación",
    affectsOrderTotal: true,
    quantity: 2,
    unitPrice: 150,
    unitCost: null,
  };
  page.saveOrder();
  f.request("POST", "orders", {
    customerId: "c",
    vehicleId: "v",
    items: [item],
    externalFolio: "T-9",
    mileageKm: 82400,
  }).flush({ id: "o" });
  const edit = fixture(t, ["orders.edit"], "service_orders", {}, "o");
  const editor = edit.component(OrderWizardPage);
  editor.hydrateOrder({
    folio: "1",
    externalFolio: "T-9",
    mileageKm: 82400,
    customer: { id: "c" },
    vehicle: { id: "v" },
    items: [{ ...item, id: "i", unitCost: null }],
  });
  assert.equal(editor.intake.controls.mileageKm.value, "82400");
  editor.intake.controls.mileageKm.setValue("");
  editor.saveOrder();
  edit
    .request("PATCH", "orders/o", {
      customerId: "c",
      vehicleId: "v",
      items: [{ ...item, itemId: "i" }],
      mileageKm: null,
    })
    .flush({ id: "o" });
});

test("el kilometraje de cada fila solo usa cursiva cuando falta la lectura", async () => {
  const { OrderListVehicleComponent } = await import(
    "../src/app/features/orders/order-list-vehicle.component.ts"
  );
  const cell = new OrderListVehicleComponent();
  const vehicle = { year: 2020, color: "Gris" };
  for (const [order, label, italic] of [
    [{ vehicle, mileageKm: 82400 }, "82\u00a0400 km", false],
    [{ vehicle, mileageKm: 120000 }, "120\u00a0000 km", false],
    [{ vehicle, mileageKm: 1500 }, "1\u00a0500 km", false],
    [{ vehicle, mileageKm: 1000000 }, "1\u00a0000\u00a0000 km", false],
    [{ vehicle, mileageKm: 0 }, "0 km", false],
    [{ vehicle, mileageKm: null }, "KM no especificados", true],
    [{ vehicle }, "KM no especificados", true],
  ]) {
    cell.order = order;
    assert.equal(cell.mileageLabel, label);
    assert.equal(cell.missingMileage, italic);
  }
});

test("cancelación confirmada, fallo de estatus y bloqueo de envíos duplicados", (t) => {
  const f = fixture(t, ["orders.edit", "orders.change_status", "orders.cancel"]);
  const page = f.component(HistoryOrderDetailPage);
  f.request("GET", "history-orders/visit").flush(order);
  page.changeStatus("cancelled");
  assert.equal(page.saving(), false);
  assert.equal(page.confirmingCancellation(), true);
  page.closeCancellation();
  assert.equal(page.confirmingCancellation(), false);
  assert.equal(page.order().status, "in_progress");
  page.confirmCancellation();
  page.changeStatus("cancelled");
  page.confirmCancellation();
  page.confirmCancellation();
  page.closeCancellation();
  assert.equal(page.confirmingCancellation(), true);
  page.changeStatus("completed");
  page.pay("paid");
  f.request("POST", "history-orders/visit/status", { status: "cancelled" })
    .flush({ message: "No se pudo cancelar" }, { status: 500, statusText: "Error" });
  assert.equal(page.order().status, "in_progress");
  assert.equal(page.order().paymentStatus, "pending");
  assert.equal(page.statusError(), "No se pudo cancelar");
  assert.equal(page.paymentError(), "");
  assert.equal(page.confirmingCancellation(), true);
  page.confirmCancellation();
  f.request("POST", "history-orders/visit/status", { status: "cancelled" })
    .flush({ ...order, status: "cancelled" });
  assert.equal(page.statusError(), "");
  assert.equal(page.confirmingCancellation(), false);
  assert.equal(page.order().paymentStatus, "pending");
});

test("los selectores mantienen el valor confirmado mientras guarda y después de un error", (t) => {
  const f = fixture(t, ["orders.edit"]);
  const page = f.component(HistoryOrderDetailPage);
  f.request("GET", "history-orders/visit").flush(order);
  const select = { value: "deposit" };
  page.selectPayment(select);
  assert.equal(select.value, "pending");
  assert.equal(page.order().paymentStatus, "pending");
  f.request("PATCH", "history-orders/visit/payment-status", { paymentStatus: "deposit" })
    .flush({ message: "Falló el pago" }, { status: 500, statusText: "Error" });
  assert.equal(page.order().paymentStatus, "pending");
  assert.equal(page.paymentError(), "Falló el pago");
  page.changeStatus("cancelled");
  assert.equal(page.saving(), false);
});

test("el trabajo se expande solo si supera cuatro líneas y se adapta al ancho disponible", async (t) => {
  const { WorkPreviewComponent } = await import(
    "../src/app/features/history/work-preview.component.ts"
  );
  let resize;
  let measure;
  let disconnected = false;
  const previous = Object.fromEntries(
    ["ResizeObserver", "requestAnimationFrame", "cancelAnimationFrame", "getComputedStyle"]
      .map((key) => [key, globalThis[key]]),
  );
  t.after(() => Object.assign(globalThis, previous));
  globalThis.ResizeObserver = class {
    constructor(callback) { resize = callback; }
    observe() {}
    disconnect() { disconnected = true; }
  };
  globalThis.requestAnimationFrame = (callback) => { measure = callback; return 1; };
  globalThis.cancelAnimationFrame = () => { measure = undefined; };
  globalThis.getComputedStyle = () => ({ lineHeight: "24px" });
  const preview = new WorkPreviewComponent();
  const element = { scrollHeight: 24 };
  preview.content = { nativeElement: element };
  preview.text = "Revisión general";
  preview.ngAfterViewInit();
  measure();
  assert.equal(preview.overflows(), false);
  preview.toggle();
  assert.equal(preview.expanded(), false);
  element.scrollHeight = 96;
  resize(); measure();
  assert.equal(preview.overflows(), false);
  preview.text = "Primera línea\nSegunda línea\nTercera línea\nCuarta línea\nQuinta línea";
  preview.ngOnChanges();
  element.scrollHeight = 120;
  measure();
  assert.equal(preview.overflows(), true);
  preview.toggle();
  assert.equal(preview.expanded(), true);
  assert.equal(preview.text.split("\n").length, 5);
  preview.toggle();
  assert.equal(preview.expanded(), false);
  preview.toggle();
  // A wider viewport can make the complete text fit in four lines.
  element.scrollHeight = 72;
  resize(); measure();
  assert.equal(preview.overflows(), false);
  assert.equal(preview.expanded(), false);
  // A narrower viewport needs the expansion control again.
  element.scrollHeight = 144;
  resize(); measure();
  assert.equal(preview.overflows(), true);
  preview.toggle();
  preview.text = "Otro trabajo";
  preview.ngOnChanges();
  assert.equal(preview.expanded(), false);
  preview.ngOnDestroy();
  assert.equal(disconnected, true);
  assert.equal(measure, undefined);
});

test("la captura de kilometraje agrupa miles y conserva valores sin separadores para validar y guardar", async (t) => {
  const { ElementRef } = await import("@angular/core");
  const { MileageInputDirective } = await import("../src/app/features/orders/mileage-input.directive.ts");
  const { OrderIntakeForm } = await import("../src/app/features/orders/order-intake-fields.component.ts");
  const input = { value: "", selectionStart: 0, disabled: false, setSelectionRange(start) { this.selectionStart = start; } };
  const injector = createEnvironmentInjector([{ provide: ElementRef, useValue: { nativeElement: input } }]);
  t.after(() => injector.destroy());
  const accessor = runInInjectionContext(injector, () => new MileageInputDirective());
  const form = new OrderIntakeForm();
  accessor.registerOnChange((value) => form.controls.mileageKm.setValue(value));
  accessor.registerOnTouched(() => form.controls.mileageKm.markAsTouched());
  const type = (value, position = value.length, inputType = "insertText") => {
    input.value = value; input.selectionStart = position; accessor.input({ inputType });
  };
  for (const [raw, display] of [["220000", "220 000"], ["1320432", "1 320 432"], ["34000", "34 000"], ["0", "0"], ["", ""]]) {
    type(raw);
    assert.equal(input.value, display);
    assert.equal(form.controls.mileageKm.value, raw);
    assert.equal(form.invalid, false);
    assert.equal(form.changes().mileageKm ?? null, raw === "" ? null : Number(raw));
  }
  type("1\u00a0320\u00a0432");
  assert.equal(input.value, "1 320 432");
  assert.equal(form.changes().mileageKm, 1320432);
  accessor.writeValue("220000");
  type("220000", 3, "deleteContentBackward");
  assert.equal(input.value, "22 000");
  assert.equal(input.selectionStart, 2);
  accessor.writeValue("220000");
  type("220000", 3, "deleteContentForward");
  assert.equal(form.controls.mileageKm.value, "22000");
  type("2290 000", 3);
  assert.equal(input.value, "2 290 000");
  assert.equal(input.selectionStart, 4);
  for (const invalid of ["-1", "1.5", "2 147 483 648", "abc"]) {
    type(invalid);
    assert.equal(form.invalid, true);
  }
  accessor.writeValue("85000");
  assert.equal(input.value, "85 000");
  accessor.setDisabledState(true);
  assert.equal(input.disabled, true);
  accessor.blur();
  assert.equal(form.controls.mileageKm.touched, true);
});

test("el único vehículo activo se selecciona sin avanzar y se descartan respuestas de otro cliente", (t) => {
  const responses = new Map();
  const f = fixture(t, ["orders.create"], "history_orders", {}, null, {
    list: (id) => { const response = new Subject(); responses.set(id, response); return response; },
  });
  const page = f.component(OrderWizardPage);
  page.selectClient({ id: "a", displayName: "Cliente A" });
  page.goTo(2);
  responses.get("a").next([{ id: "v1", isActive: true }, { id: "inactive", isActive: false }]);
  assert.equal(page.orderForm.controls.vehicleId.value, "v1");
  assert.equal(page.step(), 2);
  page.goTo(3);
  assert.equal(page.step(), 3);
  page.goTo(2);
  assert.equal(page.orderForm.controls.vehicleId.value, "v1");
  page.selectClient({ id: "b", displayName: "Cliente B" });
  assert.equal(page.orderForm.controls.vehicleId.value, "");
  responses.get("a").next([{ id: "stale", isActive: true }]);
  assert.equal(page.orderForm.controls.vehicleId.value, "");
  responses.get("b").next([{ id: "v2", isActive: true }, { id: "v3", isActive: true }]);
  assert.equal(page.orderForm.controls.vehicleId.value, "");
  page.goTo(3);
  assert.equal(page.step(), 2);
  page.selectVehicle({ id: "v3" });
  assert.equal(page.orderForm.controls.vehicleId.value, "v3");
  assert.equal(page.step(), 2);
  page.selectClient({ id: "c", displayName: "Cliente C" });
  responses.get("c").next([{ id: "inactive", isActive: false }]);
  assert.equal(page.orderForm.controls.vehicleId.value, "");
  assert.equal(page.vehicles().length, 0);
  assert.equal(page.step(), 2);
});

test("editar una tarjeta conserva selección y paso en ambos asistentes", (t) => {
  for (const feature of ["history_orders", "service_orders"]) {
    const f = fixture(t, ["vehicles.edit", "vehicle_catalog.view"], feature);
    const page = f.component(OrderWizardPage);
    const first = { id: "one", isActive: true, licensePlate: null };
    const second = { id: "two", isActive: true, licensePlate: null };
    page.orderForm.patchValue({ customerId: "client", vehicleId: "one" });
    page.vehicles.set([first, second]);
    page.goTo(2);
    page.openVehicleEditor(second);
    assert.equal(page.editingVehicle().vehicle.id, "two");
    assert.equal(page.orderForm.controls.vehicleId.value, "one");
    assert.equal(page.step(), 2);
    page.editingVehicle.set(null);
    assert.equal(page.orderForm.controls.vehicleId.value, "one");
    page.openVehicleEditor(first);
    page.vehicleUpdated({ ...first, licensePlate: "ABC-123", numeroSerie: "1234567890" });
    assert.equal(page.orderForm.controls.vehicleId.value, "one");
    assert.equal(page.selectedVehicle().licensePlate, "ABC-123");
    assert.equal(page.step(), 2);
    assert.equal(page.editingVehicle(), null);
  }
  for (const permissions of [[], ["vehicles.edit"], ["vehicle_catalog.view"]]) {
    const page = fixture(t, permissions).component(OrderWizardPage);
    assert.equal(page.canEditVehicle(), false);
    page.openVehicleEditor({ id: "one" });
    assert.equal(page.editingVehicle(), null);
  }
});

test("el editor compartido conserva validaciones y actualiza placa y serie sin campos no autorizados", async (t) => {
  const { VehicleEditorComponent } = await import("../src/app/features/vehicles/vehicle-editor.component.ts");
  const calls = [];
  const pending = new Subject();
  const vehicle = { id: "v", brandId: "b", modelId: "m", brandName: "Marca", modelName: "Modelo", year: 2020, color: "Gris", numeroSerie: null, licensePlate: null, isActive: true };
  const injector = createEnvironmentInjector([
    { provide: AuthService, useValue: { hasPermission: (p) => ["vehicles.edit", "vehicle_catalog.view"].includes(p), hasFeature: () => true } },
    { provide: VehicleCatalogService, useValue: { listBrands: () => of({ items: [{ id: "b", name: "Marca" }] }), listModels: () => of({ items: [{ id: "m", name: "Modelo" }] }) } },
    { provide: VehiclesService, useValue: { update: (...args) => { calls.push(args); return pending; } } },
  ]);
  t.after(() => injector.destroy());
  const editor = runInInjectionContext(injector, () => new VehicleEditorComponent());
  editor.clientId = "client";
  editor.vehicle = vehicle;
  editor.ngOnInit();
  let saved;
  let closed = 0;
  editor.saved.subscribe((value) => { saved = value; });
  editor.closed.subscribe(() => closed++);
  editor.form.controls.numeroSerie.setValue("123");
  editor.save();
  assert.equal(calls.length, 0);
  editor.form.patchValue({ numeroSerie: "abcd123456", licensePlate: "abc-123" });
  editor.formatNumeroSerie();
  editor.formatPlate();
  editor.save();
  editor.save();
  editor.closeEditor();
  assert.equal(closed, 0);
  assert.deepEqual(calls, [["client", "v", { brandId: "b", modelId: "m", year: 2020, color: "Gris", numeroSerie: "ABCD123456", licensePlate: "ABC-123" }]]);
  const updated = { ...vehicle, numeroSerie: "ABCD123456", licensePlate: "ABC-123" };
  pending.next(updated);
  pending.complete();
  assert.deepEqual(saved, updated);
  assert.equal(editor.saving(), false);
  editor.closeEditor();
  assert.equal(closed, 1);
});

test("guardar o cancelar la edición conserva todos los datos de la orden y descarta respuestas antiguas", (t) => {
  for (const feature of ["history_orders", "service_orders"]) {
    const page = fixture(t, ["vehicles.edit", "vehicle_catalog.view"], feature).component(OrderWizardPage);
    const selected = { id: "one", isActive: true, licensePlate: "ORIGINAL" };
    const other = { id: "two", isActive: true, licensePlate: null };
    page.selectClient({ id: "a", displayName: "Cliente A" });
    page.vehicles.set([selected, other]);
    page.selectVehicle(selected);
    page.work.set("Trabajo capturado\nSegunda línea");
    page.intake.patchValue({ externalFolio: "F-123", mileageKm: "120000" });
    if (!page.simple) page.items.at(0).patchValue({ description: "Afinación", quantity: 2, unitPrice: 150 });
    page.goTo(2);
    const snapshot = () => ({ order: page.orderForm.getRawValue(), intake: page.intake.getRawValue(), work: page.work(), step: page.step(), client: page.selectedClient() });
    const before = snapshot();
    page.openVehicleEditor(other);
    const abandoned = page.editingVehicle();
    page.editingVehicle.set(null);
    assert.deepEqual(page.vehicles(), [selected, other]);
    assert.deepEqual(snapshot(), before);
    page.openVehicleEditor(other);
    const current = page.editingVehicle();
    page.vehicleUpdated({ ...other, licensePlate: "STALE" }, abandoned);
    assert.equal(page.editingVehicle(), current);
    assert.equal(page.vehicles()[1].licensePlate, null);
    page.vehicleUpdated({ ...other, licensePlate: "OTHER" }, current);
    assert.equal(page.vehicles()[1].licensePlate, "OTHER");
    assert.deepEqual(snapshot(), before);
    page.openVehicleEditor(selected);
    page.vehicleUpdated({ ...selected, licensePlate: "SERVER" }, page.editingVehicle());
    assert.equal(page.selectedVehicle().licensePlate, "SERVER");
    assert.deepEqual(snapshot(), before);
    page.openVehicleEditor(page.selectedVehicle());
    const oldClient = page.editingVehicle();
    page.selectClient({ id: "b", displayName: "Cliente B" });
    const nextVehicle = { id: "three", isActive: true, licensePlate: "NEW" };
    page.vehicles.set([nextVehicle]);
    page.selectVehicle(nextVehicle);
    page.openVehicleEditor(nextVehicle);
    const newEditor = page.editingVehicle();
    page.vehicleUpdated({ ...selected, licensePlate: "LATE" }, oldClient);
    assert.deepEqual(page.vehicles(), [nextVehicle]);
    assert.equal(page.editingVehicle(), newEditor);
    assert.equal(page.orderForm.controls.customerId.value, "b");
    assert.equal(page.orderForm.controls.vehicleId.value, "three");
    assert.equal(page.work(), before.work);
    assert.deepEqual(page.intake.getRawValue(), before.intake);
  }
});

test("el editor conserva el borrador tras un error HTTP y reintenta sin duplicar ni publicar datos anticipados", async (t) => {
  const { VehicleEditorComponent } = await import("../src/app/features/vehicles/vehicle-editor.component.ts");
  const vehicle = { id: "v", brandId: "b", modelId: "m", brandName: "Marca", modelName: "Modelo", year: 2020, color: "Gris", numeroSerie: null, licensePlate: null, isActive: true };
  const injector = createEnvironmentInjector([
    ...provideHttpClientTesting(),
    { provide: HttpClient, useFactory: () => new HttpClient(inject(HttpBackend)) },
    { provide: VehiclesService, useFactory: () => new VehiclesService() },
    { provide: AuthService, useValue: { hasPermission: (p) => ["vehicles.edit", "vehicle_catalog.view"].includes(p), hasFeature: () => true } },
    { provide: VehicleCatalogService, useValue: { listBrands: () => of({ items: [] }), listModels: () => of({ items: [] }) } },
  ]);
  const http = injector.get(HttpTestingController);
  t.after(() => { try { http.verify(); } finally { injector.destroy(); } });
  const editor = runInInjectionContext(injector, () => new VehicleEditorComponent());
  editor.clientId = "a";
  editor.vehicle = vehicle;
  editor.ngOnInit();
  const saved = [];
  editor.saved.subscribe((value) => saved.push(value));
  editor.form.patchValue({ licensePlate: "ABC-123", numeroSerie: "ABCD123456" });
  const draft = editor.form.getRawValue();
  editor.save(); editor.save();
  assert.equal(saved.length, 0);
  const failed = http.expectOne((r) => r.method === "PATCH" && r.url.endsWith("/clients/a/vehicles/v"));
  failed.flush({ message: "No fue posible guardar" }, { status: 500, statusText: "Error" });
  assert.equal(editor.error(), "No fue posible guardar");
  assert.equal(editor.saving(), false);
  assert.deepEqual(editor.form.getRawValue(), draft);
  assert.equal(vehicle.licensePlate, null);
  assert.equal(saved.length, 0);
  editor.save(); editor.save();
  assert.equal(editor.error(), "");
  const retry = http.expectOne((r) => r.method === "PATCH" && r.url.endsWith("/clients/a/vehicles/v"));
  assert.equal(retry.request.body.licensePlate, "ABC-123");
  const confirmed = { ...vehicle, licensePlate: "ABC-123", numeroSerie: "ABCD123456" };
  retry.flush(confirmed);
  assert.deepEqual(saved, [confirmed]);
  assert.equal(editor.saving(), false);
});

test("cancelar conserva el vehículo original y destruir el editor cancela una petición pendiente", async () => {
  const { VehicleEditorComponent } = await import("../src/app/features/vehicles/vehicle-editor.component.ts");
  const original = { id: "v", brandId: "b", modelId: "m", brandName: "Marca", modelName: "Modelo", year: 2020, color: "Gris", numeroSerie: null, licensePlate: null, isActive: true };
  const pending = new Subject();
  let calls = 0;
  const injector = createEnvironmentInjector([
    { provide: AuthService, useValue: { hasPermission: (p) => ["vehicles.edit", "vehicle_catalog.view"].includes(p), hasFeature: () => true } },
    { provide: VehicleCatalogService, useValue: { listBrands: () => of({ items: [] }), listModels: () => of({ items: [] }) } },
    { provide: VehiclesService, useValue: { update: () => { calls++; return pending; } } },
  ]);
  const editor = runInInjectionContext(injector, () => new VehicleEditorComponent());
  editor.clientId = "a";
  editor.vehicle = original;
  editor.ngOnInit();
  const saved = [];
  let closed = 0;
  editor.saved.subscribe((value) => saved.push(value));
  editor.closed.subscribe(() => closed++);
  editor.form.patchValue({ licensePlate: "BORRADOR", numeroSerie: "ABCD123456" });
  editor.closeEditor();
  assert.equal(closed, 1);
  assert.equal(calls, 0);
  assert.equal(original.licensePlate, null);
  assert.equal(original.numeroSerie, null);
  editor.save();
  assert.equal(pending.observed, true);
  injector.destroy();
  assert.equal(pending.observed, false);
  pending.next({ ...original, licensePlate: "TARDIA" });
  assert.deepEqual(saved, []);
});

async function searchPageFixture(t, Type, params = {}, tracking = {}) {
  const { BehaviorSubject } = await import("rxjs");
  const { signal } = await import("@angular/core");
  const user = signal({ subscription: { planCode: "history", historyTrackOperationalStatus: true, historyTrackPayment: true, ...tracking } });
  const contextUpdated = new Subject();
  const query = new BehaviorSubject(convertToParamMap(params));
  const route = { queryParamMap: query, snapshot: { queryParamMap: query.value } };
  const navigation = [];
  const injector = createEnvironmentInjector([
    ...provideHttpClientTesting(),
    { provide: HttpClient, useFactory: () => new HttpClient(inject(HttpBackend)) },
    { provide: OrdersService, useFactory: () => new OrdersService() },
    { provide: ActivatedRoute, useValue: route },
    { provide: Router, useValue: { navigate: (_commands, options) => {
      navigation.push(options);
      const next = { ...params, ...options.queryParams };
      for (const key of Object.keys(next)) if (next[key] == null) delete next[key];
      const changed = JSON.stringify(params) !== JSON.stringify(next);
      params = next;
      if (changed) { route.snapshot.queryParamMap = convertToParamMap(params); query.next(route.snapshot.queryParamMap); }
      return Promise.resolve(changed);
    } } },
    { provide: AuthService, useValue: { user, contextUpdated, hasFeature: () => false, hasPermission: () => true } },
    { provide: ThemeService, useValue: {} },
  ]);
  const http = injector.get(HttpTestingController);
  t.after(() => { try { http.verify({ ignoreCancelled: true }); } finally { injector.destroy(); } });
  const page = runInInjectionContext(injector, () => new Type());
  page.ngOnInit();
  return { page, http, navigation, user, contextUpdated };
}

test("Órdenes e Historial solo aplican texto al buscar y conservan filtros", async t => {
  const {OrdersPage}=await import('../src/app/features/orders/orders.page.ts');
  const {HistoryPage}=await import('../src/app/features/history/history.page.ts');
  for(const Type of [OrdersPage,HistoryPage]) {
    const history=Type===HistoryPage;
    const {page,http}=await searchPageFixture(t,Type,{search:'ABC',page:'3',customerId:'c',vehicleId:'v'});
    const initial=http.expectOne(()=>true);
    const type=text=>history?page.changeText(text):page.search.setValue(text);
    const find=()=>history?page.find(page.draft(),'',''):page.find();
    type('710432');await new Promise(r=>setTimeout(r,330));http.expectNone(()=>true);assert.equal(initial.cancelled,false);
    initial.flush({page:3,items:[],hasNextPage:true});
    find();const pending=http.expectOne(()=>true);
    assert.equal(pending.request.params.get('search'),'710432');assert.equal(pending.request.params.get('page'),'1');
    assert.equal(pending.request.params.get('customerId'),'c');assert.equal(pending.request.params.get('vehicleId'),'v');
    type(' AB ');find();assert.equal(pending.cancelled,false);
    http.expectNone(()=>true);assert.equal(page.searchError(),'Escribe al menos 3 caracteres para buscar');
    type('+52 (667) 104-32-81');find();assert.equal(pending.cancelled,true);
    const current=http.expectOne(()=>true);assert.equal(current.request.params.get('search'),'+52 (667) 104-32-81');
    current.flush({page:1,items:[{id:'new'}],hasNextPage:true});
    type('');http.expectNone(()=>true);find();http.expectOne(r=>(r.params.get('search')??'')==='').flush({items:[],page:1});
  }
});

test("la serie admite 10/17, conserva espacios internos inválidos y no recorta valores", async (t) => {
  const { FormControl } = await import("@angular/forms");
  const { vehicleSerialValidator, normalizeVehicleSerial } = await import("../src/app/features/vehicles/vehicle-serial.ts");
  for (const value of ["", "   ", "abcd123456", " 1hgbh41jxmn109186 "]) {
    assert.equal(new FormControl(value, vehicleSerialValidator).valid, true);
  }
  for (const value of ["A".repeat(9), "A".repeat(11), "A".repeat(16), "A".repeat(18)]) {
    assert.equal(new FormControl(value, vehicleSerialValidator).hasError("serialLength"), true);
  }
  for (const value of ["I123456789", "O123456789", "Q123456789", "ABCD 12345", "ABCD-12345"]) {
    assert.equal(new FormControl(value, vehicleSerialValidator).hasError("serialCharacters"), true);
  }
  assert.equal(normalizeVehicleSerial(" abcd 12345 "), "ABCD 12345");
  assert.equal(normalizeVehicleSerial("a".repeat(18)), "A".repeat(18));
  for (const feature of ["history_orders", "service_orders"]) {
    const calls = [];
    const page = fixture(t, ["vehicles.create"], feature, {}, null, {
      create: (clientId, payload) => { calls.push({ clientId, payload }); return of({ id: "v", ...payload, isActive: true }); },
    }).component(OrderWizardPage);
    page.orderForm.controls.customerId.setValue("client");
    page.goTo(2);
    for (const value of ["abcd123456", " 1hgbh41jxmn109186 ", ""]) {
      page.vehicleForm.patchValue({ brandId: "b", modelId: "m", year: 2020, color: "Gris", numeroSerie: value });
      page.formatNumeroSerie();
      page.saveVehicle();
      assert.equal(calls.at(-1).payload.numeroSerie, normalizeVehicleSerial(value) || null);
      assert.equal(page.step(), 2);
    }
    const before = calls.length;
    for (const value of ["A".repeat(18), "ABCD 12345", "I123456789"]) {
      page.vehicleForm.patchValue({ brandId: "b", modelId: "m", year: 2020, color: "Gris", numeroSerie: value });
      page.formatNumeroSerie();
      page.saveVehicle();
    }
    assert.equal(calls.length, before);
  }
});

test("el editor compartido carga y guarda la serie completa sin perder datos", async (t) => {
  const { VehicleEditorComponent } = await import("../src/app/features/vehicles/vehicle-editor.component.ts");
  const original = { id: "v", brandId: "b", modelId: "m", brandName: "Marca", modelName: "Modelo", year: 2020, color: "Gris", numeroSerie: "1HGBH41JXMN109186", licensePlate: "ABC-123", isActive: true };
  const calls = [];
  const injector = createEnvironmentInjector([
    { provide: AuthService, useValue: { hasPermission: (p) => ["vehicles.edit", "vehicle_catalog.view"].includes(p), hasFeature: () => true } },
    { provide: VehicleCatalogService, useValue: { listBrands: () => of({ items: [] }), listModels: () => of({ items: [] }) } },
    { provide: VehiclesService, useValue: { update: (_client, _id, payload) => { calls.push(payload); return of({ ...original, ...payload }); } } },
  ]);
  t.after(() => injector.destroy());
  const editor = runInInjectionContext(injector, () => new VehicleEditorComponent());
  editor.clientId = "client";
  editor.vehicle = original;
  editor.ngOnInit();
  assert.equal(editor.form.controls.numeroSerie.value, original.numeroSerie);
  editor.form.controls.color.setValue("Azul");
  editor.save();
  assert.equal(calls[0].numeroSerie, original.numeroSerie);
  for (const value of ["abcd123456", " 1hgbh41jxmn109186 ", ""]) {
    editor.form.controls.numeroSerie.setValue(value);
    editor.formatNumeroSerie();
    editor.save();
    assert.equal(calls.at(-1).numeroSerie, value.trim().toUpperCase() || null);
  }
  const before = calls.length;
  for (const value of ["A".repeat(11), "A".repeat(18), "ABCD 12345", "Q123456789"]) {
    editor.form.controls.numeroSerie.setValue(value);
    editor.formatNumeroSerie();
    editor.save();
  }
  assert.equal(calls.length, before);
  assert.equal(original.numeroSerie, "1HGBH41JXMN109186");
});

test("ambas listas envían fragmentos de serie sin validación de captura y conservan identidades distintas", async (t) => {
  const { OrdersPage } = await import("../src/app/features/orders/orders.page.ts");
  const { HistoryPage } = await import("../src/app/features/history/history.page.ts");
  for (const Type of [OrdersPage, HistoryPage]) {
    const isHistory = Type === HistoryPage;
    const { page, http } = await searchPageFixture(t, Type, { search: "AB" });
    http.expectNone(()=>true);
    for (const term of ["abc", "cdefg", "1234567890", "ABCDEFG1234567890", "ZZZ"]) {
      if (isHistory) page.find(` ${term} `, "", "");
      else { page.search.setValue(` ${term} `); page.find(); }
      const request = http.expectOne(r => r.url.endsWith(isHistory ? "/service-history" : "/orders"));
      assert.equal(request.request.params.get("search"), term);
      const items = term === "ZZZ" ? [] : [
        { id: "a", vehicle: { id: "v1", numeroSerie: "ABCDEFG1234567890" } },
        { id: "b", vehicle: { id: "v2", numeroSerie: "RSTUVWX1234567890" } },
      ];
      request.flush({ items, page: 1, hasNextPage: false });
      assert.deepEqual((isHistory ? page.visits.value() : page.data()).items, items);
    }
  }
});

test("visitas de vehículo conservan su ID y filtros al paginar", async (t) => {
  const { HistoryPage } = await import("../src/app/features/history/history.page.ts");
  const { page, http, navigation } = await searchPageFixture(t, HistoryPage, {
    vehicleId: "vehicle-selected", search: "1234567890", status: "completed", page: "2",
  });
  const initial = http.expectOne(r => r.url.endsWith("/service-history"));
  assert.equal(initial.request.params.get("vehicleId"), "vehicle-selected");
  assert.equal(initial.request.params.get("page"), "2");
  initial.flush({ items: [], hasNextPage: true });
  page.changePage(3);
  const next = http.expectOne(r => r.url.endsWith("/service-history"));
  assert.equal(next.request.params.get("vehicleId"), "vehicle-selected");
  assert.equal(next.request.params.get("search"), "1234567890");
  assert.equal(next.request.params.get("status"), "completed");
  assert.equal(next.request.params.get("page"), "3");
  next.flush({ items: [], hasNextPage: false });
  assert.equal(navigation.at(-1).queryParamsHandling, "merge");
});


test("Ver visitas consulta el endpoint del ID seleccionado sin parámetros de búsqueda no admitidos", async (t) => {
  const { HistoryPage } = await import("../src/app/features/history/history.page.ts");
  const { http } = await searchPageFixture(t, HistoryPage, { vehicleId: "vehicle-selected", page: "2" });
  const request = http.expectOne(r => r.url.endsWith("/vehicles/vehicle-selected/service-history"));
  assert.deepEqual(request.request.params.keys(), ["page"]);
  assert.equal(request.request.params.get("page"), "2");
  request.flush({ items: [], hasNextPage: false });
});

test("limpiar búsqueda reinicia página y conserva cliente, vehículo, estatus y pago en ambos listados", async (t) => {
  const { OrdersPage } = await import("../src/app/features/orders/orders.page.ts");
  const { HistoryPage } = await import("../src/app/features/history/history.page.ts");
  for (const Type of [OrdersPage, HistoryPage]) {
    const history = Type === HistoryPage;
    const payment = history ? { paymentStatus: "paid" } : { isPaid: "false", pendingInvoicing: "true" };
    const { page, http, navigation } = await searchPageFixture(t, Type, {
      search: "ABC", page: "3", customerId: "c", vehicleId: "v", status: "completed", ...payment,
    });
    http.expectOne(() => true).flush({ page: 3, items: [], hasNextPage: false });
    if (history) page.find("   ", "completed", "paid");
    else { page.search.setValue("   "); page.find(); }
    const request = http.expectOne(() => true);
    assert.equal(request.request.params.get("search") ?? "", "");
    assert.equal(request.request.params.get("page"), "1");
    assert.equal(request.request.params.get("customerId"), "c");
    assert.equal(request.request.params.get("vehicleId"), "v");
    assert.equal(request.request.params.get("status"), "completed");
    for (const [key, value] of Object.entries(payment)) assert.equal(request.request.params.get(key), value);
    assert.equal(navigation.at(-1).queryParams.search, null);
    assert.equal(navigation.at(-1).queryParamsHandling, "merge");
    request.flush({ page: 1, items: [], hasNextPage: false });
  }
});

test("una respuesta cancelada no sustituye los resultados de una búsqueda posterior válida", async (t) => {
  const { OrdersPage } = await import("../src/app/features/orders/orders.page.ts");
  const { HistoryPage } = await import("../src/app/features/history/history.page.ts");
  for (const Type of [OrdersPage, HistoryPage]) {
    const history = Type === HistoryPage;
    const { page, http } = await searchPageFixture(t, Type, { search: "ABC" });
    const old = http.expectOne(() => true);
    if (history) page.find("DEF", "", "");
    else { page.search.setValue("DEF"); page.find(); }
    assert.equal(old.cancelled, true);
    const current = { page: 1, items: [{ id: "latest" }], hasNextPage: false };
    http.expectOne(() => true).flush(current);
    assert.throws(() => old.flush({ items: [{ id: "stale" }] }), /cancelled/i);
    assert.deepEqual(history ? page.visits.value() : page.data(), current);
  }
});

test("la X de Órdenes e Historial quita el texto aplicado sin pulsar Buscar", async (t) => {
  const { OrdersPage } = await import("../src/app/features/orders/orders.page.ts");
  const { HistoryPage } = await import("../src/app/features/history/history.page.ts");
  for (const Type of [OrdersPage, HistoryPage]) {
    const { page, http, navigation } = await searchPageFixture(t, Type, {
      search: "ABC", page: "3", customerId: "c", status: "completed",
    });
    const filtered = http.expectOne((r) => r.params.get("search") === "ABC");
    page.onSearchInput("ABC nuevo");
    http.expectNone(() => true);
    page.onSearchInput("");
    const cleared = http.expectOne((r) => (r.params.get("search") ?? "") === "");
    assert.equal(filtered.cancelled, true);
    assert.equal(cleared.request.params.get("page"), "1");
    assert.equal(cleared.request.params.get("customerId"), "c");
    assert.equal(cleared.request.params.get("status"), "completed");
    assert.equal(navigation.at(-1).queryParams.search, null);
    cleared.flush({ page: 1, items: [{ id: "reiniciado" }], hasNextPage: false });
    page.onSearchInput("");
    http.expectNone(() => true);
  }
});

test("teléfono del cliente agrupa diez dígitos y conserva prefijos o números de otra longitud", async () => {
  const { formatCustomerPhone } = await import("../src/app/features/orders/order-list-customer.component.ts");
  assert.equal(formatCustomerPhone("6671043281"), "667 104 32 81");
  assert.equal(formatCustomerPhone(" (667) 104-32-81 "), "667 104 32 81");
  assert.equal(formatCustomerPhone("+526671043281"), "+52 667 104 32 81");
  assert.equal(formatCustomerPhone(null), "Sin teléfono");
  assert.equal(formatCustomerPhone(undefined), "Sin teléfono");
  assert.equal(formatCustomerPhone("   "), "Sin teléfono");
  assert.equal(formatCustomerPhone("12345"), "12345");
});

test("el resumen del paso tres conserva teléfono y tipo del cliente aunque cambie el resultado de búsqueda", (t) => {
  for (const feature of ["history_orders", "service_orders"]) {
    const page = fixture(t, ["orders.create"], feature).component(OrderWizardPage);
    for (const type of ["person", "company"]) {
      const client = { id: type, displayName: "Cliente seleccionado", phone: "6671043281", type };
      page.selectClient(client);
      page.clients.set([]);
      assert.deepEqual(page.selectedClient(), client);
      assert.equal(page.formatCustomerPhone(page.selectedClient().phone), "667 104 32 81");
    }
  }
});

async function contactEditorFixture(t, permissions, services = {}) {
  const { OrderContactEditorComponent } = await import("../src/app/features/orders/order-contact-editor.component.ts");
  const injector = createEnvironmentInjector([
    { provide: AuthService, useValue: { hasPermission: p => permissions.includes(p) } },
    { provide: ClientsService, useValue: services.clients ?? {} },
    { provide: VehiclesService, useValue: services.vehicles ?? {} },
  ]);
  t.after(() => injector.destroy());
  const editor = runInInjectionContext(injector, () => new OrderContactEditorComponent());
  editor.customer = { id: "c", displayName: "Cliente", type: "person", phone: null };
  editor.vehicle = { id: "v" };
  return editor;
}

test("editar datos desde detalle exige permisos y respeta proyecciones de solo lectura", async t => {
  const editor = await contactEditorFixture(t, []);
  for (const kind of ["client", "vehicle"]) {
    editor.kind = kind;
    assert.equal(editor.canEdit(), false);
    editor.open();
    assert.equal(editor.loading(), false);
  }
  const permitted = await contactEditorFixture(t, ["clients.view", "clients.edit", "vehicles.view", "vehicles.edit", "vehicle_catalog.view"]);
  for (const kind of ["client", "vehicle"]) {
    permitted.kind = kind;
    assert.equal(permitted.canEdit(), true);
    permitted.readOnly = true;
    permitted.open();
    assert.equal(permitted.canEdit(), false);
    assert.equal(permitted.loading(), false);
    permitted.readOnly = false;
  }
});

test("detalle carga el registro completo, evita duplicados, reintenta y descarta cargas al cambiar vehículo", async t => {
  const pending = new Subject(); let calls = 0;
  const editor = await contactEditorFixture(t, ["vehicles.view", "vehicles.edit", "vehicle_catalog.view"], {
    vehicles: { list: id => { assert.equal(id, "c"); calls++; return pending; } },
  });
  editor.kind = "vehicle";
  editor.ngOnChanges();
  editor.open(); editor.open();
  assert.equal(calls, 1);
  pending.error(new Error("No disponible"));
  assert.equal(editor.loading(), false);
  assert.ok(editor.error());
  const retry = new Subject();
  editor.vehicles.list = () => retry;
  editor.open();
  const vehicle = { id: "v", customerId: "c", brandId: "brand", modelId: "model", licensePlate: "ABC" };
  retry.next([{ ...vehicle, id: "otro" }, vehicle]); retry.complete();
  assert.deepEqual(editor.editingVehicle(), vehicle);
  const emitted = [];
  editor.vehicleUpdated.subscribe(v => emitted.push(v));
  editor.vehicleSaved({ ...vehicle, licensePlate: "XYZ" });
  assert.equal(emitted[0].licensePlate, "XYZ");
  assert.equal(editor.editingVehicle(), null);
  const stale = new Subject();
  editor.vehicles.list = () => stale;
  editor.open();
  editor.vehicle = { id: "otro" }; editor.ngOnChanges();
  stale.next([vehicle]);
  assert.equal(editor.editingVehicle(), null);
  assert.equal(editor.loading(), false);
  editor.vehicleSaved(vehicle);
  assert.equal(emitted.length, 1);
});

test("editar cliente conserva los datos completos y solo publica el guardado confirmado", async t => {
  const client = { id: "c", displayName: "Empresa", type: "company", phone: "6671043281", notes: "Conservar", taxId: "RFC" };
  const editor = await contactEditorFixture(t, ["clients.view", "clients.edit"], { clients: { getOne: () => of(client) } });
  editor.kind = "client";
  editor.open();
  assert.deepEqual(editor.editingClient(), client);
  const emitted = [];
  editor.customerUpdated.subscribe(c => emitted.push(c));
  editor.editingClient.set(null);
  assert.equal(emitted.length, 0);
  editor.open();
  editor.clientSaved({ ...client, phone: "6671234567" });
  assert.equal(emitted[0].phone, "6671234567");
  assert.equal(editor.editingClient(), null);
});

test("editar cliente y vehículo en paso tres conserva la orden capturada", t => {
  for (const feature of ["history_orders", "service_orders"]) {
    const page = fixture(t, ["vehicles.edit", "vehicle_catalog.view"], feature).component(OrderWizardPage);
    const client = { id: "c", displayName: "Original", phone: null, type: "person" };
    const vehicle = { id: "v", customerId: "c", licensePlate: null, isActive: true };
    page.orderForm.patchValue({ customerId: "c", vehicleId: "v" });
    page.clients.set([client]);
    page.selectedClientSummary.set(client);
    page.vehicles.set([vehicle]);
    page.goTo(3);
    page.work.set("Trabajo\nrealizado");
    page.intake.load({ externalFolio: "EXT-3", mileageKm: 120000 });
    const before = page.orderForm.getRawValue();
    page.clientUpdated({ ...client, displayName: "Empresa nueva", type: "company", phone: "6671043281" });
    assert.equal(page.selectedClient().phone, "6671043281");
    assert.equal(page.selectedClient().type, "company");
    page.openVehicleEditor(vehicle);
    page.vehicleUpdated({ ...vehicle, licensePlate: "ABC-123" });
    assert.equal(page.selectedVehicle().licensePlate, "ABC-123");
    assert.equal(page.step(), 3);
    assert.deepEqual(page.orderForm.getRawValue(), before);
    assert.equal(page.work(), "Trabajo\nrealizado");
    page.clients.set([]);
    assert.equal(page.selectedClient().displayName, "Empresa nueva");
    page.clientUpdated({ ...client, id: "otro", displayName: "No aplicar" });
    assert.equal(page.selectedClient().displayName, "Empresa nueva");
  }
});

async function platformTrackingFixture(t, subscriptionService = {}, companyService = {}) {
  const { SubscriptionsService } = await import("../src/app/core/subscriptions/subscriptions.service.ts");
  const { CompaniesService } = await import("../src/app/features/companies/companies.service.ts");
  const { CatalogsService } = await import("../src/app/core/catalogs/catalogs.service.ts");
  const injector = createEnvironmentInjector([
    { provide: SubscriptionsService, useValue: subscriptionService },
    { provide: CompaniesService, useValue: companyService },
    { provide: CatalogsService, useValue: {} },
    { provide: ThemeService, useValue: {} },
  ]);
  t.after(() => injector.destroy());
  return Type => runInInjectionContext(injector, () => new Type());
}
const trackingCompany = (operational, payment, planCode = "history") => ({
  workerLocation: { enabled: false, latitude: null, longitude: null },
  orderAssignment: { enabled: false, assigneeRequired: false, workerAccessEnabled: false },
  orderAssignmentOverrides: { enabled: null, assigneeRequired: null, workerAccessEnabled: null },
  companyId: "c", companyName: "Taller", companyLoginCode: "taller", planCode, planName: planCode,
  status: "active", usable: true, features: [], readOnlyFeatures: [], limits: {},
  historyTrackOperationalStatus: operational, historyTrackPayment: payment,
});

test("ubicación exige acceso y coordenadas válidas antes de guardar en Historial", async t => {
  const { SubscriptionsPage } = await import("../src/app/features/subscriptions/subscriptions.page.ts");
  const company = trackingCompany(false, true);
  const changes = [];
  const pending = new Subject();
  const component = await platformTrackingFixture(t, {
    plans: () => of([{ code: "history", orderAssignment: company.orderAssignment }]),
    companies: () => of([company, { ...company, companyId: "otro" }]),
    change: (id, input) => { changes.push({ id, input }); return pending; },
  });
  const page = component(SubscriptionsPage); page.ngOnInit();
  const row = () => page.companies()[0];
  const preview = () => page.locationPreview(row());
  page.setLocation("c", true);
  assert.equal(preview().enabled, false);
  page.setAssignmentOverride("c", "enabled", true);
  page.setAssignmentOverride("c", "workerAccessEnabled", true);
  page.setLocation("c", true);
  for (const invalid of ["", "  ", "1", "1,", ", 2", "1; 2", "1, 2, 3", "1,2,3,4",
    "1e2, 3", "0x10, 5", "1, NaN", "14.2, -107x", "-90.01, 0", "0, 180.1"]) {
    page.setLocation("c", invalid);
    assert.ok(preview().error, invalid);
    page.save(row());
  }
  assert.equal(changes.length, 0);
  for (const valid of ["0,0", " +90, -180 ", "-90 ,180"]) {
    page.setLocation("c", valid);
    assert.equal(preview().error, "");
  }
  const text = "  12.34567890123456, -123.45678901234567  ";
  page.setLocation("c", text);
  assert.equal(page.companies()[1].draftCoordinates, "");
  assert.equal(page.locationPreview(page.companies()[1]).enabled, false);
  page.save(row());
  page.setLocation("c", false);
  page.setLocation("c", "2, 3");
  page.save(row());
  assert.equal(changes.length, 1);
  assert.equal(changes[0].id, "c");
  assert.deepEqual(changes[0].input.workerLocation, {
    enabled: true, latitude: 12.34567890123456, longitude: -123.45678901234567,
  });
  assert.deepEqual(changes[0].input.orderAssignmentOverrides, { enabled: true, workerAccessEnabled: true });
  assert.equal(changes[0].input.historyTrackPayment, true);
  pending.error(new Error("Error de conexión"));
  assert.ok(row().error);
  assert.equal(row().draftCoordinates, text);
  assert.equal(preview().enabled, true);
  assert.equal(row().workerLocation.enabled, false);
});

test("ubicación conserva el punto, respeta el plan y omite cambios de formato equivalentes", async t => {
  const { SubscriptionsPage } = await import("../src/app/features/subscriptions/subscriptions.page.ts");
  const company = trackingCompany(false, false, "control");
  const history = { code: "history", sortOrder: 1, orderAssignment: company.orderAssignment, features: [] };
  const control = { code: "control", sortOrder: 3, features: [],
    orderAssignment: { ...company.orderAssignment, enabled: true, workerAccessEnabled: true } };
  let saved = { ...company, orderAssignment: control.orderAssignment,
    workerLocation: { enabled: true, latitude: 0.0000001, longitude: -107.5 } };
  const calls = [];
  const component = await platformTrackingFixture(t, {
    plans: () => of([history, control]), companies: () => of([saved]),
    change: (id, input) => {
      calls.push(input);
      saved = { ...saved, planCode: input.planCode, status: input.status,
        workerLocation: { ...saved.workerLocation, ...input.workerLocation } };
      return of(saved);
    },
  });
  const page = component(SubscriptionsPage); page.ngOnInit();
  const row = () => page.companies()[0];
  const preview = () => page.locationPreview(row());
  assert.equal(row().draftCoordinates, "0.0000001, -107.5");
  page.setLocation("c", " 0.00000010,-107.50 ");
  assert.equal(page.hasChanges(row()), false);
  page.setStatus("c", "past_due");
  page.save(row());
  assert.equal(Object.hasOwn(calls[0], "workerLocation"), false);
  page.setLocation("c", "texto");
  page.setLocation("c", false);
  assert.equal(preview().error, "");
  page.save(row());
  assert.deepEqual(calls[1].workerLocation, { enabled: false });
  page.setLocation("c", true);
  assert.equal(row().draftCoordinates, "0.0000001, -107.5");
  page.save(row());
  assert.deepEqual(calls[2].workerLocation, { enabled: true });
  page.setLocation("c", "11, -100");
  assert.equal(page.hasChanges(row()), true);
  page.save(row());
  assert.deepEqual(calls[3].workerLocation, { enabled: true, latitude: 11, longitude: -100 });
  assert.equal(page.hasChanges(row()), false);
  page.setPlan("c", "history");
  assert.equal(preview().enabled, false);
  page.save(row());
  assert.ok(page.downgradeConfirmation());
  assert.equal(calls.length, 4);
  page.confirmDowngrade();
  assert.deepEqual(calls[4].workerLocation, { enabled: false });
  assert.equal(row().draftCoordinates, "11, -100");
});

test("la suscripción previsualiza el plan elegido y guarda solo los ajustes de asignación editados", async t => {
  const { SubscriptionsPage } = await import("../src/app/features/subscriptions/subscriptions.page.ts");
  const company = trackingCompany(false, false);
  const other = { ...company, companyId: "otro" };
  const history = { code: "history", sortOrder: 1, orderAssignment: company.orderAssignment };
  const control = {
    code: "control", sortOrder: 3,
    orderAssignment: { enabled: true, assigneeRequired: false, workerAccessEnabled: true },
  };
  const calls = [], pending = new Subject();
  const component = await platformTrackingFixture(t, {
    plans: () => of([history, control]), companies: () => of([company, other]),
    change: (id, input) => { calls.push({ id, input }); return pending; },
  });
  const page = component(SubscriptionsPage); page.ngOnInit();
  const access = page.assignmentOptions.find(option => option.key === "workerAccessEnabled");
  assert.match(access.label, /órdenes asignadas y agregar observaciones internas/);
  const row = () => page.companies()[0];
  page.setAssignmentOverride("c", "assigneeRequired", true);
  assert.equal(page.hasChanges(row()), false);
  page.setPlan("c", "control");
  assert.deepEqual(page.assignmentPreview(row()), control.orderAssignment);
  page.setAssignmentOverride("c", "workerAccessEnabled", false);
  page.setAssignmentOverride("c", "assigneeRequired", true);
  assert.deepEqual(page.assignmentPreview(row()), { enabled: true, workerAccessEnabled: false, assigneeRequired: true });
  page.setAssignmentOverride("c", "enabled", false);
  assert.deepEqual(page.assignmentPreview(row()), history.orderAssignment);
  page.setAssignmentOverride("c", "enabled", null);
  assert.equal(page.assignmentPreview(row()).assigneeRequired, true);
  assert.deepEqual(page.assignmentPreview(page.companies()[1]), history.orderAssignment);
  page.save(row());
  page.setAssignmentOverride("c", "assigneeRequired", false);
  page.save(row());
  assert.equal(calls.length, 1);
  assert.equal(calls[0].id, "c");
  assert.deepEqual(calls[0].input.orderAssignmentOverrides, { workerAccessEnabled: false, assigneeRequired: true });
  pending.error(new Error("Falló"));
  assert.ok(row().error);
  assert.equal(row().draftOrderAssignment.assigneeRequired, true);
  assert.deepEqual(row().orderAssignmentOverrides, company.orderAssignmentOverrides);
});

test("apagar la asignación conserva ajustes guardados y restablecer una opción envía null", async t => {
  const { SubscriptionsPage } = await import("../src/app/features/subscriptions/subscriptions.page.ts");
  const defaults = { enabled: false, assigneeRequired: false, workerAccessEnabled: false };
  let overrides = { enabled: true, assigneeRequired: true, workerAccessEnabled: true };
  const company = () => ({
    ...trackingCompany(false, false), orderAssignmentOverrides: overrides,
    orderAssignment: overrides.enabled ? {
      enabled: true,
      assigneeRequired: overrides.assigneeRequired ?? defaults.assigneeRequired,
      workerAccessEnabled: overrides.workerAccessEnabled ?? defaults.workerAccessEnabled,
    } : defaults,
  });
  const calls = [];
  const component = await platformTrackingFixture(t, {
    plans: () => of([{ code: "history", orderAssignment: defaults }]), companies: () => of([company()]),
    change: (_id, input) => {
      calls.push(input); overrides = { ...overrides, ...input.orderAssignmentOverrides };
      return of(company());
    },
  });
  const page = component(SubscriptionsPage); page.ngOnInit();
  const row = () => page.companies()[0];
  page.setAssignmentOverride("c", "enabled", false);
  page.save(row());
  assert.deepEqual(calls[0].orderAssignmentOverrides, { enabled: false });
  assert.deepEqual(row().orderAssignmentOverrides, { enabled: false, assigneeRequired: true, workerAccessEnabled: true });
  assert.equal(page.hasChanges(row()), false);
  page.setAssignmentOverride("c", "enabled", true);
  assert.equal(page.assignmentPreview(row()).workerAccessEnabled, true);
  page.setAssignmentOverride("c", "workerAccessEnabled", null);
  assert.equal(page.assignmentPreview(row()).workerAccessEnabled, false);
  page.save(row());
  assert.deepEqual(calls[1].orderAssignmentOverrides, { enabled: true, workerAccessEnabled: null });
  page.setStatus("c", "past_due");
  page.save(row());
  assert.equal(Object.hasOwn(calls[2], "orderAssignmentOverrides"), false);
});

test("suscripciones carga valores confirmados y guarda las cuatro combinaciones de Historial", async t => {
  const { SubscriptionsPage } = await import("../src/app/features/subscriptions/subscriptions.page.ts");
  for (const operational of [false, true]) for (const payment of [false, true]) {
    const calls = [], pending = new Subject();
    const original = trackingCompany(!operational, !payment);
    const component = await platformTrackingFixture(t, {
      plans: () => of([]), companies: () => of([original]),
      change: (id, input) => { calls.push({ id, input }); return pending; },
    });
    const page = component(SubscriptionsPage); page.ngOnInit();
    assert.equal(page.companies()[0].draftHistoryTrackOperationalStatus, !operational);
    assert.equal(page.companies()[0].draftHistoryTrackPayment, !payment);
    page.setTracking("c", "draftHistoryTrackOperationalStatus", operational);
    page.setTracking("c", "draftHistoryTrackPayment", payment);
    const draft = page.companies()[0];
    page.save(draft); page.save(draft);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].input.historyTrackOperationalStatus, operational);
    assert.equal(calls[0].input.historyTrackPayment, payment);
    assert.equal(page.companies()[0].historyTrackPayment, !payment);
    pending.next(trackingCompany(operational, payment)); pending.complete();
    assert.equal(page.companies()[0].historyTrackPayment, payment);
    assert.equal(page.hasChanges(page.companies()[0]), false);
    assert.equal(page.companies()[0].saving, false);
  }
});

test("error de suscripción conserva valores confirmados y borrador; otros planes omiten preferencias", async t => {
  const { SubscriptionsPage } = await import("../src/app/features/subscriptions/subscriptions.page.ts");
  let pending = new Subject(); const calls = [];
  const component = await platformTrackingFixture(t, {
    plans: () => of([]), companies: () => of([trackingCompany(false, false)]),
    change: (id, input) => { calls.push(input); return pending; },
  });
  const page = component(SubscriptionsPage); page.ngOnInit();
  page.setTracking("c", "draftHistoryTrackPayment", true);
  page.save(page.companies()[0]); pending.error(new Error("Falló"));
  assert.equal(page.companies()[0].historyTrackPayment, false);
  assert.equal(page.companies()[0].draftHistoryTrackPayment, true);
  assert.ok(page.companies()[0].error);
  assert.equal(page.companies()[0].message, "");
  pending = new Subject();
  page.save(page.companies()[0]);
  pending.next(trackingCompany(false, true)); pending.complete();
  for (const plan of ["essential", "control", "invoicing"]) {
    pending = new Subject(); page.setPlan("c", plan); page.save(page.companies()[0]);
    assert.equal(Object.hasOwn(calls.at(-1), "historyTrackPayment"), false);
    assert.equal(Object.hasOwn(calls.at(-1), "historyTrackOperationalStatus"), false);
    pending.next(trackingCompany(false, true, plan)); pending.complete();
  }
});

test("alta conserva Esencial por defecto, Historial inicia apagado y envía las cuatro combinaciones", async t => {
  const { CompaniesPage } = await import("../src/app/features/companies/companies.page.ts");
  for (const plan of ["history", "essential", "control", "invoicing"]) {
    for (const operational of [false, true]) for (const payment of [false, true]) {
      const pending = new Subject(); const calls = [];
      const component = await platformTrackingFixture(t, {}, { create: input => { calls.push(input); return pending; } });
      const page = component(CompaniesPage);
      assert.equal(page.form.controls.planCode.value, "essential");
      assert.equal(page.form.controls.historyTrackOperationalStatus.value, false);
      assert.equal(page.form.controls.historyTrackPayment.value, false);
      page.form.patchValue({ name: "Taller", loginCode: "taller", companyTypeCode: "mul", personTypeCode: "individual", planCode: plan,
        historyTrackOperationalStatus: operational, historyTrackPayment: payment,
        admin: { fullName: "Administrador", username: "admin", phone: "667 104 32 81", password: "Taller7", confirmPassword: "Taller7" } });
      assert.equal(page.form.valid, true);
      page.submit(); page.submit(); assert.equal(calls.length, 1);
      if (plan === "history") {
        assert.equal(calls[0].historyTrackOperationalStatus, operational);
        assert.equal(calls[0].historyTrackPayment, payment);
      } else {
        assert.equal(Object.hasOwn(calls[0], "historyTrackPayment"), false);
        assert.equal(Object.hasOwn(calls[0], "historyTrackOperationalStatus"), false);
      }
      pending.error(new Error("No se pudo guardar"));
      assert.equal(page.created(), null); assert.ok(page.error());
      assert.equal(page.saving(), false);
      assert.equal(page.form.controls.historyTrackPayment.value, payment);
    }
  }
});

test("configuración de Historial y ubicación solo es accesible a plataforma", async t => {
  const { routes } = await import("../src/app/app.routes.ts");
  const { roleGuard } = await import("../src/app/core/auth/auth.guard.ts");
  const flatten = rows => rows.flatMap(r => [r, ...flatten(r.children ?? [])]);
  for (const path of ["companies", "subscriptions"]) {
    const route = flatten(routes).find(r => r.path === path);
    assert.deepEqual(route.data.roles, ["platform_admin"]);
    assert.ok(route.canActivate.includes(roleGuard));
    for (const role of ["platform_admin", "company_admin", "admin", "user", "worker"]) {
      const injector = createEnvironmentInjector([
        { provide: AuthService, useValue: { user: () => ({ role }), homeUrl: () => "/home" } },
        { provide: Router, useValue: { createUrlTree: () => "denied" } },
      ]);
      t.after(() => injector.destroy());
      const result = runInInjectionContext(injector, () => roleGuard({ data: route.data }, {}));
      assert.equal(result, role === "platform_admin" ? true : "denied");
    }
  }
});

test("alta confirma el resultado de API y reinicia las preferencias para la siguiente compañía", async t => {
  const { CompaniesPage } = await import("../src/app/features/companies/companies.page.ts");
  const pending = new Subject();
  const component = await platformTrackingFixture(t, {}, { create: () => pending });
  const page = component(CompaniesPage);
  page.form.patchValue({ name: "Taller", loginCode: "taller", companyTypeCode: "mul", personTypeCode: "individual", planCode: "history",
    historyTrackOperationalStatus: true, historyTrackPayment: true,
    admin: { fullName: "Administrador", username: "admin", phone: "667 104 32 81", password: "Taller7", confirmPassword: "Taller7" } });
  page.submit();
  assert.equal(page.created(), null);
  const confirmed = { id: "confirmed", name: "Taller confirmado" };
  pending.next(confirmed); pending.complete();
  assert.deepEqual(page.created(), confirmed);
  assert.equal(page.form.controls.planCode.value, "essential");
  assert.equal(page.form.controls.historyTrackOperationalStatus.value, false);
  assert.equal(page.form.controls.historyTrackPayment.value, false);
  assert.equal(page.saving(), false);
});

test("Historial retira filtros antiguos antes de consultar en las cuatro combinaciones", async t => {
  const { HistoryPage } = await import("../src/app/features/history/history.page.ts");
  for (const statusEnabled of [false, true]) for (const paymentEnabled of [false, true]) {
    const { page, http, navigation } = await searchPageFixture(t, HistoryPage,
      { search: "ABC", customerId: "c", vehicleId: "v", status: "completed", paymentStatus: "paid", page: "4" },
      { historyTrackOperationalStatus: statusEnabled, historyTrackPayment: paymentEnabled });
    assert.equal(page.showStatus(), statusEnabled);
    assert.equal(page.showPayment(), paymentEnabled);
    const request = http.expectOne(r => r.url.endsWith("/service-history"));
    assert.equal(request.request.params.get("status"), statusEnabled ? "completed" : null);
    assert.equal(request.request.params.get("paymentStatus"), paymentEnabled ? "paid" : null);
    assert.equal(request.request.params.get("page"), statusEnabled && paymentEnabled ? "4" : "1");
    for (const [key, value] of [["search", "ABC"], ["customerId", "c"], ["vehicleId", "v"]]) assert.equal(request.request.params.get(key), value);
    assert.equal(page.filters().has("status"), statusEnabled);
    assert.equal(page.filters().has("paymentStatus"), paymentEnabled);
    request.flush({ items: [], hasNextPage: false });
    page.find("DEF", "cancelled", "deposit");
    const next = http.expectOne(r => r.url.endsWith("/service-history"));
    assert.equal(next.request.params.get("status"), statusEnabled ? "cancelled" : null);
    assert.equal(next.request.params.get("paymentStatus"), paymentEnabled ? "deposit" : null);
    next.flush({ items: [], hasNextPage: false });
  }
});

test("la renovación del contexto cancela la consulta anterior y elimina solo filtros desactivados", async t => {
  const { HistoryPage } = await import("../src/app/features/history/history.page.ts");
  const f = await searchPageFixture(t, HistoryPage, { search: "ABC", status: "completed", paymentStatus: "paid", page: "3" });
  const stale = f.http.expectOne(r => r.url.endsWith("/service-history"));
  f.user.update(u => ({ subscription: { ...u.subscription, historyTrackOperationalStatus: false } }));
  f.contextUpdated.next();
  assert.equal(stale.cancelled, true);
  assert.equal(f.page.showStatus(), false);
  const next = f.http.expectOne(r => r.url.endsWith("/service-history"));
  assert.equal(next.request.params.get("status"), null);
  assert.equal(next.request.params.get("paymentStatus"), "paid");
  assert.equal(next.request.params.get("search"), "ABC");
  assert.equal(next.request.params.get("page"), "1");
  next.flush({ items: [], hasNextPage: false });
});

test("detalle respeta seguimiento y acciones de API, incluso sin valores registrados", t => {
  const f = fixture(t, ["orders.edit", "orders.change_status", "orders.cancel"]);
  const page = f.component(HistoryOrderDetailPage);
  f.request("GET", "history-orders/visit").flush(order);
  for (const statusEnabled of [false, true]) for (const paymentEnabled of [false, true]) {
    page.order.set({ ...order, status: null, paymentStatus: null,
      tracking: { operationalStatusEnabled: statusEnabled, paymentEnabled },
      actions: { edit: true, changePayment: paymentEnabled, allowedStatuses: statusEnabled ? ["in_progress", "completed", "cancelled"] : [] } });
    assert.equal(page.showStatus(), statusEnabled);
    assert.equal(page.showPayment(), paymentEnabled);
    assert.equal(page.canEdit(), true);
    assert.equal(page.canPay(), paymentEnabled);
    assert.deepEqual(page.transitions(), statusEnabled ? ["in_progress", "completed", "cancelled"] : []);
    if (!paymentEnabled) page.pay("paid");
    if (!statusEnabled) page.changeStatus("completed");
    f.http.expectNone(() => true);
  }
  page.pay("deposit");
  f.request("PATCH", "history-orders/visit/payment-status", { paymentStatus: "deposit" })
    .flush({ ...page.order(), paymentStatus: "deposit" });
  assert.equal(page.order().status, null);
  page.changeStatus("in_progress");
  f.request("POST", "history-orders/visit/status", { status: "in_progress" })
    .flush({ ...page.order(), status: "in_progress" });
  assert.equal(page.order().paymentStatus, "deposit");
  page.order.set({ ...order, status: "completed", actions: { edit: true, changePayment: false, allowedStatuses: [] },
    tracking: { operationalStatusEnabled: false, paymentEnabled: false } });
  page.edit();
  page.draft.set("Trabajo corregido");
  page.saveWork();
  f.request("PATCH", "history-orders/visit", { workPerformed: "Trabajo corregido" }).flush({ ...page.order(), workPerformed: "Trabajo corregido" });
  page.order.set({ ...order, actions: { edit: false, changePayment: false, allowedStatuses: [] } });
  assert.equal(page.canEdit(), false);
  assert.equal(page.canPay(), false);
  assert.deepEqual(page.transitions(), []);
  page.edit(); page.pay("paid"); page.changeStatus("completed");
  f.http.expectNone(() => true);
});

test("valores sin seguimiento son neutrales y pago monetario oculto conserva el guion", () => {
  const list = readFileSync(new URL("../src/app/features/history/history.page.html", import.meta.url), "utf8");
  const detail = readFileSync(new URL("../src/app/features/orders/history-order-detail.page.html", import.meta.url), "utf8");
  for (const html of [list, detail]) {
    assert.match(html, /visit.status \? statuses\[visit.status\] : "Sin seguimiento"/);
    assert.match(html, /visit.mode === "simple" \? "Sin seguimiento" : "—"/);
    assert.match(html, /@if \(showStatus\(\)\)/);
    assert.match(html, /@if \(showPayment\(\)\)/);
  }
});

test("detalle vuelve a consultar acciones y seguimiento al renovar la sesión", t => {
  const f = fixture(t, ["orders.edit", "orders.change_status"], "history_orders", {}, "visit");
  const page = f.component(HistoryOrderDetailPage);
  f.request("GET", "history-orders/visit").flush(order);
  f.auth.contextUpdated.next();
  assert.equal(page.order()?.id, "visit", "renovar el mismo contexto conserva montada la vista previa PDF");
  f.request("GET", "history-orders/visit").flush({
    ...order, tracking: { operationalStatusEnabled: false, paymentEnabled: false },
    actions: { edit: true, changePayment: false, allowedStatuses: [] },
  });
  assert.equal(page.showStatus(), false);
  assert.equal(page.showPayment(), false);
  assert.equal(page.canEdit(), true);
});

test("detalle descarta la orden al cambiar el contexto durante la renovación", t => {
  const f = fixture(t, ["orders.view"], "history_orders", {}, "visit");
  const page = f.component(HistoryOrderDetailPage);
  f.request("GET", "history-orders/visit").flush(order);
  f.auth.user = () => ({ companyId: "otro-tenant", subscription: { planCode: "history" } });
  f.auth.contextUpdated.next();
  assert.equal(page.order(), null);
  f.request("GET", "history-orders/visit").flush({ message: "Orden no encontrada" }, { status: 404, statusText: "Not Found" });
  assert.equal(page.order(), null);
});

async function authHttpFixture(t) {
  const { firstValueFrom } = await import("rxjs");
  const originalChannel = globalThis.BroadcastChannel;
  globalThis.BroadcastChannel = class {
    addEventListener() {}
    postMessage() {}
  };
  t.after(() => { globalThis.BroadcastChannel = originalChannel; });
  const oldSession = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  const oldLocal = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: { removeItem() {} } });
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { removeItem() {} } });
  t.after(() => {
    if (oldSession) Object.defineProperty(globalThis, "sessionStorage", oldSession); else delete globalThis.sessionStorage;
    if (oldLocal) Object.defineProperty(globalThis, "localStorage", oldLocal); else delete globalThis.localStorage;
  });
  const injector = createEnvironmentInjector([
    ...provideHttpClientTesting(),
    { provide: HttpClient, useFactory: () => new HttpClient(inject(HttpBackend)) },
    { provide: Router, useValue: {} },
    { provide: AuthService, useFactory: () => new AuthService() },
  ]);
  const http = injector.get(HttpTestingController);
  t.after(() => { try { http.verify(); } finally { injector.destroy(); } });
  const auth = injector.get(AuthService);
  return { auth, http, firstValueFrom };
}

test("el colaborador comparte la consulta de configuración en curso y rechaza cambios de identidad", async t => {
  const { auth, http, firstValueFrom } = await authHttpFixture(t);
  const user = workerUser();
  const login = firstValueFrom(auth.login("test", "Password7"));
  http.expectOne(r => r.url.endsWith("/auth/login")).flush({ accessToken: "original", user });
  await login;
  const context = () => firstValueFrom(auth.reloadWorkerContext());
  const concurrent = Promise.all([context(), context()]);
  const me = http.expectOne(r => r.url.endsWith("/auth/me"));
  assert.equal(me.request.cache, "no-store");
  assert.equal(me.request.headers.get("Authorization"), "Bearer original");
  me.flush({ ...user, subscription: { ...user.subscription, workerLocationRequired: true } });
  const [a, b] = await concurrent;
  assert.equal(a, b);
  assert.equal(auth.user(), a);
  assert.equal(a.subscription.workerLocationRequired, true);
  for (const mismatch of [{ companyId: "otro" }, { id: "eva" }]) {
    const rejected = context();
    http.expectOne(r => r.url.endsWith("/auth/me")).flush({ ...user, ...mismatch });
    await assert.rejects(rejected, error => error.status === 403);
    assert.equal(auth.user(), a);
  }
});

test("renovar el token recarga el contexto confirmado de compañía antes de notificar", async t => {
  const { auth, http, firstValueFrom } = await authHttpFixture(t);
  const oldUser = { role: "company_admin", subscription: { planCode: "history", historyTrackPayment: true } };
  const login = firstValueFrom(auth.login("test", "Password7"));
  http.expectOne(r => r.url.endsWith("/auth/login")).flush({ accessToken: "old", user: oldUser });
  await login;
  let updates = 0;
  auth.contextUpdated.subscribe(() => updates++);
  const refresh = firstValueFrom(auth.refreshAccessToken());
  http.expectOne(r => r.url.endsWith("/auth/refresh")).flush({ accessToken: "new" });
  await new Promise(resolve => setImmediate(resolve));
  const me = http.expectOne(r => r.url.endsWith("/auth/me"));
  assert.equal(me.request.headers.get("Authorization"), "Bearer new");
  assert.equal(updates, 0);
  me.flush({ ...oldUser, subscription: { ...oldUser.subscription, historyTrackPayment: false } });
  assert.equal(await refresh, "new");
  assert.equal(auth.user().subscription.historyTrackPayment, false);
  assert.equal(updates, 1);
});

test("al subir de plan las filas monetarias conservan seguimiento y las simples respetan sus opciones", async t => {
  const { HistoryPage } = await import("../src/app/features/history/history.page.ts");
  const { page, http } = await searchPageFixture(t, HistoryPage, {}, {
    planCode: "essential", historyTrackOperationalStatus: false, historyTrackPayment: false,
  });
  http.expectOne(r => r.url.endsWith("/service-history")).flush({ items: [], hasNextPage: false });
  assert.equal(page.showStatus(), true);
  assert.equal(page.showPayment(), true);
  const simple = { ...order, tracking: { operationalStatusEnabled: false, paymentEnabled: false } };
  assert.equal(page.statusVisible(simple), false);
  assert.equal(page.paymentVisible(simple), false);
  assert.equal(page.statusVisible({ ...order, mode: "monetary" }), true);
  assert.equal(page.paymentVisible({ ...order, mode: "monetary" }), true);
});

test("solo consulta y proyecciones monetarias no permiten registrar valores sin seguimiento", t => {
  const f = fixture(t, ["orders.view"]);
  const page = f.component(HistoryOrderDetailPage);
  f.request("GET", "history-orders/visit").flush({ ...order, status: null, paymentStatus: null });
  assert.equal(page.canEdit(), false);
  assert.equal(page.canPay(), false);
  assert.deepEqual(page.transitions(), []);
  page.pay("paid"); page.changeStatus("in_progress");
  f.http.expectNone(() => true);
  const admin = fixture(t, ["orders.edit", "orders.change_status", "orders.manage_payment"]);
  const projected = admin.component(HistoryOrderDetailPage);
  admin.request("GET", "history-orders/visit").flush({
    ...order, mode: "monetary", view: "service_history", paymentStatus: null, actions: undefined, tracking: undefined,
  });
  assert.equal(projected.canEdit(), false);
  assert.equal(projected.canPay(), false);
  assert.deepEqual(projected.transitions(), []);
  projected.pay("paid"); projected.changeStatus("completed");
  admin.http.expectNone(() => true);
});

test("el selector de cliente de una orden espera Buscar y valida texto recortado", async t => {
  const f=fixture(t,['clients.view']);const page=f.component(OrderWizardPage);page.loading.set(false);
  for(const value of ['a',' ab ','  x  ']) {
    page.clientSearch.setValue(value);assert.equal(page.searchingClients(),false);
    page.findClients();f.http.expectNone(()=>true);
    assert.equal(page.clientSearchError(),'Escribe al menos 3 caracteres para buscar');
  }
  for(const value of [' abc ','710432','   ']) {
    page.clientSearch.setValue(value);await new Promise(r=>setTimeout(r,330));f.http.expectNone(()=>true);
    page.findClients();assert.equal(page.clientSearchError(),'');
    f.http.expectOne(r=>r.params.get('search')===value.trim()).flush({items:[],totalItems:0});
  }
});

test("la X del selector de cliente vuelve a mostrar los clientes activos", (t) => {
  const f = fixture(t, ["clients.view"]);
  const page = f.component(OrderWizardPage);
  page.loading.set(false);
  page.clientSearch.setValue("710432");
  page.findClients();
  const filtered = f.http.expectOne((r) => r.params.get("search") === "710432");
  page.onClientSearchInput("");
  assert.equal(filtered.cancelled, true);
  assert.equal(page.appliedClientSearch(), "");
  const cleared = f.http.expectOne((r) => (r.params.get("search") ?? "") === "");
  assert.equal(cleared.request.params.get("page"), "1");
  assert.equal(cleared.request.params.get("isActive"), "true");
  cleared.flush({ items: [{ id: "activo" }], totalItems: 1 });
  assert.deepEqual(page.clients(), [{ id: "activo" }]);
  page.onClientSearchInput("");
  f.http.expectNone(() => true);
});

test("el alta respeta responsable obligatorio y permiso de edición en ambos planes", t => {
  for (const feature of ["service_orders", "history_orders"]) {
    for (const canEdit of [false, true]) {
      const f = fixture(t, canEdit ? ["orders.create", "orders.edit"] : ["orders.create"], feature);
      f.auth.user = () => ({ subscription: { usable: true, orderAssignment: { enabled: true, assigneeRequired: true } } });
      const page = f.component(OrderWizardPage);
      page.orderForm.controls.customerId.setValue("cliente");
      page.selectVehicle({ id: "vehiculo" });
      page.goTo(3);
      page.work.set("Revisión");
      if (!page.simple) page.items.at(0).patchValue({ description: "Revisión", unitPrice: 100 });
      const save = () => page.simple ? page.saveHistory() : page.saveOrder();
      assert.equal(page.canAssign(), canEdit);
      assert.equal(page.missingAssignee(), true);
      save();
      f.http.expectNone(() => true);
      page.assigneeId.set("rosa");
      save();
      if (canEdit) {
        const call = f.http.expectOne(r => r.method === "POST" && r.url.endsWith(page.simple ? "/history-orders" : "/orders"));
        assert.equal(call.request.body.assigneeId, "rosa");
        call.flush(order);
      } else {
        f.http.expectNone(() => true);
      }
    }
  }
});

test("filtrar por responsable reinicia la página y conserva la búsqueda en ambas listas", async t => {
  const { OrdersPage } = await import("../src/app/features/orders/orders.page.ts");
  const { HistoryPage } = await import("../src/app/features/history/history.page.ts");
  for (const Type of [OrdersPage, HistoryPage]) {
    const { page, http } = await searchPageFixture(t, Type, { search: "Martín", page: "2", vehicleId: "auto" },
      { usable: true, orderAssignment: { enabled: true } });
    const request = () => http.expectOne(r => r.url.endsWith(Type === OrdersPage ? "/orders" : "/service-history"));
    request().flush({ items: [], page: 2 });
    for (const value of ["rosa", "unassigned", ""]) {
      page.filterByAssignee(value);
      const call = request();
      assert.equal(call.request.params.get("assigneeId"), value || null);
      assert.equal(call.request.params.get("page"), "1");
      assert.equal(call.request.params.get("search"), "Martín");
      assert.equal(call.request.params.get("vehicleId"), "auto");
      call.flush({ items: [], page: 1 });
    }
  }
});

const androidPhone = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Mobile/15E148 Safari/604.1";

async function locationFixture(t) {
  const { authInterceptor } = await import("../src/app/core/auth/auth.interceptor.ts");
  const { workerLocationInterceptor } = await import("../src/app/core/auth/worker-location.interceptor.ts");
  const { WorkerLocationService } = await import("../src/app/core/auth/worker-location.service.ts");
  const { PhoneDeviceService } = await import("../src/app/core/auth/phone-device.service.ts");
  const { environment } = await import("../src/environments/environment.ts");
  const readings = [];
  const navigator = {
    userAgent: androidPhone, platform: "Linux armv8l", maxTouchPoints: 5,
    geolocation: {
      getCurrentPosition(success, fail, options) { readings.push({ success, fail, options }); },
    },
  };
  const view = { navigator, screen: { width: 390, height: 844 } };
  const worker = {
    id: "ana", role: "worker", companyId: "taller",
    subscription: { usable: true, workerLocationRequired: true,
      orderAssignment: { enabled: true, workerAccessEnabled: true } },
  };
  const auth = {
    user: signal(worker), token: "original", contextUpdated: new Subject(),
    reloadWorkerContext() { return of(this.user()); },
    refreshAccessToken() { this.token = "nuevo"; return of(this.token); },
  };
  const injector = createEnvironmentInjector([
    ...provideHttpClientTesting(),
    { provide: DOCUMENT, useValue: { defaultView: view } },
    { provide: AuthService, useValue: auth },
    { provide: ActivatedRoute, useValue: {
      snapshot: {}, paramMap: of(convertToParamMap({ id: "visit" })),
    } },
    { provide: Router, useValue: { navigate() {} } },
    { provide: PhoneDeviceService, useFactory: () => new PhoneDeviceService() },
    { provide: WorkerLocationService, useFactory: () => new WorkerLocationService() },
    { provide: HttpClient, useFactory: () => {
      const backend = inject(HttpBackend);
      return new HttpClient({
        handle: request => runInInjectionContext(injector, () =>
          authInterceptor(request, authenticated => runInInjectionContext(injector, () =>
            workerLocationInterceptor(authenticated, next => backend.handle(next))))),
      });
    } },
    { provide: OrdersService, useFactory: () => new OrdersService() },
  ]);
  const http = injector.get(HttpTestingController);
  t.after(() => { try { http.verify(); } finally { injector.destroy(); } });
  const fix = (latitude = 12.34, timestamp = Date.now()) => ({
    coords: { latitude, longitude: -0.0000001, accuracy: 8.5 }, timestamp,
  });
  return {
    http, auth, readings, fix, navigator, view, worker, api: environment.apiUrl,
    component: Type => runInInjectionContext(injector, () => new Type()),
    devices: injector.get(PhoneDeviceService),
    locations: injector.get(WorkerLocationService),
    orders: injector.get(OrdersService), client: injector.get(HttpClient),
    settle: () => new Promise(resolve => setImmediate(resolve)),
  };
}

test("el teléfono sigue reconocido en horizontal, desplegado y con distintas resoluciones", async t => {
  const { view, navigator, devices } = await locationFixture(t);
  for (const [userAgent, platform, userAgentData] of [
    [androidPhone, "Linux armv8l", { platform: "Android", mobile: true }],
    [androidPhone.replace("10; K", "14; SM-F946B"), "Linux armv8l"],
    ["Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0", "Linux armv8l"],
    [iphone, "iPhone"],
    [iphone.replace("Version/18.3", "CriOS/133.0.6943.84"), "iPhone"],
    [iphone.replace("Version/18.3", "FxiOS/134.0"), "iPhone"],
  ]) {
    Object.assign(navigator, { userAgent, platform, userAgentData });
    for (const [width, height] of [[320, 568], [844, 390], [920, 904], [1440, 3200]]) {
      view.screen = { width, height };
      assert.equal(devices.isPhone(), true, userAgent);
    }
  }
});

test("una pantalla pequeña o táctil no convierte PC, Mac, tablets o perfiles ambiguos en teléfonos", async t => {
  const { devices, view, navigator } = await locationFixture(t);
  view.screen = { width: 320, height: 560 };
  view.matchMedia = () => ({ matches: true });
  for (const [userAgent, platform, userAgentData] of [
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36", "Win32"],
    ["Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0", "Linux x86_64"],
    [iphone.replace("iPhone; CPU iPhone OS 18_3 like Mac OS X", "Macintosh; Intel Mac OS X 10_15_7"), "MacIntel"],
    [iphone.replace("iPhone; CPU iPhone", "iPad; CPU"), "iPad"],
    [androidPhone.replace(" Mobile", ""), "Linux armv8l"],
    [androidPhone.replace("10; K", "14; SM-X700"), "Linux armv8l"],
    ["Mozilla/5.0 (Android 14; Tablet; rv:133.0) Gecko/133.0 Firefox/133.0", "Linux armv8l"],
    [androidPhone, "Win32"],
    [iphone, "MacIntel"],
    [androidPhone, "Linux armv8l", { mobile: false, platform: "Android" }],
    [androidPhone, "Linux armv8l", { mobile: true, platform: "Windows" }],
    ["", "", { mobile: true, platform: "Android" }],
    ["Android Mobile", ""],
  ]) {
    Object.assign(navigator, { userAgent, platform, userAgentData });
    assert.equal(devices.isPhone(), false, userAgent);
  }
});

test("comprueba el soporte táctil y solo usa el lado corto como apoyo en navegadores antiguos", async t => {
  const { devices, view, navigator } = await locationFixture(t);
  navigator.maxTouchPoints = 0;
  view.ontouchstart = null;
  assert.equal(devices.isPhone(), false);
  delete navigator.maxTouchPoints;
  view.screen = { width: 844, height: 390 };
  assert.equal(devices.isPhone(), true);
  delete view.ontouchstart;
  assert.equal(devices.isPhone(), false);
  view.screen = { width: 920, height: 904 };
  view.matchMedia = query => ({ matches: query === "(any-pointer: coarse)" });
  assert.equal(devices.isPhone(), true);
  view.navigator = undefined;
  assert.equal(devices.isPhone(), false);
});

test("el dispositivo rechazado no solicita ubicación ni envía órdenes u observaciones", async t => {
  const { navigator, orders, readings, settle, http, auth, worker, locations } = await locationFixture(t);
  const read = t.mock.method(locations, "read");
  navigator.platform = "Win32";
  const errors = [];
  for (const request of [
    orders.workerOrders(1, "MIS"), orders.workerOrder("id"),
    orders.workerObservationSummary("id"), orders.addObservations("id", [{ observation: "Revisar" }]),
  ]) request.subscribe({ error: error => errors.push(error) });
  await settle();
  assert.equal(readings.length, 0);
  assert.equal(read.mock.callCount(), 0);
  http.expectNone(() => true);
  assert.equal(errors.length, 4);
  for (const error of errors) {
    assert.equal(error.status, 403);
    assert.deepEqual(error.error, { code: "WORKER_LOCATION_DENIED", message: "Información no disponible" });
  }
  auth.user.set({ ...worker, subscription: { ...worker.subscription, workerLocationRequired: false } });
  orders.workerOrder("id").subscribe();
  http.expectOne(r => r.url.endsWith("/worker-orders/id")).flush({});
  assert.equal(readings.length, 0);
});

test("la primera petición tras desactivar o activar la restricción respeta el cambio sin recargar", async t => {
  const { auth, worker, http, orders, readings, fix, settle } = await locationFixture(t);
  for (const required of [false, true]) {
    const context = new Subject();
    auth.reloadWorkerContext = () => context;
    orders.workerOrder("id").subscribe();
    http.expectNone(() => true);
    assert.equal(readings.length, 0);
    auth.user.set({ ...worker, subscription: { ...worker.subscription, workerLocationRequired: required } });
    context.next(auth.user());
    context.complete();
    assert.equal(readings.length, required ? 1 : 0);
    if (required) {
      http.expectNone(() => true);
      readings[0].success(fix());
      await settle();
    }
    const detail = http.expectOne(r => r.url.endsWith("/worker-orders/id"));
    assert.equal(detail.request.headers.has("X-Worker-Latitude"), required);
    detail.flush({});
  }
});

test("ubicación comparte solo una lectura pendiente entre órdenes y observaciones del colaborador", async t => {
  const { http, orders, readings, fix, settle } = await locationFixture(t);
  orders.workerOrders(2, "MIS").subscribe();
  orders.workerOrder("id").subscribe();
  orders.workerObservationSummary("id").subscribe();
  orders.addObservations("id", [{ observation: "Revisar" }]).subscribe();
  http.expectNone(() => true);
  assert.equal(readings.length, 1);
  assert.equal(readings[0].options.maximumAge, 0);
  assert.equal(readings[0].options.enableHighAccuracy, true);
  const position = fix(12.34567890123456, Date.now() - 250);
  readings[0].success(position);
  await settle();
  const sent = http.match(() => true);
  assert.equal(sent.length, 4);
  assert.equal(sent[0].request.params.get("search"), "MIS");
  assert.equal(sent[0].request.params.get("page"), "2");
  assert.deepEqual(sent[3].request.body, { items: [{ observation: "Revisar" }] });
  for (const { request } of sent) {
    assert.equal(request.headers.get("Authorization"), "Bearer original");
    assert.equal(request.headers.get("X-Worker-Latitude"), "12.34567890123456");
    assert.equal(request.headers.get("X-Worker-Longitude"), "-0.0000001");
    assert.equal(request.headers.get("X-Worker-Accuracy"), "8.5");
    assert.equal(request.headers.get("X-Worker-Timestamp"), String(position.timestamp));
    assert.equal(request.redirect, "error");
    assert.ok(!request.urlWithParams.includes("12.345"));
  }
  orders.workerOrders(3, "MIS").subscribe();
  assert.equal(readings.length, 2);
  readings[1].success(fix(13));
  await settle();
  const fresh = http.expectOne(() => true);
  assert.equal(fresh.request.headers.get("X-Worker-Latitude"), "13");
  for (const req of [...sent, fresh]) req.flush({});
});

test("ubicación excluye otros roles, sesiones sin restricción, autenticación y destinos externos", async t => {
  const { client, http, auth, worker, readings, api, devices } = await locationFixture(t);
  const detect = t.mock.method(devices, "isPhone");
  for (const path of ["/auth/login", "/auth/me", "/auth/refresh", "/auth/logout", "/users/me/password",
    "/worker-orders-extra", "/worker-orders/../auth/me", "/orders", "/worker-orders/id/pdf"]) {
    client.get(api + path).subscribe();
  }
  client.post(api + "/worker-orders/id", {}).subscribe();
  client.get("https://externo.example/api/worker-orders").subscribe();
  client.get("https://externo.example/?next=" + api + "/worker-orders").subscribe();
  for (const user of [
    null, ...["company_admin", "platform_admin", "admin", "user"].map(role => ({ ...worker, role })),
    { ...worker, mustChangePassword: true },
    { ...worker, subscription: { ...worker.subscription, workerLocationRequired: false } },
    { ...worker, subscription: { ...worker.subscription, workerLocationRequired: undefined } },
  ]) {
    auth.user.set(user);
    client.get(api + "/worker-orders").subscribe();
  }
  assert.equal(detect.mock.callCount(), 0);
  assert.equal(readings.length, 0);
  for (const req of http.match(() => true)) {
    assert.ok(!req.request.headers.keys().some(key => /^x-worker-/i.test(key)));
    req.flush({});
  }
});

test("ubicación bloquea el envío ante denegación, errores o lecturas antiguas, y permite reintentar", async t => {
  const { http, orders, readings, fix, settle, navigator } = await locationFixture(t);
  const errors = [];
  const start = () => orders.workerOrders(1, "").subscribe({ error: e => errors.push(e.error) });
  start(); start();
  readings[0].fail({ code: 1, message: "privado" });
  await settle();
  assert.equal(errors.length, 2);
  assert.deepEqual(errors[0], {
    code: "WORKER_LOCATION_PERMISSION_DENIED", message: "Debes activar tu ubicación para continuar",
  });
  start();
  readings[1].fail({ code: 3 });
  await settle();
  start();
  readings[2].success(fix(10, Date.now() - 61_000));
  await settle();
  delete navigator.geolocation;
  start();
  await settle();
  assert.equal(errors.length, 5);
  for (const error of errors.slice(2)) {
    assert.deepEqual(error, { code: "WORKER_LOCATION_DENIED", message: "Información no disponible" });
  }
  http.expectNone(() => true);
});

test("ubicación no envía solicitudes canceladas ni comparte una lectura al cambiar de sesión", async t => {
  const { http, orders, auth, worker, readings, fix, settle } = await locationFixture(t);
  const errors = [];
  orders.workerOrders(1, "").subscribe().unsubscribe();
  orders.workerOrder("a").subscribe({ error: e => errors.push(e.status) });
  auth.user.set({ ...worker, id: "eva", companyId: "otro" });
  orders.workerOrder("b").subscribe();
  assert.equal(readings.length, 2);
  readings[0].success(fix());
  await settle();
  assert.deepEqual(errors, [403]);
  http.expectNone(() => true);
  readings[1].success(fix(20));
  await settle();
  const sent = http.expectOne(req => req.url.endsWith("/worker-orders/b"));
  assert.equal(sent.request.headers.get("X-Worker-Latitude"), "20");
  sent.flush({});
});

test("ubicación se renueva al reintentar con un token nuevo y conserva el rechazo del backend", async t => {
  const { http, orders, readings, fix, settle } = await locationFixture(t);
  let rejected;
  orders.workerOrder("id").subscribe({ error: e => { rejected = e; } });
  readings[0].success(fix());
  await settle();
  http.expectOne(() => true).flush({}, { status: 401, statusText: "Unauthorized" });
  assert.equal(readings.length, 2);
  http.expectNone(() => true);
  readings[1].success(fix(14));
  await settle();
  const retry = http.expectOne(() => true);
  assert.equal(retry.request.headers.get("Authorization"), "Bearer nuevo");
  assert.equal(retry.request.headers.get("X-Worker-Latitude"), "14");
  const body = { code: "WORKER_LOCATION_DENIED", message: "Información no disponible" };
  retry.flush(body, { status: 403, statusText: "Forbidden" });
  assert.deepEqual(rejected.error, body);
  assert.equal(readings.length, 2);
});

test("Mis órdenes limpia los datos al volver a consultar y descarta respuestas anteriores", async t => {
  const { WorkerOrdersPage } = await import("../src/app/features/orders/worker-orders.page.ts");
  const f = fixture(t, []);
  f.auth.user = workerUser;
  const page = f.component(WorkerOrdersPage);
  const initial = f.request("GET", "worker-orders");
  assert.deepEqual(initial.request.params.keys(), ["page"]);
  initial.flush({ items: [{ id: "propia" }], hasNextPage: true });
  assert.equal(page.result().items[0].id, "propia");
  page.load(2);
  const late = f.request("GET", "worker-orders");
  assert.equal(page.result(), null);
  page.load(1);
  assert.equal(late.cancelled, true);
  f.request("GET", "worker-orders").flush(null, { status: 401, statusText: "Unauthorized" });
  assert.equal(page.result(), null);
  assert.equal(page.loading(), false);
});

function collaboratorReset(t, permissions = ["users.manage"]) {
  const f = fixture(t, permissions);
  const user = signal({ ...workerUser(), role: "admin" });
  f.auth.user = user;
  const page = f.component(CollaboratorsPage);
  const row = {
    id: "ana", fullName: "Ana López", isActive: true,
    account: { loginName: "ana@taller", isActive: true },
  };
  page.ngOnInit();
  f.request("GET", "collaborators").flush([row]);
  const password = "Temporal81";
  const valid = { password, confirmation: password, acknowledged: true };
  const empty = { password: "", confirmation: "", acknowledged: false };
  const patch = () => f.request("PATCH", "collaborators/ana/account/password", { password });
  return { ...f, page, row, user, valid, empty, patch };
}

test("Colaboradores exige administrador, permiso, suscripción y cuenta activa para restablecer", t => {
  const { page, row, user, auth, valid, empty } = collaboratorReset(t);
  const admin = user();
  const disabled = { ...row, account: { ...row.account, isActive: false } };
  for (const denied of [disabled, { ...row, isActive: false }, { ...row, account: undefined }]) {
    page.openPasswordReset(denied);
    assert.equal(page.passwordTarget(), null);
  }
  for (const role of ["worker", "user", "platform_admin"]) {
    user.set({ ...admin, role });
    assert.equal(page.canResetPassword(row), false);
  }
  for (const role of ["admin", "company_admin"]) {
    user.set({ ...admin, role });
    assert.equal(page.canResetPassword(row), true);
  }
  page.openPasswordReset(row);
  page.passwordForm.setValue(valid);
  user.set({ ...admin, subscription: { usable: true, orderAssignment: { workerAccessEnabled: false } } });
  page.resetPassword();
  auth.contextUpdated.next();
  assert.equal(page.passwordTarget(), null);
  assert.deepEqual(page.passwordForm.getRawValue(), empty);
  user.set({ ...admin, subscription: { ...admin.subscription, usable: false } });
  assert.equal(page.canResetPassword(row), false);
  assert.equal(collaboratorReset(t, []).page.canResetPassword(row), false);
});

test("Colaboradores valida y confirma la contraseña, evita envíos dobles y limpia al guardar", t => {
  const { page, row, valid, empty, patch } = collaboratorReset(t);
  page.openPasswordReset(row);
  for (const invalid of [
    { ...valid, password: "corta", confirmation: "corta" },
    { ...valid, confirmation: "Distinta82" },
    { ...valid, acknowledged: false },
  ]) {
    page.passwordForm.setValue(invalid);
    assert.equal(page.passwordForm.invalid, true);
    page.resetPassword();
    assert.equal(page.resetting(), false);
  }
  page.passwordForm.setValue(valid);
  page.resetPassword();
  page.resetPassword();
  page.closePasswordReset();
  assert.equal(page.resetting(), true);
  assert.equal(page.passwordTarget(), row);
  patch().flush(null, { status: 204, statusText: "No Content" });
  assert.equal(page.resetting(), false);
  assert.equal(page.passwordTarget(), null);
  assert.deepEqual(page.passwordForm.getRawValue(), empty);
  assert.match(page.notice(), /Ana López/);
  assert.ok(!page.notice().includes(valid.password));
  assert.deepEqual(page.rows(), [row]);
});

test("Colaboradores descarta la contraseña al cancelar o fallar y permite reintentar", t => {
  const { page, row, valid, empty, patch } = collaboratorReset(t);
  page.openPasswordReset(row);
  page.passwordForm.setValue(valid);
  page.closePasswordReset();
  assert.deepEqual(page.passwordForm.getRawValue(), empty);
  page.openPasswordReset(row);
  page.passwordForm.setValue(valid);
  page.resetPassword();
  patch().flush(null, { status: 500, statusText: "Internal Server Error" });
  assert.equal(page.resetting(), false);
  assert.equal(page.passwordTarget(), row);
  assert.match(page.resetError(), /No pudimos/);
  assert.equal(page.notice(), "");
  assert.deepEqual(page.passwordForm.getRawValue(), empty);
  page.passwordForm.setValue(valid);
  page.resetPassword();
  patch().flush(null, { status: 204, statusText: "No Content" });
  assert.equal(page.resetError(), "");
  assert.equal(page.passwordTarget(), null);
});

function workerUser() {
  return {
    id: "ana",
    role: "worker",
    companyId: "taller-a",
    mustChangePassword: false,
    subscription: {
      usable: true,
      orderAssignment: { enabled: true, workerAccessEnabled: true },
    },
  };
}

test("Mis órdenes aplica la búsqueda explícita, conserva filtros al paginar y limpia al borrar", async t => {
  const { WorkerOrdersPage } = await import("../src/app/features/orders/worker-orders.page.ts");
  const f = fixture(t, []);
  f.auth.user = workerUser;
  const page = f.component(WorkerOrdersPage);
  const get = () => f.request("GET", "worker-orders");
  get().flush({ items: [], hasNextPage: false });
  page.find(" ab  ");
  assert.match(page.searchError(), /al menos 3/);
  page.onSearchInput("ABC");
  f.http.expectNone(() => true);
  page.find("  ABC  ");
  const found = get();
  assert.equal(found.request.params.get("page"), "1");
  assert.equal(found.request.params.get("search"), "ABC");
  found.flush({ items: [{ id: "a" }], hasNextPage: true });
  page.load(2);
  const next = get();
  assert.equal(next.request.params.get("search"), "ABC");
  page.onSearchInput("");
  assert.equal(next.cancelled, true);
  const reset = get();
  assert.equal(reset.request.params.has("search"), false);
  assert.equal(reset.request.params.get("page"), "1");
  reset.flush({ items: [{ id: "b" }], hasNextPage: false });
  f.auth.user = () => ({ ...workerUser(), role: "user" });
  f.auth.contextUpdated.next();
  assert.equal(page.result(), null);
  page.load(1);
  f.http.expectNone(() => true);
});

const { WorkerOrderDetailPage } = await import("../src/app/features/orders/worker-order-detail.page.ts");
const { WorkerOrdersPage } = await import("../src/app/features/orders/worker-orders.page.ts");
const { adminObservations } = await import("../src/app/features/orders/order-observations.component.ts");
const { canAccessWorkerOrders } = await import("../src/app/core/auth/auth.models.ts");

function workerDetail(t, mode = "simple") {
  const f = fixture(t, []);
  f.auth.user = workerUser;
  f.route.paramMap = new BehaviorSubject(convertToParamMap({ id: "visit" }));
  const page = f.component(WorkerOrderDetailPage);
  const original = { id: "1", observation: "Filtro — 1 pza", createdByName: "Eva" };
  const detail = {
    id: "visit", folio: "104", vehicle: "Ford 2020", mode, observations: [original],
    canAddObservations: true,
    ...(mode === "simple" ? { workPerformed: "Servicio" } : { items: [] }),
  };
  f.request("GET", "worker-orders/visit").flush(detail);
  page.edit();
  page.rows.at(0).setValue("  Revisar aceite\nantes de entregar.  ");
  const input = { observation: "Revisar aceite\nantes de entregar." };
  const post = (items = [input]) => f.request("POST", "worker-orders/visit/observations", { items });
  return { ...f, page, detail, input, post };
}

for (const mode of ["simple", "monetary"]) {
  test("Mis órdenes deja en solo lectura una orden anterior cancelada en " + mode, t => {
    const { page, detail, request, http, post } = workerDetail(t, mode);
    page.save();
    post().flush(null, { status: 400, statusText: "Bad Request" });
    request("GET", "worker-orders/visit").flush({
      ...detail, status: null, canAddObservations: false,
    });
    assert.equal(page.canAddObservations(), false);
    assert.equal(page.editing(), false);
    assert.deepEqual(page.order().observations, detail.observations);
    page.edit();
    page.save();
    assert.equal(page.editing(), false);
    http.expectNone(() => true);
  });

  test("Mis órdenes conserva el trabajo operativo y permite observar una orden terminada en " + mode, t => {
    const { page, detail, request, post, input } = workerDetail(t, mode);
    page.load();
    request("GET", "worker-orders/visit").flush({
      ...detail, items: undefined, workPerformed: "Trabajo corregido", status: "completed",
    });
    assert.equal(page.order().workPerformed, "Trabajo corregido");
    assert.ok(page.canAddObservations());
    page.save();
    post().flush([{ ...input, id: "2" }]);
    assert.equal(page.order().observations.length, 2);
  });

  test("Observaciones en " + mode + " conserva lo anterior y guarda varios renglones una sola vez", t => {
    const { page, post, input, detail } = workerDetail(t, mode);
    page.addRow();
    const second = { observation: "Revisar bujías." };
    page.rows.at(1).setValue(second.observation);
    page.save();
    page.save();
    assert.equal(page.saving(), true);
    const response = post([input, second]);
    page.removeRow(0);
    assert.equal(page.rows.length, 2);
    const saved = [{ ...input, id: "2" }, { ...second, id: "3" }];
    response.flush(saved);
    assert.deepEqual(page.order().observations, [...detail.observations, ...saved]);
    assert.match(page.notice(), /guardada/);
    assert.equal(page.editing(), false);
    assert.equal(page.saving(), false);
    assert.equal(page.rows.length, 1);
    assert.equal(page.rows.at(0).value, "");
  });
}

test("Observaciones valida texto, límite Unicode y número de campos antes de enviar", t => {
  const { page, http } = workerDetail(t);
  const row = page.rows.at(0);
  for (const invalid of ["", " \t\n\u00a0", "a".repeat(501), "x\u0000", "🚙".repeat(501)]) {
    row.setValue(invalid);
    page.save();
    assert.ok(row.invalid);
    assert.ok(page.saveError());
  }
  const max = "🚙".repeat(500);
  page.limitText({ value: max + "!", selectionStart: max.length + 1, setSelectionRange() {} }, row);
  assert.equal(row.value, max);
  assert.equal(page.characterCount(row.value), 500);
  assert.ok(row.valid);
  assert.equal(page.saveError(), "");
  page.addRow();
  page.save();
  assert.ok(page.rows.at(1).touched);
  assert.ok(page.saveError());
  page.removeRow(1);
  assert.equal(page.saveError(), "");
  assert.equal(page.rows.at(0).value, max);
  http.expectNone(() => true);
  for (let i = 0; i < 51; i++) page.addRow();
  assert.equal(page.rows.length, 50);
  page.removeRow(1);
  assert.equal(page.rows.length, 49);
  page.cancel();
  assert.equal(page.rows.length, 1);
});

test("Una cancelación al volver oculta el borrador y solo permite retomarlo al reabrir la misma orden", t => {
  const { page, detail, request, http, input, post } = workerDetail(t, "monetary");
  page.onVisibilityChange();
  request("GET", "worker-orders/visit").flush({
    ...detail, status: "cancelled", canAddObservations: false,
  });
  assert.equal(page.editing(), false);
  page.edit();
  page.save();
  http.expectNone(() => true);
  page.load();
  request("GET", "worker-orders/visit").flush({ ...detail, status: "in_progress" });
  page.edit();
  assert.equal(page.rows.at(0).value.trim(), input.observation);
  page.save();
  post().flush([{ ...input, id: "2" }]);
  assert.equal(page.order().observations.length, 2);
});

test("Observaciones limita lo insertado sin borrar el final ni separar caracteres Unicode", t => {
  const { page } = workerDetail(t);
  const row = page.rows.at(0);
  const insert = (prefix, text, suffix, accepted) => {
    const field = {
      value: prefix + text + suffix,
      selectionStart: (prefix + text).length,
      setSelectionRange(start, end) { this.selection = [start, end]; },
    };
    row.setValue(field.value);
    page.limitText(field, row);
    const caret = (prefix + accepted).length;
    assert.deepEqual(field.selection, [caret, caret]);
    assert.equal(row.value, prefix + accepted + suffix);
    assert.equal(page.characterCount(row.value), 500);
    assert.ok(row.valid);
  };
  insert("", "a", "x".repeat(495) + "FINAL", "");
  insert("🚙".repeat(490), "🔧texto pegado", "\nDetalle", "🔧t");
});

test("Observaciones permite reintentar una captura y comenzar otra sin arrastrar cambios", t => {
  const { page, post, input } = workerDetail(t);
  page.rows.at(0).markAsDirty();
  page.save();
  post().flush(null, { status: 503, statusText: "Unavailable" });
  assert.ok(page.form.dirty);
  page.save();
  post().flush([{ ...input, id: "2" }]);
  assert.match(page.notice(), /Observación guardada/);
  assert.ok(page.form.pristine);
  page.edit();
  assert.equal(page.notice(), "");
  assert.equal(page.rows.at(0).value, "");
});

test("Observaciones conserva el borrador en caso de error y lo descarta si la orden se reasigna", t => {
  const { page, post } = workerDetail(t);
  page.save();
  post().flush(null, { status: 503, statusText: "Unavailable" });
  assert.equal(page.saving(), false);
  assert.match(page.saveError(), /guardar/);
  assert.equal(page.rows.at(0).value, "  Revisar aceite\nantes de entregar.  ");
  page.save();
  post().flush(null, { status: 404, statusText: "Not found" });
  assert.equal(page.order(), null);
  assert.equal(page.editing(), false);
  assert.match(page.error(), /No se guardó/);
});

test("Mis órdenes revalida al volver, descarta respuestas tardías y oculta una orden revocada", t => {
  const f = workerDetail(t);
  f.document.hidden = true;
  f.page.onVisibilityChange();
  assert.equal(f.page.order(), null);
  f.document.hidden = false;
  f.page.onVisibilityChange();
  const observations = [...f.detail.observations, currentObservation];
  f.request("GET", "worker-orders/visit").flush({ ...f.detail, observations });
  assert.deepEqual(f.page.order().observations, observations);
  assert.equal(f.page.rows.at(0).value, "  Revisar aceite\nantes de entregar.  ");
  f.page.save();
  const first = f.post();
  f.route.paramMap.next(convertToParamMap({ id: "otra" }));
  assert.ok(first.cancelled);
  assert.equal(f.page.order(), null);
  assert.equal(f.page.editing(), false);
  f.request("GET", "worker-orders/otra").flush({ ...f.detail, id: "otra" });
  f.auth.user = () => ({ ...workerUser(), subscription: null });
  f.auth.contextUpdated.next();
  assert.equal(f.page.order(), null);
  f.page.load();
  f.http.expectNone(() => true);
});

function locationDenied(request, permission = false) {
  request.flush({
    code: permission ? "WORKER_LOCATION_PERMISSION_DENIED" : "WORKER_LOCATION_DENIED",
    message: "No debe mostrarse ningún detalle de la causa",
  }, { status: 403, statusText: "Forbidden" });
}

for (const mode of ["simple", "monetary"]) {
  test("ubicación en " + mode + " oculta la orden, conserva el borrador y no repite el envío", t => {
    const { page, post, input, request, detail, http, document } = workerDetail(t, mode);
    page.addRow();
    page.rows.at(1).setValue("  Segundo renglón  ");
    page.form.markAsDirty();
    const original = page.rows.getRawValue();
    page.save();
    locationDenied(post([input, { observation: "Segundo renglón" }]), true);
    assert.equal(page.order(), null);
    assert.equal(page.saving(), false);
    assert.equal(page.restriction(), "Debes activar tu ubicación para continuar");
    page.save();
    http.expectNone(() => true);
    page.load();
    assert.ok(page.loading());
    assert.equal(page.order(), null);
    locationDenied(request("GET", "worker-orders/visit"));
    assert.equal(page.restriction(), "Información no disponible");
    document.hidden = true;
    page.onVisibilityChange();
    document.hidden = false;
    page.onVisibilityChange();
    request("GET", "worker-orders/visit").flush({ ...detail, observations: [] });
    assert.equal(page.restriction(), null);
    assert.deepEqual(page.order().observations, []);
    assert.equal(page.editing(), true);
    assert.ok(page.form.dirty);
    assert.deepEqual(page.rows.getRawValue(), original);
    http.expectNone(() => true);
  });
}

test("ubicación descarta borradores al cambiar de orden, modalidad, compañía, colaborador o sesión", t => {
  for (const change of ["route", "id", "mode", "company", "worker", "logout"]) {
    const { page, request, detail, route, auth } = workerDetail(t);
    page.load();
    locationDenied(request("GET", "worker-orders/visit"));
    if (change === "route") {
      page.load();
      const pending = request("GET", "worker-orders/visit");
      route.paramMap.next(convertToParamMap({ id: "otra" }));
      assert.ok(pending.cancelled);
      request("GET", "worker-orders/otra").flush({ ...detail, id: "otra" });
    } else if (change === "id" || change === "mode") {
      page.load();
      request("GET", "worker-orders/visit").flush({
        ...detail, ...(change === "id" ? { id: "otra" } : { mode: "monetary" }),
      });
      if (change === "id") assert.equal(page.order(), null);
    } else {
      auth.user = () => change === "logout" ? null : {
        ...workerUser(), ...(change === "company" ? { companyId: "otro" } : { id: "eva" }),
      };
      auth.contextUpdated.next();
      assert.equal(page.order(), null);
    }
    assert.equal(page.editing(), false);
    assert.deepEqual(page.rows.getRawValue(), [""]);
  }
});

test("un fallo de conexión no descarta el borrador y los errores de sesión o permiso sí", t => {
  for (const [status, message] of [[401, /sesión/], [403, /permiso/], [404, /asignada/]]) {
    const { page, post, request } = workerDetail(t);
    page.save();
    locationDenied(post());
    page.load();
    request("GET", "worker-orders/visit").error(new Event("error"));
    assert.equal(page.restriction(), null);
    assert.match(page.error(), /conexión/);
    assert.equal(page.order(), null);
    assert.match(page.rows.at(0).value, /Revisar/);
    page.load();
    request("GET", "worker-orders/visit").flush(null, { status, statusText: "Error" });
    assert.equal(page.restriction(), null);
    assert.match(page.error(), message);
    assert.equal(page.order(), null);
    assert.equal(page.editing(), false);
    assert.deepEqual(page.rows.getRawValue(), [""]);
  }
});

test("Solo trabajadores habilitados acceden a Mis órdenes y administradores con consulta ven las observaciones", () => {
  const user = workerUser();
  assert.ok(canAccessWorkerOrders(user));
  for (const value of [
    null, { ...user, mustChangePassword: true }, { ...user, role: "admin" },
    { ...user, subscription: { ...user.subscription, usable: false } },
    { ...user, subscription: { usable: true, orderAssignment: { enabled: true, workerAccessEnabled: false } } },
  ]) assert.ok(!canAccessWorkerOrders(value));
  const rows = [{ id: "1" }];
  const auth = (role, view = true) => ({ user: () => ({ ...user, role }), hasPermission: () => view });
  assert.equal(adminObservations(auth("admin"), rows), rows);
  assert.deepEqual(adminObservations(auth("company_admin"), []), []);
  const disabled = {
    user: () => ({ role: "company_admin", subscription: { usable: true, orderAssignment: { workerAccessEnabled: false } } }),
    hasPermission: () => true,
  };
  assert.equal(adminObservations(disabled, rows), rows);
  assert.equal(adminObservations(disabled, []), null);
  assert.equal(adminObservations(auth("user"), rows), null);
  assert.equal(adminObservations(auth("worker"), rows), null);
  assert.equal(adminObservations(auth("admin", false), rows), null);
});

test("los badges distinguen observaciones actuales y anteriores en los tres listados", async t => {
  const { ObservationBadgeComponent } =
    await import("../src/app/features/orders/observation-badge.component.ts");
  const badge = fixture(t, []).component(ObservationBadgeComponent);
  const row = signal({ mode: "monetary", assigneeHasObservations: true, observationCount: 3 });
  badge.order = row;
  assert.equal(badge.label(), "Observaciones (3)");
  assert.equal(badge.current(), true);
  row.set({ mode: "simple", view: "service_history", assigneeHasObservations: false, observationCount: 2 });
  assert.equal(badge.label(), "Observaciones anteriores (2)");
  assert.equal(badge.current(), false);
  row.set({ hasOwnObservations: false, observationCount: 2 });
  assert.equal(badge.label(), "Observaciones anteriores (2)");
  row.set({ hasOwnObservations: true, observationCount: 3 });
  assert.equal(badge.label(), "Observaciones (3)");
});

const { ObservationDialogComponent, groupObservations } =
  await import("../src/app/features/orders/observation-dialog.component.ts");

test("el diálogo agrupa observaciones por colaborador aunque coincidan nombres o cambien al capturar", () => {
  const data = {
    assignee: { id: "b", fullName: "Alex" },
    observations: [
      { id: "1", createdByEmployeeId: "a", createdByName: "Alejandro" },
      { id: "2", createdByEmployeeId: "b", createdByName: "Alex" },
      { id: "3", createdByEmployeeId: "a", createdByName: "Alex" },
    ],
  };
  const groups = groupObservations(data);
  assert.deepEqual(groups.map(g => [g.name, g.current, g.items.map(i => i.id)]), [
    ["Alex", true, ["2"]],
    ["Alex", false, ["1", "3"]],
  ]);
  assert.equal(groupObservations({ ...data, assignee: null }).some(g => g.current), false);
  assert.deepEqual(groupObservations({ ...data, observations: [] }), []);
});

test("el diálogo consulta bajo demanda, cancela al cerrar y limpia los datos al cambiar de taller", t => {
  const f = fixture(t, ["orders.view"]);
  const user = signal({ id: "a", role: "admin", companyId: "taller-a" });
  f.auth.user = user;
  const dialog = f.component(ObservationDialogComponent);
  f.http.expectNone(() => true);
  dialog.open(order);
  const pending = f.request("GET", "service-history/simple/visit/observations");
  dialog.close();
  assert.equal(pending.cancelled, true);
  const other = { id: "otra", mode: "monetary" };
  const query = () => f.request("GET", "service-history/monetary/otra/observations");
  dialog.open(other);
  query().flush(null, { status: 503, statusText: "Unavailable" });
  assert.ok(dialog.error());
  assert.equal(dialog.summary(), null);
  dialog.open(other);
  query().flush({
    assignee: null,
    observations: [
      { ...currentObservation, createdByEmployeeId: "b" },
      { ...previousObservation, createdByEmployeeId: "a" },
    ],
  });
  assert.equal(dialog.error(), "");
  assert.equal(dialog.groups().length, 2);
  const entries = dialog.groups().flatMap(g => g.items);
  assert.deepEqual(entries.map(o => o.observation), [currentObservation.observation, previousObservation.observation]);
  const dates = entries.map(o => dialog.formatTime(o.createdAt));
  assert.notEqual(dates[0], dates[1]);
  for (const date of dates) assert.match(date, /2026.*\d{1,2}:\d{2}/);
  assert.equal(dialog.lastCapture(), dates[0]);
  user.update(u => ({ ...u, companyId: "taller-b" }));
  f.auth.contextUpdated.next();
  assert.equal(dialog.order(), null);
  assert.deepEqual(dialog.groups(), []);
  assert.equal(dialog.lastCapture(), "");
});

test("el interceptor oculta el detalle al bloquear el dispositivo y recupera el borrador sin enviarlo", async t => {
  const f = await locationFixture(t);
  const page = f.component(WorkerOrderDetailPage);
  const get = () => f.http.expectOne(r => r.method === "GET" && r.url.endsWith("/worker-orders/visit"));
  const detail = {
    id: "visit", mode: "simple", canAddObservations: true,
    observations: [{ id: "prev", observation: "Privada" }],
  };
  f.readings[0].success(f.fix());
  await f.settle();
  get().flush(detail);
  page.edit();
  page.rows.at(0).setValue("  Texto pendiente\nsegunda línea  ");
  page.form.markAsDirty();
  const draft = page.rows.getRawValue();

  const platform = f.navigator.platform;
  f.navigator.platform = "Win32";
  page.save();
  assert.equal(page.order(), null);
  assert.equal(page.saving(), false);
  assert.equal(page.restriction(), "Información no disponible");
  page.load();
  assert.equal(f.readings.length, 1);
  f.http.expectNone(() => true);

  f.navigator.platform = platform;
  page.load();
  f.readings[1].success(f.fix());
  await f.settle();
  assert.equal(page.order(), null);
  assert.equal(page.restriction(), "Información no disponible");
  get().flush({ ...detail, observations: [] });
  assert.equal(page.restriction(), null);
  assert.deepEqual(page.order().observations, []);
  assert.equal(page.editing(), true);
  assert.ok(page.form.dirty);
  assert.deepEqual(page.rows.getRawValue(), draft);
  f.http.expectNone(() => true);
});

test("el bloqueo del dispositivo cierra el diálogo y oculta Mis órdenes hasta revalidar el acceso", async t => {
  const f = await locationFixture(t);
  const page = f.component(WorkerOrdersPage);
  const dialog = f.component(ObservationDialogComponent);
  dialog.workerAccessDenied.subscribe(error => page.handleError(error));
  const list = () => f.http.expectOne(r => r.url.endsWith("/worker-orders"));
  const row = { id: "visit", observationCount: 1 };
  f.readings[0].success(f.fix());
  await f.settle();
  list().flush({ items: [row], hasNextPage: false });
  f.navigator.platform = "Win32";
  dialog.open(row);
  assert.equal(dialog.order(), null);
  assert.equal(dialog.summary(), null);
  assert.equal(page.result(), null);
  assert.equal(page.restriction(), "Información no disponible");
  f.http.expectNone(() => true);

  f.auth.user.update(user => ({
    ...user, subscription: { ...user.subscription, workerLocationRequired: false },
  }));
  page.load(page.page());
  list().flush({ items: [row], hasNextPage: false });
  assert.equal(page.restriction(), null);
  assert.deepEqual(page.result().items, [row]);
  assert.equal(f.readings.length, 1);
});

test("ubicación cierra el diálogo y oculta el listado hasta revalidar la búsqueda y la página", t => {
  const f = fixture(t, []);
  f.auth.user = workerUser;
  const page = f.component(WorkerOrdersPage);
  const dialog = f.component(ObservationDialogComponent);
  dialog.workerAccessDenied.subscribe(error => page.handleError(error));
  const list = () => f.request("GET", "worker-orders");
  const row = { id: "visit", observationCount: 1 };
  list().flush({ items: [], hasNextPage: false });
  page.find("ABC");
  list().flush({ items: [row], hasNextPage: true });
  page.load(2);
  list().flush({ items: [row], hasNextPage: false });
  dialog.open(row);
  locationDenied(f.request("GET", "worker-orders/visit/observations"));
  assert.equal(dialog.order(), null);
  assert.equal(dialog.summary(), null);
  assert.equal(page.result(), null);
  assert.equal(page.restriction(), "Información no disponible");
  page.load(page.page());
  assert.equal(page.result(), null);
  assert.equal(page.restriction(), "Información no disponible");
  const retry = list();
  assert.equal(retry.request.params.get("page"), "2");
  assert.equal(retry.request.params.get("search"), "ABC");
  retry.flush({ items: [row], hasNextPage: false });
  assert.equal(page.restriction(), null);
  assert.equal(page.result().items.length, 1);
  page.load(1);
  locationDenied(list(), true);
  assert.equal(page.restriction(), "Debes activar tu ubicación para continuar");
  assert.equal(page.result(), null);
});

test("Mis órdenes consulta observaciones como trabajador y separa autores homónimos sin identificadores personales", t => {
  const f = fixture(t, []);
  f.auth.user = workerUser;
  const dialog = f.component(ObservationDialogComponent);
  const row = { id: "visit", hasOwnObservations: true, observationCount: 3 };
  const query = () => f.request("GET", "worker-orders/visit/observations");
  dialog.open(row);
  query().flush({
    observations: [
      { ...previousObservation, createdByName: "Alex", authorGroup: "1", isCurrent: false },
      { ...currentObservation, createdByName: "Alex", authorGroup: "2", isCurrent: true },
      { ...previousObservation, id: "3", createdByName: "Alex", authorGroup: "1", isCurrent: false },
    ],
  });
  assert.deepEqual(dialog.groups().map(g => [g.current, g.items.map(i => i.id)]), [
    [true, ["2"]], [false, ["1", "3"]],
  ]);
  dialog.close();
  dialog.open(row);
  let denied;
  dialog.workerAccessDenied.subscribe(error => { denied = error; });
  query().flush(null, { status: 404, statusText: "Not found" });
  assert.equal(denied.status, 404);
  assert.equal(dialog.order(), null);
  assert.deepEqual(dialog.groups(), []);
  dialog.open(row);
  const pending = query();
  dialog.close();
  assert.ok(pending.cancelled);
});
