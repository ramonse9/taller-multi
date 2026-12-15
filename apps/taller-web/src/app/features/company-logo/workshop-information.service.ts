import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { environment } from "../../../environments/environment";

export interface WorkshopInformationFields {
  displayName: string | null;
  contactAddress: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
}

export interface WorkshopInformation extends WorkshopInformationFields {
  workshopDisplayName: string;
}

@Injectable({ providedIn: "root" })
export class WorkshopInformationService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/company/information`;

  get() {
    return this.http.get<WorkshopInformation>(this.url);
  }

  update(changes: Partial<WorkshopInformationFields>) {
    return this.http.patch<WorkshopInformation>(this.url, changes);
  }
}
