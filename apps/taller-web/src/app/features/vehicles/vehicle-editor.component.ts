import { normalizeVehicleSerial, vehicleSerialValidator } from "./vehicle-serial";
import { ChangeDetectionStrategy, Component, DestroyRef, Input, OnInit, computed, inject, output, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { finalize } from "rxjs";
import { AuthService } from "../../core/auth/auth.service";
import { apiErrorMessage } from "../../core/http/api-error";
import { PaginatedCatalog, VehicleBrand, VehicleModel } from "../vehicle-catalog/vehicle-catalog.models";
import { VehicleCatalogService } from "../vehicle-catalog/vehicle-catalog.service";
import { CreateVehicleInput, Vehicle } from "./vehicle.models";
import { VehiclesService } from "./vehicles.service";

@Component({
  selector: "app-vehicle-editor",
  imports: [ReactiveFormsModule],
  templateUrl: "./vehicle-editor.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VehicleEditorComponent implements OnInit {
  @Input({ required: true }) clientId = "";
  @Input() clientName = "";
  @Input() vehicle: Vehicle | null = null;
  readonly closed = output<void>();
  readonly saved = output<Vehicle>();
  private readonly vehiclesService = inject(VehiclesService);
  private readonly catalog = inject(VehicleCatalogService);
  private readonly destroyRef = inject(DestroyRef);
  readonly auth = inject(AuthService);
  readonly brands = signal<VehicleBrand[]>([]);
  readonly models = signal<VehicleModel[]>([]);
  readonly loadingModels = signal(false);
  readonly saving = signal(false);
  readonly savingCatalog = signal(false);
  readonly error = signal("");
  readonly catalogError = signal("");
  readonly catalogNotice = signal("");
  readonly editing = signal<Vehicle | null>(null);
  readonly maxYear = new Date().getFullYear() + 1;
  readonly canManageCatalog = computed(
    () =>
      this.auth.hasFeature("vehicle_catalog") &&
      this.auth.hasPermission("vehicle_catalog.manage") &&
      this.auth.hasPermission("vehicle_catalog.view"),
  );
  readonly canCreateVehicle = computed(
    () =>
      this.auth.hasPermission("vehicles.create") &&
      this.auth.hasPermission("vehicle_catalog.view"),
  );
  readonly canEditVehicle = computed(
    () =>
      this.auth.hasPermission("vehicles.edit") &&
      this.auth.hasPermission("vehicle_catalog.view"),
  );
  readonly brandSearch = new FormControl("", { nonNullable: true });
  readonly modelSearch = new FormControl("", { nonNullable: true });

  readonly form = new FormGroup({
    brandId: new FormControl("", {
      nonNullable: true,
      validators: [Validators.required],
    }),
    modelId: new FormControl("", {
      nonNullable: true,
      validators: [Validators.required],
    }),
    year: new FormControl<number | null>(null, {
      validators: [
        Validators.required,
        Validators.min(1886),
        Validators.max(this.maxYear),
      ],
    }),
    color: new FormControl("", {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(50)],
    }),
    numeroSerie: new FormControl("", {
      nonNullable: true,
      validators: [vehicleSerialValidator],
    }),
    licensePlate: new FormControl("", {
      nonNullable: true,
      validators: [Validators.maxLength(20)],
    }),
    isActive: new FormControl(true, { nonNullable: true }),
  });

  ngOnInit(): void {
    if (this.vehicle) this.openEdit(this.vehicle);
    else this.openCreate();
    if (!(this.vehicle ? this.canEditVehicle() : this.canCreateVehicle())) return;
    this.catalog.listBrands({ page: 1, limit: 100, search: "", isActive: true })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (page) => this.brands.set(page.items),
        error: (error: unknown) => this.error.set(apiErrorMessage(error, "No pudimos cargar las marcas.")) });
  }
  openCreate(): void {
    if (!this.canCreateVehicle()) return;
    this.editing.set(null);
    this.models.set([]);
    this.brandSearch.setValue("");
    this.modelSearch.setValue("");
    this.clearCatalogFeedback();
    this.form.reset({
      brandId: "",
      modelId: "",
      year: null,
      color: "",
      numeroSerie: "",
      licensePlate: "",
      isActive: true,
    });
  }

  openEdit(vehicle: Vehicle): void {
    if (!this.canEditVehicle()) return;
    this.editing.set(vehicle);
    this.brandSearch.setValue(vehicle.brandName);
    this.modelSearch.setValue(vehicle.modelName);
    this.clearCatalogFeedback();
    this.form.reset({
      brandId: vehicle.brandId,
      modelId: vehicle.modelId,
      year: vehicle.year,
      color: vehicle.color,
      numeroSerie: vehicle.numeroSerie ?? "",
      licensePlate: vehicle.licensePlate ?? "",
      isActive: vehicle.isActive,
    });
    this.loadModels(vehicle.brandId, vehicle.modelId);
  }

  closeEditor(): void {
    if (!this.saving() && !this.savingCatalog()) this.closed.emit();
  }

  brandSearchChanged(): void {
    this.clearCatalogFeedback();
    const brand = this.findBrand(this.brandSearch.value);
    const brandId = brand?.id ?? "";
    if (this.form.controls.brandId.value === brandId) return;
    this.form.controls.brandId.setValue(brandId);
    this.form.controls.modelId.setValue("");
    this.modelSearch.setValue("");
    this.models.set([]);
    if (brandId) this.loadModels(brandId);
  }

  modelSearchChanged(): void {
    this.clearCatalogFeedback();
    const model = this.findModel(this.modelSearch.value);
    this.form.controls.modelId.setValue(model?.id ?? "");
  }

  canCreateBrand(): boolean {
    const name = this.cleanCatalogName(this.brandSearch.value);
    return (
      this.canManageCatalog() &&
      name.length >= 2 &&
      name.length <= 100 &&
      !this.findBrand(name)
    );
  }

  canCreateModel(): boolean {
    const name = this.cleanCatalogName(this.modelSearch.value);
    return (
      this.canManageCatalog() &&
      !!this.form.controls.brandId.value &&
      name.length >= 1 &&
      name.length <= 100 &&
      !this.findModel(name)
    );
  }

  createBrand(): void {
    const name = this.cleanCatalogName(this.brandSearch.value);
    if (!this.canCreateBrand() || this.savingCatalog()) return;
    this.savingCatalog.set(true);
    this.clearCatalogFeedback();
    this.catalog
      .createBrand(name)
      .pipe(
        finalize(() => this.savingCatalog.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (brand) => {
          this.brands.update((brands) =>
            [...brands.filter(({ id }) => id !== brand.id), brand].sort(
              (left, right) => left.name.localeCompare(right.name, "es"),
            ),
          );
          this.brandSearch.setValue(brand.name);
          this.form.controls.brandId.setValue(brand.id);
          this.modelSearch.setValue("");
          this.form.controls.modelId.setValue("");
          this.models.set([]);
          this.catalogNotice.set(`Marca ${brand.name} creada y seleccionada.`);
          this.loadModels(brand.id);
        },
        error: (error: unknown) =>
          this.catalogError.set(
            apiErrorMessage(error, "No pudimos crear la marca."),
          ),
      });
  }

  createModel(): void {
    const brandId = this.form.controls.brandId.value;
    const name = this.cleanCatalogName(this.modelSearch.value);
    if (!brandId || !this.canCreateModel() || this.savingCatalog()) return;
    this.savingCatalog.set(true);
    this.clearCatalogFeedback();
    this.catalog
      .createModel(brandId, name)
      .pipe(
        finalize(() => this.savingCatalog.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (model) => {
          this.models.update((models) =>
            [...models.filter(({ id }) => id !== model.id), model].sort(
              (left, right) => left.name.localeCompare(right.name, "es"),
            ),
          );
          this.modelSearch.setValue(model.name);
          this.form.controls.modelId.setValue(model.id);
          this.catalogNotice.set(`Modelo ${model.name} creado y seleccionado.`);
        },
        error: (error: unknown) =>
          this.catalogError.set(
            apiErrorMessage(error, "No pudimos crear el modelo."),
          ),
      });
  }

  formatNumeroSerie(): void {
    const control = this.form.controls.numeroSerie;
    control.setValue(
      normalizeVehicleSerial(control.value),
      { emitEvent: false },
    );
  }

  formatPlate(): void {
    const control = this.form.controls.licensePlate;
    control.setValue(control.value.toUpperCase().slice(0, 20), {
      emitEvent: false,
    });
  }

  save(): void {
    if (!(this.editing() ? this.canEditVehicle() : this.canCreateVehicle())) return;
    if (this.form.invalid || this.saving() || this.savingCatalog() || this.loadingModels()) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    if (raw.year === null) return;
    const input: CreateVehicleInput = {
      brandId: raw.brandId,
      modelId: raw.modelId,
      year: raw.year,
      color: raw.color.trim(),
      numeroSerie: normalizeVehicleSerial(raw.numeroSerie) || null,
      licensePlate: raw.licensePlate.trim() || null,
    };
    const current = this.editing();
    this.saving.set(true);
    this.error.set("");
    const request = current
      ? this.vehiclesService.update(this.clientId, current.id, {
          ...input,
          ...(this.auth.hasPermission("vehicles.deactivate")
            ? { isActive: raw.isActive }
            : {}),
        })
      : this.vehiclesService.create(this.clientId, input);
    request
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (vehicle) => this.saved.emit(vehicle),
        error: (error: unknown) =>
          this.error.set(
            apiErrorMessage(error, "No pudimos guardar el vehículo."),
          ),
      });
  }

  private loadModels(brandId: string, selectedModelId = ""): void {
    this.loadingModels.set(true);
    this.catalog
      .listModels(brandId, {
        page: 1,
        limit: 100,
        search: "",
        isActive: true,
      })
      .pipe(
        finalize(() => this.loadingModels.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (page: PaginatedCatalog<VehicleModel>) => {
          this.models.set(page.items);
          if (selectedModelId) {
            this.form.controls.modelId.setValue(selectedModelId);
            const selected = page.items.find(
              ({ id }) => id === selectedModelId,
            );
            if (selected) this.modelSearch.setValue(selected.name);
          }
        },
        error: (error: unknown) =>
          this.error.set(
            apiErrorMessage(error, "No pudimos cargar los modelos."),
          ),
      });
  }

  private findBrand(name: string): VehicleBrand | undefined {
    const normalized = this.normalizeCatalogName(name);
    return this.brands().find(
      (brand) => this.normalizeCatalogName(brand.name) === normalized,
    );
  }

  private findModel(name: string): VehicleModel | undefined {
    const normalized = this.normalizeCatalogName(name);
    return this.models().find(
      (model) => this.normalizeCatalogName(model.name) === normalized,
    );
  }

  private cleanCatalogName(name: string): string {
    return name.trim().replace(/\s+/g, " ");
  }

  private normalizeCatalogName(name: string): string {
    return this.cleanCatalogName(name)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("es-MX");
  }

  private clearCatalogFeedback(): void {
    this.catalogError.set("");
    this.catalogNotice.set("");
  }
}
