import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { environment } from "../../../environments/environment";

export type WorkshopLogoSize = "small" | "medium" | "large";

export interface WorkshopInformationFields {
  displayName: string | null;
  contactAddress: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  logoSize: WorkshopLogoSize;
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

  preview(
    draft: Record<keyof WorkshopInformationFields, string>,
    logo: File | null,
  ) {
    const body = new FormData();
    for (const [field, value] of Object.entries(draft)) {
      body.set(field, value.trim());
    }
    if (logo) body.set("logo", logo);
    return this.http.post(`${this.url}/preview`, body, {
      observe: "response",
      responseType: "blob",
    });
  }
}
