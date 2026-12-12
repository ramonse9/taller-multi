import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import ts from "typescript";
import "@angular/compiler";
import {
  createEnvironmentInjector,
  runInInjectionContext,
  inject,
} from "@angular/core";
import { HttpClient, HttpBackend } from "@angular/common/http";
import {
  provideHttpClientTesting,
  HttpTestingController,
} from "@angular/common/http/testing";
import { ActivatedRoute, Router } from "@angular/router";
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
const { ClientsPage } =
  await import("../src/app/features/clients/clients.page.ts");
const { ClientsService } =
  await import("../src/app/features/clients/clients.service.ts");
const { AuthService } = await import("../src/app/core/auth/auth.service.ts");
const { ThemeService } = await import("../src/app/core/theme/theme.service.ts");
const wait = () => new Promise((resolve) => setTimeout(resolve, 340));
const result = (page = 1, items = []) => ({
  page,
  limit: 20,
  totalItems: items.length,
  totalPages: 3,
  hasNextPage: true,
  items,
});
function fixture(t) {
  const injector = createEnvironmentInjector(
    [
      ...provideHttpClientTesting(),
      {
        provide: HttpClient,
        useFactory: () => new HttpClient(inject(HttpBackend)),
      },
      { provide: ClientsService, useFactory: () => new ClientsService() },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { queryParamMap: { get: () => null } } },
      },
      { provide: Router, useValue: { navigate: () => Promise.resolve(true) } },
      { provide: AuthService, useValue: { hasPermission: () => true } },
      { provide: ThemeService, useValue: { isDark: () => false } },
    ],
    null,
  );
  const http = injector.get(HttpTestingController);
  const page = runInInjectionContext(injector, () => new ClientsPage());
  t.after(() => {
    if (!injector.destroyed) injector.destroy();
    http.verify({ ignoreCancelled: true });
  });
  return { page, http, injector };
}
for (const term of [
  "+52 (667) 123-45-67",
  "667 123 45 67",
  "4567",
  "Ana López",
  "O’Connor",
  "LOPA900101AB1",
  "ana+ventas@example.com",
  "%_\\",
]) {
  test(`preserves search and HTTP encoding: ${term}`, (t) => {
    const { page, http } = fixture(t);
    page.search.setValue(term);
    page.load();
    const req = http.expectOne((r) => r.params.get("search") === term);
    assert.equal(
      new URL(req.request.urlWithParams).searchParams.get("search"),
      term,
    );
    assert.equal(req.request.method, "GET");
    req.flush(result());
    assert.equal(page.loading(), false);
  });
}
test("enforces 100 characters without imposing a phone mask", (t) => {
  const { page, http } = fixture(t);
  page.search.setValue("a".repeat(100));
  page.load();
  http.expectOne((r) => r.params.get("search").length === 100).flush(result());
  page.search.setValue("a".repeat(101));
  page.load();
  http.expectNone(() => true);
  assert.equal(page.search.invalid, true);
  assert.match(page.error(), /100/);
  assert.equal(page.loading(), false);
});
test("debounces input, cancels immediately and resets pagination", async (t) => {
  const { page, http } = fixture(t);
  page.ngOnInit();
  const old = http.expectOne(() => true);
  page.data.set(result(3));
  page.search.setValue("667");
  assert.equal(old.cancelled, true);
  page.search.setValue("+52 (667) 123-45-67");
  http.expectNone(() => true);
  await wait();
  const latest = http.expectOne(() => true);
  assert.equal(latest.request.params.get("page"), "1");
  assert.equal(latest.request.params.get("search"), "+52 (667) 123-45-67");
  latest.flush(result(1, [{ id: "latest", phone: "+52 6671234567" }]));
  assert.equal(page.data().items[0].id, "latest");
  assert.equal(page.loading(), false);
});
test("returning to previous search during debounce still loads it", async (t) => {
  const { page, http } = fixture(t);
  page.ngOnInit();
  http.expectOne(() => true).flush(result());
  page.search.setValue("4567");
  await wait();
  const old = http.expectOne(() => true);
  page.search.setValue("other");
  page.search.setValue("4567");
  assert.equal(old.cancelled, true);
  await wait();
  http.expectOne((r) => r.params.get("search") === "4567").flush(result());
  assert.equal(page.loading(), false);
});
test("filters and pagination cancel older requests and preserve loading and error states", (t) => {
  const { page, http } = fixture(t);
  page.load();
  const old = http.expectOne(() => true);
  page.filterBy(false);
  assert.equal(old.cancelled, true);
  assert.equal(page.loading(), true);
  const filtered = http.expectOne((r) => r.params.get("isActive") === "false");
  page.load(2);
  assert.equal(filtered.cancelled, true);
  http
    .expectOne((r) => r.params.get("page") === "2")
    .flush({}, { status: 500, statusText: "Error" });
  assert.equal(page.loading(), false);
  assert.match(page.error(), /No pudimos/);
  page.load();
  assert.equal(page.error(), "");
  http.expectOne(() => true).flush(result());
  assert.deepEqual(page.data().items, []);
});
test("destroying the page cancels both requests and pending debounce", async (t) => {
  const { page, http, injector } = fixture(t);
  page.ngOnInit();
  const pending = http.expectOne(() => true);
  page.search.setValue("4567");
  injector.destroy();
  assert.equal(pending.cancelled, true);
  await wait();
  http.expectNone(() => true);
});
