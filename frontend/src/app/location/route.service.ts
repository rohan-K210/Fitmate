import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { LocationValue } from './location.models';

export interface RouteMetrics { distanceKm: number; durationMinutes: number; coordinates: [number, number][]; estimated: boolean; }
interface OsrmResponse { routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[]; }

@Injectable({ providedIn: 'root' })
export class RouteService {
  private readonly http = inject(HttpClient);

  route(start: LocationValue, end: LocationValue, profile: 'foot'|'bike'): Observable<RouteMetrics> {
    const url = `https://router.project-osrm.org/route/v1/${profile}/${start.lng},${start.lat};${end.lng},${end.lat}`;
    return this.http.get<OsrmResponse>(url, { params: { overview: 'full', geometries: 'geojson' } }).pipe(
      map(result => {
        const route = result.routes?.[0];
        if (!route?.geometry?.coordinates?.length) throw new Error('Route unavailable');
        return { distanceKm: route.distance / 1000, durationMinutes: Math.max(1, Math.round(route.duration / 60)), coordinates: route.geometry.coordinates, estimated: false };
      }),
      catchError(() => {
        const km = this.distance(start.lat, start.lng, end.lat, end.lng);
        const hours = km / (profile === 'bike' ? 15 : 6);
        return of({ distanceKm: km, durationMinutes: Math.max(1, Math.round(hours * 60)), coordinates: [[start.lng, start.lat], [end.lng, end.lat]] as [number, number][], estimated: true });
      })
    );
  }

  private distance(lat1:number,lon1:number,lat2:number,lon2:number):number {
    const rad=(n:number)=>n*Math.PI/180, dLat=rad(lat2-lat1),dLon=rad(lon2-lon1);
    const a=Math.sin(dLat/2)**2+Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(dLon/2)**2;
    return Math.max(.1,2*6371*Math.asin(Math.sqrt(a)));
  }
}
