import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, switchMap, tap } from 'rxjs';
import { AuthCredentials, AuthResponse, CurrentUser, RegisterRequest } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  readonly user = signal<CurrentUser | null>(null);
  readonly initialized = signal(false);

  initialize(): Observable<CurrentUser | null> {
    return this.http.get<unknown>('/api/auth/csrf', { withCredentials: true }).pipe(
      switchMap(() => this.meRequest()),
      catchError(() => this.meRequest()),
      catchError(() => of(null)),
      tap(user => { this.user.set(user); this.initialized.set(true); })
    );
  }

  login(credentials: AuthCredentials): Observable<CurrentUser> {
    return this.csrfRequest().pipe(
      switchMap(csrf => this.http.post<AuthResponse>('/api/auth/login', credentials, {
        withCredentials: true, headers: { [csrf.headerName]: csrf.token }
      })),
      switchMap(response => response.user || response.id ? of(this.readUser(response)) : this.meRequest()),
      tap(user => this.user.set(user))
    );
  }

  register(request: RegisterRequest): Observable<CurrentUser> {
    return this.csrfRequest().pipe(
      switchMap(csrf => this.http.post<AuthResponse>('/api/auth/register', request, {
        withCredentials: true, headers: { [csrf.headerName]: csrf.token }
      })),
      switchMap(response => response.user || response.id ? of(this.readUser(response)) : this.meRequest()),
      tap(user => this.user.set(user))
    );
  }

  logout(): Observable<void> {
    return this.csrfRequest().pipe(
      switchMap(csrf => this.http.post<void>('/api/auth/logout', {}, {
        withCredentials: true, headers: { [csrf.headerName]: csrf.token }
      })),
      tap(() => this.user.set(null))
    );
  }

  private csrfRequest(): Observable<{ token: string; headerName: string }> {
    return this.http.get<{ token: string; headerName: string }>('/api/auth/csrf', { withCredentials: true });
  }

  private meRequest(): Observable<CurrentUser> {
    return this.http.get<AuthResponse>('/api/auth/me', { withCredentials: true }).pipe(map(response => this.readUser(response)));
  }

  private readUser(response: AuthResponse): CurrentUser {
    const user = response.user ?? response as CurrentUser;
    if (!user.id || !user.email || !user.displayName) throw new Error('The server returned an incomplete user profile.');
    return user;
  }
}
