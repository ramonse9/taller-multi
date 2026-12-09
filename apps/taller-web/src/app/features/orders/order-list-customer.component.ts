import { ChangeDetectionStrategy, Component, Input } from "@angular/core";
import type { OrderCustomer } from "./order.models";

export function formatCustomerPhone(phone?: string | null): string {
  const value = phone?.trim();
  if (!value) return "Sin teléfono";
  const digits = value.replace(/\D/g, "");
  const grouped = (number: string) => number.replace(/^(\d{3})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3 $4");
  if (digits.length === 10) return grouped(digits);
  if (digits.length === 12 && digits.startsWith("52")) return "+52 " + grouped(digits.slice(2));
  return value;
}

@Component({
  selector: "app-order-list-customer",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <strong class="block break-words">{{ customer.displayName }}</strong>
    <span class="mt-1 block text-xs text-[#63717d] dark:text-[#afbed0]">{{ formatPhone(customer.phone) }}</span>
    <span class="mt-1 block text-xs text-[#63717d] dark:text-[#afbed0]">{{ customer.type === 'company' ? 'Empresa' : 'Cliente' }}</span>
  `,
})
export class OrderListCustomerComponent {
  @Input({ required: true }) customer!: OrderCustomer;
  readonly formatPhone = formatCustomerPhone;
}
