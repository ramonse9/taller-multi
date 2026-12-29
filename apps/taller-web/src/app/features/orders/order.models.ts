import type { Collaborator } from "../collaborators/collaborators.service";
import { CustomerType } from "../clients/client.models";

export type OrderStatus = "in_progress" | "completed" | "cancelled";
export type OrderItemKind = "product" | "service";
export type OrderBillingStatus =
  "not_invoiced" | "draft" | "issued" | "cancelled" | "discarded";

export interface OrderCustomer {
  id: string;
  type: CustomerType;
  displayName: string;
  phone?: string | null;
}

export interface OrderVehicle {
  id: string;
  brandName: string;
  modelName: string;
  year: number;
  color: string;
  numeroSerie: string | null;
  licensePlate: string | null;
}

export interface OrderItem {
  id: string;
  productServiceId: string | null;
  kind: OrderItemKind;
  position: number;
  description: string;
  affectsOrderTotal: boolean;
  unitName: string;
  unitSymbol: string;
  quantity: string;
  unitPrice: string | null;
  amount: string | null;
  unitCost: string | null;
  costAmount: string | null;
  tracksInventory: boolean;
  costLayers: OrderItemCostLayer[];
}

export interface OrderItemCostLayer {
  lotId: string;
  quantity: string;
  unitCost: string;
  costAmount: string;
}

export interface OrderNote {
  id: string;
  body: string;
  createdByUserId: string;
  createdByName: string;
  createdAt: string;
}

export interface OrderStatusHistory {
  id: string;
  previousStatus: OrderStatus | null;
  newStatus: OrderStatus;
  changedByUserId: string;
  changedByName: string;
  changedAt: string;
}

export type HistoryPaymentStatus = "pending" | "deposit" | "paid";

export interface OrderIntake {
  externalFolio: string | null;
  mileageKm: number | null;
}

export interface OrderObservationInput {
  observation: string;
}

export interface OrderObservation extends OrderObservationInput {
  id: string;
  createdByName: string;
  createdAt: string;
}

export interface RequestedSupply {
  id: string;
  description: string;
  quantity: string;
  unit: string;
  createdByName: string;
  createdAt: string;
}

export interface OrderSupplySummary {
  assignee: Collaborator | null;
  requestedSupplies: (RequestedSupply & { createdByEmployeeId: string })[];
}

export interface WorkerOrderSummary {
  id: string;
  folio: string;
  vehicle: string;
  licensePlate: string | null;
  numeroSerie: string | null;
}

export interface WorkerOrderListItem extends WorkerOrderSummary {
  hasOwnSupplyRequests: boolean;
  supplyRequestCount: number;
}

export interface WorkerSupplySummary {
  requestedSupplies: (RequestedSupply & { authorGroup: string; isCurrent: boolean })[];
}

export interface WorkerOrders {
  items: WorkerOrderListItem[];
  hasNextPage: boolean;
}

export type WorkerOrder = WorkerOrderSummary & OrderIntake & {
  openedAt: string;
  status: OrderStatus | null;
  color: string;
  observations: OrderObservation[];
} & (
  | { mode: "simple"; workPerformed: string }
  | { mode: "monetary"; items: Pick<OrderItem, "kind" | "description" | "quantity" | "unitSymbol">[] }
);

export interface HistoryOrder extends OrderIntake {
  assigneeHasSupplyRequests?: boolean;
  supplyRequestCount?: number;
  workshopTime?: string;
  requestedSupplies?: RequestedSupply[];
  assignee: Collaborator | null;
  mode: "simple";
  id: string;
  folio: string;
  openedAt: string;
  customer: OrderCustomer;
  vehicle: OrderVehicle;
  workPerformed: string;
  paymentStatus: HistoryPaymentStatus | null;
  status: OrderStatus | null;
  tracking: { operationalStatusEnabled: boolean; paymentEnabled: boolean };
  actions: { edit: boolean; changePayment: boolean; allowedStatuses: OrderStatus[] };
}

export interface ServiceVisit extends Omit<
  HistoryOrder,
  "mode" | "paymentStatus" | "tracking" | "actions"
