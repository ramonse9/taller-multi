import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { environment } from "../../../environments/environment";

export interface WorkerAccount {
  loginName: string;
  isActive: boolean;
}

export interface Collaborator {
  account?: WorkerAccount;
  id: string;
  fullName: string;
  isActive: boolean;
}

export type CollaboratorChanges = Partial<
  Pick<Collaborator, "fullName" | "isActive">
>;

@Injectable({ providedIn: "root" })
export class CollaboratorsService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/collaborators`;

  list() {
    return this.http.get<Collaborator[]>(this.url);
  }

  createAccount(
    id: string,
    credentials: { username: string; password: string },
  ) {
    return this.http.post<WorkerAccount>(
      `${this.url}/${id}/account`,
      credentials,
    );
  }

  changeAccess(id: string, isActive: boolean) {
    return this.http.patch<WorkerAccount>(`${this.url}/${id}/account`, {
      isActive,
    });
  }

  resetPassword(id: string, password: string) {
    return this.http.patch<void>(`${this.url}/${id}/account/password`, {
      password,
    });
  }

  orderOptions() {
    return this.http.get<Collaborator[]>(`${this.url}/order-options`);
  }

  create(fullName: string) {
    return this.http.post<Collaborator>(this.url, { fullName });
  }

  update(id: string, changes: CollaboratorChanges) {
    return this.http.patch<Collaborator>(`${this.url}/${id}`, changes);
  }
}
