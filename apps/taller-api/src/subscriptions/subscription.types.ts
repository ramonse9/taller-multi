export const SUBSCRIPTION_PLAN_CODES = ['history', 'essential', 'control', 'invoicing'] as const;
export type SubscriptionPlanCode = (typeof SUBSCRIPTION_PLAN_CODES)[number];

export const SUBSCRIPTION_STATUSES = ['active', 'past_due', 'suspended', 'canceled'] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const SUBSCRIPTION_FEATURES = [
  'dashboard',
  'customer_history',
  'vehicle_history',
  'vehicle_catalog',
  'history_orders',
  'service_orders',
  'free_order_items',
  'user_management',
  'item_catalog',
  'suppliers',
  'purchases',
  'inventory',
  'expenses',
  'profitability',
  'invoicing',
] as const;
export type SubscriptionFeature = (typeof SUBSCRIPTION_FEATURES)[number];

export const SUBSCRIPTION_LIMITS = ['max_users', 'max_branches', 'max_monthly_invoices'] as const;
export type SubscriptionLimit = (typeof SUBSCRIPTION_LIMITS)[number];

export interface OrderAssignmentSettings {
  enabled: boolean;
  assigneeRequired: boolean;
  workerAccessEnabled: boolean;
}

export type OrderAssignmentOverrides = Record<keyof OrderAssignmentSettings, boolean | null>;

export const WORKER_LOCATION_RADIUS_METERS = 80;
export const WORKER_LOCATION_MAX_ACCURACY_METERS = 50;
export const WORKER_LOCATION_MAX_AGE_MS = 60_000;

// Company-specific workshop settings. Coordinates are private and never part of the session.
export type WorkerLocationSettings =
  | { enabled: false; latitude: null; longitude: null }
  | { enabled: boolean; latitude: number; longitude: number };

export interface SubscriptionSummary {
  companyId: string;
  workerLocationRequired?: boolean;
  orderAssignment: OrderAssignmentSettings;
  historyTrackOperationalStatus: boolean;
  historyTrackPayment: boolean;
  planCode: SubscriptionPlanCode;
  planName: string;
  status: SubscriptionStatus;
  usable: boolean;
  features: SubscriptionFeature[];
  readOnlyFeatures: SubscriptionFeature[];
  limits: Record<SubscriptionLimit, number | null>;
}
