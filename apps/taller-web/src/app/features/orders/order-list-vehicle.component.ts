import { ChangeDetectionStrategy, Component, Input } from "@angular/core";
import type { OrderVehicle } from "./order.models";
import { formatMileageKm } from "./mileage-format";

@Component({
  selector: "app-order-list-vehicle",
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
  `,
})
export class OrderListVehicleComponent {
  @Input({ required: true }) order!: { vehicle: OrderVehicle; mileageKm?: number | null };

  get missingMileage(): boolean {
    return this.order.mileageKm == null;
  }

  get mileageLabel(): string {
    return this.order.mileageKm == null ? "KM no especificados" : formatMileageKm(this.order.mileageKm);
  }
}
