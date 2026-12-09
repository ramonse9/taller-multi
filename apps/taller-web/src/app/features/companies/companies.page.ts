import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { finalize, forkJoin } from "rxjs";
import {
  CatalogItem,
  TimezoneCatalogItem,
} from "../../core/catalogs/catalog.models";
import { CatalogsService } from "../../core/catalogs/catalogs.service";
import { newPasswordValidators } from "../../core/auth/new-password.validators";
import { apiErrorMessage } from "../../core/http/api-error";
import { ThemeService } from "../../core/theme/theme.service";
import {
  SubscriptionPlan,
  SubscriptionPlanCode,
} from "../../core/subscriptions/subscription.models";
import { SubscriptionsService } from "../../core/subscriptions/subscriptions.service";
import { CompaniesService } from "./companies.service";
import { CompanyResponse, CreateCompanyInput } from "./company.models";

@Component({
  selector: "app-companies-page",
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: "./companies.page.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompaniesPage implements OnInit {
  private readonly companies = inject(CompaniesService);
  private readonly catalogs = inject(CatalogsService);
  private readonly subscriptions = inject(SubscriptionsService);
  private readonly destroyRef = inject(DestroyRef);
  readonly theme = inject(ThemeService);

  readonly loadingCatalogs = signal(true);
  readonly loadingCompanies = signal(true);
  readonly saving = signal(false);
  readonly resetting = signal(false);
  readonly error = signal("");
  readonly notice = signal("");
  readonly catalogError = signal("");
  readonly created = signal<CompanyResponse | null>(null);
  readonly companyList = signal<CompanyResponse[]>([]);
  readonly companySearch = signal("");
  readonly resetTarget = signal<CompanyResponse | null>(null);
  readonly companyTypes = signal<CatalogItem[]>([]);
  readonly personTypes = signal<CatalogItem[]>([]);
  readonly timezones = signal<TimezoneCatalogItem[]>([]);
  readonly plans = signal<SubscriptionPlan[]>([]);
  readonly filteredCompanies = computed(() => {
    const search = this.companySearch().trim().toLowerCase();
    if (!search) return this.companyList();
    return this.companyList().filter((company) =>
      [
        company.name,
        company.loginCode,
        company.admin.fullName,
        company.admin.loginName,
      ].some((value) => value.toLowerCase().includes(search)),
    );
  });

  readonly form = new FormGroup({
    name: new FormControl("", {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(150),
      ],
    }),
    loginCode: new FormControl("", {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/^[a-z][a-z0-9_]{1,39}$/),
      ],
    }),
    companyTypeCode: new FormControl("", {
      nonNullable: true,
      validators: [Validators.required],
    }),
    personTypeCode: new FormControl("", {
      nonNullable: true,
      validators: [Validators.required],
    }),
    withholdsIsr: new FormControl(false, { nonNullable: true }),
    withholdsIva: new FormControl(false, { nonNullable: true }),
    historyTrackOperationalStatus: new FormControl(false, { nonNullable: true }),
    historyTrackPayment: new FormControl(false, { nonNullable: true }),
    planCode: new FormControl<SubscriptionPlanCode>("essential", {
      nonNullable: true,
      validators: [Validators.required],
    }),
    admin: new FormGroup({
      fullName: new FormControl("", {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.minLength(2),
          Validators.maxLength(150),
        ],
      }),
      email: new FormControl("", {
        nonNullable: true,
        validators: [Validators.email, Validators.maxLength(254)],
      }),
      username: new FormControl("", {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(/^[a-z][a-z0-9._-]{1,29}$/),
        ],
      }),
      phoneCountryCode: new FormControl("+52", {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(/^\+[1-9]\d{0,2}$/),
        ],
      }),
      phone: new FormControl("", {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(/^\d{3} \d{3} \d{2} \d{2}$/),
        ],
      }),
      password: new FormControl("", {
        nonNullable: true,
        validators: newPasswordValidators,
      }),
      confirmPassword: new FormControl("", {
        nonNullable: true,
        validators: [Validators.required],
      }),
      timezoneCode: new FormControl("America/Mazatlan", {
        nonNullable: true,
        validators: [Validators.required],
      }),
    }),
  });
  readonly passwordForm = new FormGroup({
    password: new FormControl("", {
      nonNullable: true,
      validators: newPasswordValidators,
    }),
    confirmation: new FormControl("", {
      nonNullable: true,
      validators: [Validators.required],
    }),
    acknowledged: new FormControl(false, {
      nonNullable: true,
      validators: [Validators.requiredTrue],
    }),
  });

  ngOnInit(): void {
    this.loadCatalogs();
    this.loadCompanies();
  }

  loadCompanies(): void {
    this.loadingCompanies.set(true);
    this.companies
      .list()
      .pipe(
        finalize(() => this.loadingCompanies.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (companies) => this.companyList.set(companies),
        error: (error: unknown) =>
          this.error.set(
            apiErrorMessage(error, "No pudimos cargar las compañías."),
          ),
      });
  }

  loadCatalogs(): void {
    this.loadingCatalogs.set(true);
    this.catalogError.set("");
    forkJoin({
      companyTypes: this.catalogs.companyTypes(),
      personTypes: this.catalogs.personTypes(),
      timezones: this.catalogs.timezones(),
      plans: this.subscriptions.plans(),
    })
      .pipe(
        finalize(() => this.loadingCatalogs.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ companyTypes, personTypes, timezones, plans }) => {
          this.companyTypes.set(companyTypes);
          this.personTypes.set(personTypes);
          this.timezones.set(timezones);
          this.plans.set(plans);
          if (!this.form.controls.companyTypeCode.value && companyTypes[0]) {
            this.form.controls.companyTypeCode.setValue(companyTypes[0].code);
          }
          if (!this.form.controls.personTypeCode.value && personTypes[0]) {
            this.form.controls.personTypeCode.setValue(personTypes[0].code);
          }
        },
        error: (error: unknown) =>
          this.catalogError.set(
            apiErrorMessage(error, "No pudimos cargar los catálogos."),
          ),
      });
  }

  submit(): void {
    if (this.form.invalid || !this.passwordsMatch() || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set("");
    this.notice.set("");
    this.created.set(null);
    const raw = this.form.getRawValue();
    const input: CreateCompanyInput = {
      name: raw.name.trim(),
      loginCode: raw.loginCode.trim().toLowerCase(),
      companyTypeCode: raw.companyTypeCode,
      personTypeCode: raw.personTypeCode,
      withholdsIsr: raw.withholdsIsr,
      withholdsIva: raw.withholdsIva,
      planCode: raw.planCode,
      ...(raw.planCode === "history" ? { historyTrackOperationalStatus: raw.historyTrackOperationalStatus, historyTrackPayment: raw.historyTrackPayment } : {}),
      admin: {
        fullName: raw.admin.fullName.trim(),
        username: raw.admin.username.trim().toLowerCase(),
        email: raw.admin.email.trim().toLowerCase() || null,
        phone: this.internationalPhone(
          raw.admin.phoneCountryCode,
          raw.admin.phone,
        ),
        password: raw.admin.password,
        timezoneCode: raw.admin.timezoneCode,
      },
    };
    this.companies
      .create(input)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (company) => {
          this.created.set(company);
          this.companyList.update((companies) => [
            company,
            ...companies.filter(({ id }) => id !== company.id),
          ]);
          this.resetForm();
        },
        error: (error: unknown) =>
          this.error.set(
            apiErrorMessage(error, "No pudimos registrar la compañía."),
          ),
      });
  }

  passwordsMatch(): boolean {
    const admin = this.form.controls.admin.controls;
    return admin.password.value === admin.confirmPassword.value;
  }

  formatPhone(): void {
    const control = this.form.controls.admin.controls.phone;
    const digits = control.value.replace(/\D/g, "").slice(0, 10);
    const sections = [
      digits.slice(0, 3),
      digits.slice(3, 6),
      digits.slice(6, 8),
      digits.slice(8, 10),
    ];
    control.setValue(sections.filter(Boolean).join(" "), { emitEvent: false });
  }

  formatLoginCode(): void {
    const control = this.form.controls.loginCode;
    const normalized = control.value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/^@/, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+/, "")
      .slice(0, 40);
    control.setValue(normalized, { emitEvent: false });
  }

  dismissSuccess(): void {
    this.created.set(null);
  }

  openPasswordReset(company: CompanyResponse): void {
    if (!company.isActive || !company.admin.isActive) return;
    this.resetTarget.set(company);
    this.passwordForm.reset({
      password: "",
      confirmation: "",
      acknowledged: false,
    });
  }

  closePasswordReset(): void {
    if (!this.resetting()) this.resetTarget.set(null);
  }

  resetPasswordsMatch(): boolean {
    return (
      this.passwordForm.controls.password.value ===
      this.passwordForm.controls.confirmation.value
    );
  }

  resetPrimaryAdminPassword(): void {
    const company = this.resetTarget();
    if (
      !company ||
      this.passwordForm.invalid ||
      !this.resetPasswordsMatch() ||
      this.resetting()
    ) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.resetting.set(true);
    this.error.set("");
    this.notice.set("");
    this.companies
      .resetPrimaryAdminPassword(
        company.id,
        this.passwordForm.controls.password.value,
      )
      .pipe(
        finalize(() => this.resetting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.resetTarget.set(null);
          this.notice.set(
            `Contraseña temporal asignada a ${company.admin.fullName}. Sus sesiones fueron cerradas y deberá cambiarla al iniciar sesión.`,
          );
          this.loadCompanies();
        },
        error: (error: unknown) =>
          this.error.set(
            apiErrorMessage(
              error,
              "No pudimos asignar la contraseña temporal.",
            ),
          ),
      });
  }

  private resetForm(): void {
    this.form.reset({
      name: "",
      loginCode: "",
      companyTypeCode: this.companyTypes()[0]?.code ?? "",
      personTypeCode: this.personTypes()[0]?.code ?? "",
      withholdsIsr: false,
      withholdsIva: false,
      planCode: "essential",
      historyTrackOperationalStatus: false,
      historyTrackPayment: false,
      admin: {
        fullName: "",
        username: "",
        email: "",
        phoneCountryCode: "+52",
        phone: "",
        password: "",
        confirmPassword: "",
        timezoneCode: "America/Mazatlan",
      },
    });
  }

  selectedPlanName(): string {
    return (
      this.plans().find(
        ({ code }) => code === this.form.controls.planCode.value,
      )?.name ?? this.form.controls.planCode.value
    );
  }

  private internationalPhone(
    countryCode: string,
    nationalPhone: string,
  ): string {
    const phoneDigits = nationalPhone.replace(/\D/g, "");
    return `${countryCode.trim()}${phoneDigits}`;
  }
}
