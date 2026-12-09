import { ChangeDetectionStrategy, Component, Input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { OrderVehicle } from "./order.models";
import { formatMileageKm } from "./mileage-format";

@Component({
  selector: "app-order-list-vehicle",
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <strong class="block">{{ order.vehicle.brandName }} {{ order.vehicle.modelName }}</strong>
    @if (order.vehicle.licensePlate) {
      <span class="block">{{ order.vehicle.licensePlate }}</span>
    }
    @if (order.vehicle.numeroSerie) {
      <span class="block break-all text-xs">Serie: {{ order.vehicle.numeroSerie }}</span>
    }
    <span class="block text-sm">{{ order.vehicle.year }} · {{ order.vehicle.color }}</span>
    <span class="block text-sm" [class.italic]="missingMileage">{{ mileageLabel }}</span>
    @if (visitsPath) {
      <a class="client-action mt-2 inline-block text-xs" [routerLink]="visitsPath"
        [queryParams]="{ vehicleId: order.vehicle.id }"
        [attr.aria-label]="'Ver órdenes del vehículo ' + (order.vehicle.licensePlate || order.vehicle.numeroSerie || order.vehicle.modelName)">Ver sus órdenes</a>
    }
  `,
})
export class OrderListVehicleComponent {
  @Input() visitsPath: string | null = null;
  @Input({ required: true }) order!: { vehicle: OrderVehicle; mileageKm?: number | null };

  get missingMileage(): boolean {
    return this.order.mileageKm == null;
  }

  get mileageLabel(): string {
    return this.order.mileageKm == null ? "KM no especificados" : formatMileageKm(this.order.mileageKm);
  }
}
