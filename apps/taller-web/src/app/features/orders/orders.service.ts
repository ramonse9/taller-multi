import { HttpClient, HttpParams } from "@angular/common/http";
import { inject, Injectable, signal } from "@angular/core";
import { map, Observable, Subject, tap } from "rxjs";
import { environment } from "../../../environments/environment";
import {
  CreateOrderInput,
  Order,
  OrderInput,
  OrderReminder,
  OrderReminderCalendar,
  OrderReminderInput,
  OrderReminderMode,
  OrderReminderNotifications,
  OrderReminderResolution,
  OrderIntake,
  HistoryOrder,
  ServiceVisit,
  HistoryPaymentStatus,
  OrderListOptions,
  OrderNote,
  OrderStatus,
  PaginatedOrders,
  OrderObservation,
  OrderObservationSummary,
  OrderObservationInput,
  WorkerOrder,
  WorkerOrders,
  WorkerObservationSummary,
} from "./order.models";

type ServiceChanges = Partial<OrderIntake> & { workPerformed?: string };

@Injectable({ providedIn: "root" })
export class OrdersService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/orders`;

  private readonly workerUrl = environment.apiUrl + "/worker-orders";

  workerOrders(page: number, search: string) {
    let params = new HttpParams().set("page", page);
    if (search.trim()) params = params.set("search", search.trim());
    return this.http.get<WorkerOrders>(this.workerUrl, { params });
  }

  workerOrder(id: string) {
    return this.http.get<WorkerOrder>(this.workerUrl + "/" + encodeURIComponent(id));
  }

  workerObservationSummary(id: string) {
    return this.http.get<WorkerObservationSummary>(
      this.workerUrl + "/" + encodeURIComponent(id) + "/observations",
    );
  }

  addObservations(id: string, items: OrderObservationInput[]) {
    return this.http.post<OrderObservation[]>(
      this.workerUrl + "/" + encodeURIComponent(id) + "/observations",
      { items },
    );
  }

  private readonly remindersUrl = `${environment.apiUrl}/order-reminders`;
  private readonly reminderChanges = new Subject<void>();
  readonly remindersChanged = this.reminderChanges.asObservable();
  private readonly reminderCalendar = signal<{
    companyId: string;
    calendar: OrderReminderCalendar;
  } | null>(null);
  private readonly historyUrl = environment.apiUrl + "/history-orders";

  pdf(id: string, mode: "simple" | "monetary") {
    const base = mode === "simple" ? this.historyUrl : this.url;
    return this.http.get(`${base}/${encodeURIComponent(id)}/pdf`, {
      observe: "response",
      responseType: "blob",
    });
  }

  observationSummary(mode: "simple" | "monetary", id: string) {
    return this.http.get<OrderObservationSummary>(
      `${environment.apiUrl}/service-history/${mode}/${encodeURIComponent(id)}/observations`,
    );
  }

  assignResponsible(mode: "simple" | "monetary", id: string, assigneeId: string | null) {
    return this.http.patch<void>(
      `${environment.apiUrl}/service-history/${mode}/${encodeURIComponent(id)}/assignee`,
      { assigneeId },
    );
  }

  serviceVisit(id: string) {
    return this.http.get<ServiceVisit>(
      environment.apiUrl + "/service-history/" + id,
    );
  }

  correctServiceVisit(id: string, changes: ServiceChanges) {
    return this.http.patch<void>(
      `${environment.apiUrl}/service-history/monetary/${encodeURIComponent(id)}`,
      changes,
    );
  }

  historyOrder(id: string) {
    return this.http.get<HistoryOrder>(this.historyUrl + "/" + id);
  }

  createHistoryOrder(
    customerId: string,
    vehicleId: string,
    workPerformed: string,
    intake: Partial<OrderIntake>,
    reminder?: OrderReminderInput,
    assigneeId?: string,
  ) {
    return this.http
      .post<HistoryOrder>(this.historyUrl, {
        ...intake,
        customerId,
        vehicleId,
        workPerformed: workPerformed.trim(),
        ...(assigneeId ? { assigneeId } : {}),
        ...(reminder ? { reminder } : {}),
      })
      .pipe(
        tap(() => {
          if (reminder) this.reminderChanges.next();
        }),
      );
  }

  updateHistoryOrder(id: string, changes: ServiceChanges) {
    return this.http.patch<HistoryOrder>(this.historyUrl + "/" + id, changes);
  }

  changeHistoryPayment(id: string, paymentStatus: HistoryPaymentStatus) {
    return this.http.patch<HistoryOrder>(
      this.historyUrl + "/" + id + "/payment-status",
      { paymentStatus },
    );
  }

  changeHistoryStatus(id: string, status: OrderStatus) {
    return this.http.post<HistoryOrder>(
      this.historyUrl + "/" + id + "/status",
      { status },
    );
  }

  list(options: OrderListOptions): Observable<PaginatedOrders> {
    let params = new HttpParams()
      .set("page", options.page)
      .set("limit", options.limit);
    if (options.search?.trim())
      params = params.set("search", options.search.trim());
    if (options.assigneeId) params = params.set("assigneeId", options.assigneeId);
    if (options.status) params = params.set("status", options.status);
    if (options.customerId)
      params = params.set("customerId", options.customerId);
    if (options.vehicleId) params = params.set("vehicleId", options.vehicleId);
    if (options.isPaid !== undefined && options.isPaid !== "")
      params = params.set("isPaid", options.isPaid);
    if (options.pendingInvoicing) params = params.set("pendingInvoicing", true);
    return this.http.get<PaginatedOrders>(this.url, { params });
  }

  orderReminderNotifications(): Observable<OrderReminderNotifications> {
    return this.http.get<OrderReminderNotifications>(
      `${this.remindersUrl}/notifications`,
    );
  }

  setReminderCalendar(
    companyId: string,
    { localDate, upcomingFrom }: OrderReminderCalendar,
  ): void {
    this.reminderCalendar.set({ companyId, calendar: { localDate, upcomingFrom } });
  }

  reminderCalendarFor(
    companyId: string | null | undefined,
  ): OrderReminderCalendar | undefined {
    const context = this.reminderCalendar();
    return context?.companyId === companyId ? context?.calendar : undefined;
  }

  workshopReminderCalendar(): Observable<OrderReminderCalendar> {
    return this.orderReminderNotifications().pipe(
      map(({ localDate, upcomingFrom }) => ({ localDate, upcomingFrom })),
    );
  }

  orderReminders(
    mode: OrderReminderMode,
    orderId: string,
  ): Observable<OrderReminder[]> {
    return this.http.get<OrderReminder[]>(
      this.orderRemindersUrl(mode, orderId),
    );
  }

  createOrderReminder(
    mode: OrderReminderMode,
    orderId: string,
    input: OrderReminderInput,
  ): Observable<OrderReminder> {
    return this.http
      .post<OrderReminder>(this.orderRemindersUrl(mode, orderId), input)
      .pipe(tap(() => this.reminderChanges.next()));
  }

  updateOrderReminder(
    mode: OrderReminderMode,
    orderId: string,
    id: string,
    input: OrderReminderInput,
  ): Observable<OrderReminder> {
    return this.http
      .patch<OrderReminder>(
        `${this.orderRemindersUrl(mode, orderId)}/${encodeURIComponent(id)}`,
        input,
      )
      .pipe(tap(() => this.reminderChanges.next()));
  }

  resolveOrderReminder(
    mode: OrderReminderMode,
    orderId: string,
    id: string,
    status: OrderReminderResolution,
  ): Observable<OrderReminder> {
    return this.http
      .patch<OrderReminder>(
        `${this.orderRemindersUrl(mode, orderId)}/${encodeURIComponent(id)}/status`,
        { status },
      )
      .pipe(tap(() => this.reminderChanges.next()));
  }

  private orderRemindersUrl(mode: OrderReminderMode, orderId: string): string {
    return `${this.remindersUrl}/${mode}/${encodeURIComponent(orderId)}`;
  }

  getOne(id: string): Observable<Order> {
    return this.http.get<Order>(`${this.url}/${id}`);
  }

  create(input: CreateOrderInput): Observable<Order> {
    return this.http.post<Order>(this.url, input).pipe(
      tap(() => {
        if (input.reminder) this.reminderChanges.next();
      }),
    );
  }

  update(id: string, input: Partial<OrderInput>): Observable<Order> {
    return this.http.patch<Order>(`${this.url}/${id}`, input);
  }

  changeStatus(id: string, status: OrderStatus): Observable<Order> {
    return this.http.post<Order>(`${this.url}/${id}/status`, { status });
  }

  changePaymentStatus(id: string, isPaid: boolean): Observable<Order> {
    return this.http.patch<Order>(`${this.url}/${id}/payment-status`, {
      isPaid,
    });
  }

  addNote(id: string, body: string): Observable<OrderNote> {
    return this.http.post<OrderNote>(`${this.url}/${id}/notes`, {
      body: body.trim(),
    });
  }
}