> {
  tracking?: HistoryOrder["tracking"];
  actions?: HistoryOrder["actions"];
  view: "service_history";
  mode: "simple" | "monetary";
  paymentStatus: HistoryPaymentStatus | null;
}

export const HISTORY_PAYMENT_NAMES: Record<HistoryPaymentStatus, string> = {
  pending: "Pendiente",
  deposit: "Anticipo",
  paid: "Pagado",
};

export interface OrderSummary extends OrderIntake {
  assignee: Collaborator | null;
  mode: "monetary";
  id: string;
  folio: string;
  status: OrderStatus;
  customer: OrderCustomer;
  vehicle: OrderVehicle;
  subtotal: string | null;
  total: string | null;
  totalCost: string | null;
  grossProfit: string | null;
  inventoryAppliedAt: string | null;
  hasUnpricedItems: boolean;
  hasUnknownCosts: boolean;
  isFinanciallyComplete: boolean;
  billingStatus: OrderBillingStatus;
  activeInvoiceId: string | null;
  invoiceSeries: string | null;
  invoiceFolio: number | null;
  invoiceIssuedAt: string | null;
  paymentMethodCode: "PUE" | "PPD" | null;
  isPaid: boolean;
  paidAt: string | null;
  openedAt: string;
  closedAt: string | null;
  createdByUserId: string;
  updatedByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderListItem extends OrderSummary {
  assigneeHasSupplyRequests?: boolean;
  supplyRequestCount?: number;
  itemCount: number;
}

export interface Order extends OrderSummary {
  workshopTime?: string;
  requestedSupplies?: RequestedSupply[];
  items: OrderItem[];
  notes: OrderNote[];
  statusHistory: OrderStatusHistory[];
}

export interface PaginatedOrders {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  items: OrderListItem[];
}

export interface OrderItemInput {
  itemId?: string;
  productServiceId?: string | null;
  kind?: OrderItemKind;
  description: string;
  affectsOrderTotal?: boolean;
  quantity: number;
  unitPrice?: number | null;
  unitCost?: number | null;
}

export interface OrderInput extends Partial<OrderIntake> {
  assigneeId?: string | null;
  customerId: string;
  vehicleId: string;
  items: OrderItemInput[];
}

export interface OrderReminderInput {
  message: string;
  dueOn: string;
}

export type OrderReminderMode = "simple" | "monetary";
export type OrderReminderResolution = "attended" | "cancelled";
export type OrderReminderTiming = "today" | "overdue" | "pending" | "upcoming";

export interface OrderReminder extends OrderReminderInput {
  id: string;
  orderId: string;
  orderMode: OrderReminderMode;
  status: "pending" | OrderReminderResolution;
  timing: OrderReminderTiming | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderReminderNotification {
  id: string;
  message: string;
  dueOn: string;
  order: { id: string; mode: OrderReminderMode; folio: string; externalFolio: string | null };
  customer: { id: string; displayName: string };
  vehicle: { id: string; brandName: string; modelName: string; year: number; licensePlate: string | null };
}

export interface OrderReminderCalendar {
  localDate: string;
  upcomingFrom: string;
}

export interface OrderReminderNotifications extends OrderReminderCalendar {
  dueCount: number;
  today: OrderReminderNotification[];
  overdue: OrderReminderNotification[];
  pending: OrderReminderNotification[];
  upcoming: OrderReminderNotification[];
}

export interface CreateOrderInput extends OrderInput {
  reminder?: OrderReminderInput;
}

export interface OrderListOptions {
  assigneeId?: string;
  page: number;
  limit: number;
  search?: string;
  status?: OrderStatus | "";
  customerId?: string;
  vehicleId?: string;
  isPaid?: boolean | "";
  pendingInvoicing?: boolean;
}

export const ORDER_STATUS_NAMES: Record<OrderStatus, string> = {
  in_progress: "En proceso",
  completed: "Terminada",
  cancelled: "Cancelada",
};

export const ORDER_BILLING_STATUS_NAMES: Record<OrderBillingStatus, string> = {
  not_invoiced: "Sin factura",
  draft: "Borrador",
  issued: "Simulación emitida",
  cancelled: "Simulación cancelada",
  discarded: "Sin factura",
};
