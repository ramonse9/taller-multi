import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  output,
  signal,
  ViewChild,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { Observable, Subscription } from "rxjs";
import { AuthService } from "../../core/auth/auth.service";
import { workerAccessMessage } from "../../core/auth/worker-location-error";
import { apiErrorMessage } from "../../core/http/api-error";
import {
  OrderListItem,
  OrderObservationSummary,
  ServiceVisit,
  WorkerOrderListItem,
  WorkerObservationSummary,
} from "./order.models";
import { OrdersService } from "./orders.service";
import { formatShortDateTime } from "../../core/dates/date-format";

type SummaryOrder = OrderListItem | ServiceVisit | WorkerOrderListItem;
type Summary = OrderObservationSummary | WorkerObservationSummary;

export function groupObservations(summary: Summary) {
  const groups = new Map<
    string,
    {
      id: string;
      name: string;
      current: boolean;
      items: Array<Summary["observations"][number]>;
    }
  >();
  const assignee = "assignee" in summary ? summary.assignee : null;
  for (const item of summary.observations) {
    const id =
      "authorGroup" in item ? item.authorGroup : item.createdByEmployeeId;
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

@Component({
  selector: "app-observation-dialog",
  imports: [RouterLink],
  templateUrl: "./observation-dialog.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ObservationDialogComponent {
  @ViewChild("dialog") private dialog?: ElementRef<HTMLDialogElement>;
  private readonly orders = inject(OrdersService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;
  readonly order = signal<SummaryOrder | null>(null);
  readonly summary = signal<Summary | null>(null);
  readonly error = signal("");
  readonly workerAccessDenied = output<unknown>();
  readonly formatTime = formatShortDateTime;
  readonly groups = computed(() => {
    const data = this.summary();
    return data ? groupObservations(data) : [];
  });
  readonly lastCapture = computed(() => {
    const rows = this.summary()?.observations ?? [];
    if (!rows.length) return "";
    return formatShortDateTime(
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
    const request: Observable<Summary> =
      "mode" in order
        ? this.orders.observationSummary(order.mode, order.id)
        : this.orders.workerObservationSummary(order.id);
    this.request = request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (summary) => this.summary.set(summary),
      error: (err) => {
        if (!("mode" in order) && workerAccessMessage(err)) {
          this.close();
          this.workerAccessDenied.emit(err);
          return;
        }
        this.error.set(
          apiErrorMessage(err, "No pudimos consultar las observaciones."),
        );
      },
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
