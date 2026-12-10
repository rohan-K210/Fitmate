import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Activity, CreateEventRequest, FitEvent, Participant } from './models';
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  activities(): Observable<Activity[]> { return this.http.get<Activity[]>('/api/activities', { withCredentials: true }); }
  events(): Observable<FitEvent[]> {
    return this.http.get<FitEvent[]>('/api/events', { withCredentials: true });
  }
  createEvent(body: CreateEventRequest): Observable<FitEvent> { return this.http.post<FitEvent>('/api/events', body, { withCredentials: true }); }
  join(id: string): Observable<unknown> { return this.http.post(`/api/events/${encodeURIComponent(id)}/join`, {}, { withCredentials: true }); }
  leave(id: string): Observable<unknown> { return this.http.post(`/api/events/${encodeURIComponent(id)}/leave`, {}, { withCredentials: true }); }
  myEvents(): Observable<FitEvent[]> { return this.http.get<FitEvent[]>('/api/events/mine', { withCredentials: true }); }
  requests(eventId: string): Observable<Participant[]> { return this.http.get<Participant[]>(`/api/events/${encodeURIComponent(eventId)}/requests`, { withCredentials: true }); }
  participants(eventId: string): Observable<Participant[]> { return this.http.get<Participant[]>(`/api/events/${encodeURIComponent(eventId)}/participants`, { withCredentials: true }); }
  /** Confirmed attendee profiles; backend returns profile fields only to the event organizer. */
  confirmedParticipantProfiles(eventId: string): Observable<Participant[]> { return this.participants(eventId); }
  approve(eventId: string, userId: string): Observable<unknown> { return this.http.post(`/api/events/${encodeURIComponent(eventId)}/requests/${encodeURIComponent(userId)}/approve`, {}, { withCredentials: true }); }
  reject(eventId: string, userId: string): Observable<unknown> { return this.http.post(`/api/events/${encodeURIComponent(eventId)}/requests/${encodeURIComponent(userId)}/reject`, {}, { withCredentials: true }); }
}
