import { SubscriptionSummary } from "../subscriptions/subscription.models";

export type UserRole = "platform_admin" | "company_admin" | "admin" | "user" | "worker";

export interface SessionUser {
  id: string;
  email: string | null;
  username: string | null;
  loginName: string;
  phone: string | null;
  phoneVerifiedAt: string | null;
  fullName: string;
  role: UserRole;
  companyId: string | null;
  companyName: string | null;
  mustChangePassword: boolean;
  subscription: SubscriptionSummary | null;
  permissions: string[];
}

export function canAccessWorkerOrders(user: SessionUser | null): boolean {
  const subscription = user?.subscription;
  return user?.role === "worker" && !!user.companyId && !user.mustChangePassword &&
    !!subscription?.usable && !!subscription.orderAssignment?.enabled &&
    subscription.orderAssignment.workerAccessEnabled;
}

export interface LoginResponse {
  accessToken: string;
  user: SessionUser;
}

export interface RefreshResponse {
  accessToken: string;
}
