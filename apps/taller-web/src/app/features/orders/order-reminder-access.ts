import { AuthService } from "../../core/auth/auth.service";

export function canViewOrderReminders(auth: AuthService): boolean {
  const user = auth.user();
  return (
    !!user?.companyId &&
    !user.mustChangePassword &&
    user.role !== "platform_admin" &&
    auth.hasPermission("orders.view") &&
    (auth.hasFeature("history_orders") || auth.hasFeature("service_orders"))
  );
}
