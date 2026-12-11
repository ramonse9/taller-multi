import { HttpClient, HttpParams } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { environment } from "../../../environments/environment";
import {
  CreateVehicleInput,
  UpdateVehicleInput,
  Vehicle,
  VehicleHistory,
} from "./vehicle.models";

export interface VehicleHistoryCustomers {
  vehicleId: string;
  totalOrders: number;
  customerCount: number;
  ordersWithoutCustomer: number;
  customers: { id: string; displayName: string; orderCount: number }[];
}

@Injectable({ providedIn: "root" })
export class VehiclesService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}/clients`;

  historyCustomers(vehicleId: string) {
    return this.http.get<VehicleHistoryCustomers>(
      `${environment.apiUrl}/vehicles/${encodeURIComponent(vehicleId)}/service-history/customers`,
    );
  }

  historyPdf(vehicleId: string, clientId?: string) {
    const params = clientId
      ? new HttpParams().set("clientId", clientId)
      : new HttpParams();
    return this.http.get(
      `${environment.apiUrl}/vehicles/${encodeURIComponent(vehicleId)}/orders/pdf`,
      {
        params,
        observe: "response",
        responseType: "blob",
      },
    );
  }

  list(clientId: string): Observable<Vehicle[]> {
    return this.http.get<Vehicle[]>(`${this.endpoint}/${clientId}/vehicles`);
  }

  create(clientId: string, input: CreateVehicleInput): Observable<Vehicle> {
    return this.http.post<Vehicle>(
      `${this.endpoint}/${clientId}/vehicles`,
      input,
    );
  }

  update(
    clientId: string,
    id: string,
    input: UpdateVehicleInput,
  ): Observable<Vehicle> {
    return this.http.patch<Vehicle>(
      `${this.endpoint}/${clientId}/vehicles/${id}`,
      input,
    );
  }

  history(numeroSerie: string, brandId?: string): Observable<VehicleHistory> {
    let params = new HttpParams().set("numeroSerie", numeroSerie);
    if (brandId) params = params.set("brandId", brandId);
    return this.http.get<VehicleHistory>(
      `${environment.apiUrl}/vehicles/history`,
      { params },
    );
  }
}
