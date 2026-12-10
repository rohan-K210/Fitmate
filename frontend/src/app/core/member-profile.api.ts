import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { MemberProfile } from './models';

/** Calls the backend profile contract; does not cache or simulate persistence. */
@Injectable({ providedIn: 'root' })
export class MemberProfileApi {
  private readonly http = inject(HttpClient);
  getMine(): Observable<MemberProfile> {
    return this.http.get<MemberProfile>('/api/profile', { withCredentials: true });
  }
  saveMine(profile: MemberProfile): Observable<MemberProfile> {
    return this.http.put<MemberProfile>('/api/profile', profile, { withCredentials: true });
  }
}
