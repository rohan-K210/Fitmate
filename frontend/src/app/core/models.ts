export type JoinMode = 'INSTANT' | 'APPROVAL';
export type ParticipantStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'LEFT' | 'WAITLISTED';
export interface CurrentUser { id: string; displayName: string; email: string; experienceLevel?: string; avatarColor?: string; profileComplete?: boolean; }
export interface AuthCredentials { email: string; password: string; }
export interface RegisterRequest extends AuthCredentials { displayName: string; }
export interface AuthResponse { user?: CurrentUser; id?: string; displayName?: string; email?: string; experienceLevel?: string; profileComplete?: boolean; }
export interface Activity { id: string; name: string; }
/** Contract for GET/PUT /api/profile. */
export interface MemberProfile {
  gender: string;
  experienceLevel: string;
  about: string;
  profileComplete?: boolean;
}
export interface Participant extends Partial<MemberProfile> { userId: string; displayName: string; status: ParticipantStatus; createdAt?: string; }
export interface FitEvent {
  id: string; title: string; description?: string; activityId?: string; activityName: string; activity?: string;
  organizerId: string; organizerName: string; venueName: string; venue?: string; venueAddress?: string;
  startsAt: string; endsAt?: string; capacity: number; joinMode: JoinMode;
  difficulty?: string; status?: string; participants?: Participant[]; participantCount: number;
  currentUserStatus?: ParticipantStatus | null;
  activityType?: string; routeType?: 'POINT' | 'ROUTE'; name?: string; locationName?: string; address?: string; lat?: number; lng?: number;
  startName?: string; startAddress?: string; startLat?: number; startLng?: number;
  endName?: string; endAddress?: string; endLat?: number; endLng?: number;
  distanceKm?: number; durationMinutes?: number; level?: string;
  imageUrl?: string; // Optional cover image URL
}
export interface CreateEventRequest {
  title: string; description?: string; activity: string; venue: string; startsAt: string; capacity: number;
  joinMode: JoinMode; difficulty?: string;
  activityType?: string; routeType?: 'POINT' | 'ROUTE'; name?: string; address?: string; lat?: number; lng?: number;
  startName?: string; startAddress?: string; startLat?: number; startLng?: number;
  endName?: string; endAddress?: string; endLat?: number; endLng?: number;
  distanceKm?: number; durationMinutes?: number; level?: string;
}
export interface Page<T> { content: T[]; totalElements?: number; }
