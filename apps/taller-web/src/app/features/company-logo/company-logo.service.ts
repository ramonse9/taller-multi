import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { environment } from "../../../environments/environment";

@Injectable({ providedIn: "root" })
export class CompanyLogoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/company/logo`;

  get() {
    return this.http.get(this.url, { responseType: "blob" });
  }

  save(file: File) {
    const form = new FormData();
    form.append("logo", file);
    return this.http.put<void>(this.url, form);
  }

  remove() {
    return this.http.delete<void>(this.url);
  }
}
