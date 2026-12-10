import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { LocationSuggestion, PhotonFeature, PhotonResponse } from './location.models';

const PHOTON_SEARCH_URL = 'https://photon.komoot.io/api/';
const PHOTON_REVERSE_URL = 'https://photon.komoot.io/reverse/';
const KOCHI = { lat: 9.9312, lng: 76.2673 };

@Injectable({ providedIn: 'root' })
export class LocationService {
  private readonly http = inject(HttpClient);

  search(query: string): Observable<LocationSuggestion[]> {
    const params = new HttpParams()
      .set('q', query)
      .set('lat', KOCHI.lat)
      .set('lon', KOCHI.lng)
      .set('limit', 6)
      .set('lang', 'en');
    return this.http.get<PhotonResponse>(PHOTON_SEARCH_URL, { params }).pipe(
      map(result => result.features.map((feature, index) => this.toSuggestion(feature, `${query}-${index}`)))
    );
  }

  reverseGeocode(lat: number, lng: number): Observable<LocationSuggestion | null> {
    const params = new HttpParams().set('lat', lat).set('lon', lng).set('lang', 'en');
    return this.http.get<PhotonResponse>(PHOTON_REVERSE_URL, { params }).pipe(
      map(result => result.features[0] ? this.toSuggestion(result.features[0], `${lat}-${lng}`) : null)
    );
  }

  private toSuggestion(feature: PhotonFeature, id: string): LocationSuggestion {
    const p = feature.properties;
    const name = p.name || p.osm_value || 'Selected location';
    const street = [p.housenumber, p.street].filter(Boolean).join(' ');
    const locality = p.city || p.district;
    const address = [street, locality, p.state, p.postcode, p.country]
      .filter((part, index, all): part is string => !!part && all.indexOf(part) === index)
      .join(', ') || name;
    const [lng, lat] = feature.geometry.coordinates;
    return { id, name, address, lat, lng };
  }
}
