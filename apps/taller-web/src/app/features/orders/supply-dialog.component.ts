import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  ViewChild,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { Observable, Subscription } from "rxjs";
import { AuthService } from "../../core/auth/auth.service";
import { apiErrorMessage } from "../../core/http/api-error";
import {
  OrderListItem,
  OrderSupplySummary,
  ServiceVisit,
  WorkerOrderListItem,
  WorkerSupplySummary,
} from "./order.models";
import { OrdersService } from "./orders.service";
import { formatSupplyQuantity } from "./requested-supplies.component";

type SummaryOrder = OrderListItem | ServiceVisit | WorkerOrderListItem;
type Summary = OrderSupplySummary | WorkerSupplySummary;

export function groupSupplies(summary: Summary) {
  const groups = new Map<
    string,
    {
      id: string;
      name: string;
      current: boolean;
      items: Array<Summary["requestedSupplies"][number]>;
    }
  >();
  const assignee = "assignee" in summary ? summary.assignee : null;
  for (const item of summary.requestedSupplies) {
    const id = "authorGroup" in item ? item.authorGroup : item.createdByEmployeeId;
    const current = "isCurrent" in item ? item.isCurrent : id === assignee?.id;
    const group = groups.get(id) ?? {
      id,
      current,
      name: item.createdByName,
      items: [],
    };
    group.name = current && assignee ? assignee.fullName : item.createdByName;
    group.items.push(item);
    groups.set(id, group);
  }
  return [...groups.values()].sort(
    (a, b) => Number(b.current) - Number(a.current),
  );
}

const timestamp = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

@Component({
  selector: "app-supply-dialog",
  imports: [RouterLink],
  templateUrl: "./supply-dialog.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SupplyDialogComponent {
  @ViewChild("dialog") private dialog?: ElementRef<HTMLDialogElement>;
  private readonly orders = inject(OrdersService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;
  readonly order = signal<SummaryOrder | null>(null);
  readonly summary = signal<Summary | null>(null);
  readonly error = signal("");
  readonly quantity = formatSupplyQuantity;
  readonly groups = computed(() => {
    const data = this.summary();
    return data ? groupSupplies(data) : [];
  });
  readonly lastCapture = computed(() => {
    const rows = this.summary()?.requestedSupplies ?? [];
    if (!rows.length) return "";
    return timestamp.format(
      rows.reduce(
        (latest, row) => Math.max(latest, Date.parse(row.createdAt)),
        0,
      ),
    );
  });

  constructor() {
    const context = () => {
      const u = this.auth.user();
      return JSON.stringify([
        u?.id,
        u?.companyId,
        u?.role,
        u?.permissions,
        u?.subscription,
        u?.mustChangePassword,
      ]);
    };
    let previous = context();
    this.auth.contextUpdated
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const next = context();
        if (previous !== next) this.close();
        previous = next;
      });
  }

  open(order: SummaryOrder) {
    this.request?.unsubscribe();
    this.order.set(order);
    this.summary.set(null);
    this.error.set("");
    const dialog = this.dialog?.nativeElement;
    if (dialog && !dialog.open) dialog.showModal();
    const request: Observable<Summary> = "mode" in order
      ? this.orders.supplySummary(order.mode, order.id)
      : this.orders.workerSupplySummary(order.id);
    this.request = request
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (summary) => this.summary.set(summary),
        error: (err) =>
          this.error.set(
            apiErrorMessage(err, "No pudimos consultar los insumos."),
          ),
      });
  }

  close() {
    this.request?.unsubscribe();
    this.dialog?.nativeElement.close();
    this.order.set(null);
    this.summary.set(null);
    this.error.set("");
  }
}
