export type SubscriptionPlanCode =
  "history" | "essential" | "control" | "invoicing";
export type SubscriptionStatus =
  "active" | "past_due" | "suspended" | "canceled";
export type SubscriptionFeature =
  | "dashboard"
  | "customer_history"
  | "vehicle_history"
  | "vehicle_catalog"
  | "history_orders"
  | "service_orders"
  | "free_order_items"
  | "user_management"
  | "item_catalog"
  | "suppliers"
  | "purchases"
  | "inventory"
  | "expenses"
  | "profitability"
  | "invoicing";

export interface SubscriptionLimits {
  max_users: number | null;
  max_branches: number | null;
  max_monthly_invoices: number | null;
}

export interface OrderAssignmentSettings {
  enabled: boolean;
  assigneeRequired: boolean;
  workerAccessEnabled: boolean;
}

export type OrderAssignmentOverrides = Record<keyof OrderAssignmentSettings, boolean | null>;

export interface WorkshopCoordinates {
  latitude: number;
  longitude: number;
}

export type WorkerLocationSettings =
  | { enabled: false; latitude: null; longitude: null }
  | ({ enabled: boolean } & WorkshopCoordinates);

export interface SubscriptionPlan {
  orderAssignment: OrderAssignmentSettings;
  code: SubscriptionPlanCode;
  name: string;
  description: string;
  sortOrder: number;
  readOnlyFeatures: SubscriptionFeature[];
  features: SubscriptionFeature[];
  limits: SubscriptionLimits;
}

export interface SubscriptionSummary {
  workerLocationRequired?: boolean;
  orderAssignment: OrderAssignmentSettings;
  historyTrackOperationalStatus: boolean;
  historyTrackPayment: boolean;
  companyId: string;
  planCode: SubscriptionPlanCode;
  planName: string;
  status: SubscriptionStatus;
  usable: boolean;
  features: SubscriptionFeature[];
  readOnlyFeatures: SubscriptionFeature[];
  limits: SubscriptionLimits;
}

export interface CompanySubscription extends SubscriptionSummary {
  workerLocation: WorkerLocationSettings;
  orderAssignmentOverrides: OrderAssignmentOverrides;
  companyName: string;
  companyLoginCode: string;
}

export interface ChangeSubscriptionInput {
  workerLocation?: { enabled: boolean } | ({ enabled: true } & WorkshopCoordinates);
  orderAssignmentOverrides?: Partial<OrderAssignmentOverrides>;
  historyTrackOperationalStatus?: boolean;
  historyTrackPayment?: boolean;
  planCode: SubscriptionPlanCode;
  status: SubscriptionStatus;
  reason?: string;
}
