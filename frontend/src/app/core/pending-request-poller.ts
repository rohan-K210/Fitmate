import { Observable, Subscription, catchError, defer, exhaustMap, forkJoin, map, of, timer } from 'rxjs';
import { ApiService } from './api.service';
import { FitEvent, Participant } from './models';

/**
 * Polls pending join requests for the current organizer's approval-only events.
 * Each cycle waits for all selected event requests to finish before the next
 * five-second timer begins, so slow API calls can never overlap a later cycle.
 */
export class PendingRequestPoller {
  private subscription?: Subscription;

  constructor(private readonly api: ApiService, private readonly intervalMs = 5_000) {}

  start(
    events: () => readonly FitEvent[],
    organizerId: () => string | null | undefined,
    onUpdate: (requests: Record<string, Participant[]>) => void,
  ): void {
    this.stop();
    this.subscription = timer(0, this.intervalMs).pipe(
      exhaustMap(() => this.fetchCycle(events(), organizerId())),
    ).subscribe(onUpdate);
  }

  stop(): void {
    this.subscription?.unsubscribe();
    this.subscription = undefined;
  }

  private fetchCycle(events: readonly FitEvent[], organizerId: string | null | undefined): Observable<Record<string, Participant[]>> {
    const approvalEvents = organizerId
      ? events.filter(event => event.organizerId === organizerId && event.joinMode === 'APPROVAL')
      : [];
    if (!approvalEvents.length) return of({});

    return forkJoin(approvalEvents.map(event => defer(() => this.api.requests(event.id)).pipe(
      map(requests => [event.id, requests.filter(request => request.status === 'PENDING')] as const),
      // Keep the polling loop alive if one event's request endpoint fails.
      catchError(() => of([event.id, [] as Participant[]] as const)),
    ))).pipe(map(entries => Object.fromEntries(entries)));
  }
}
