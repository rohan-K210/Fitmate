import { AfterViewInit, Component, ElementRef, forwardRef, inject, Input, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, catchError, debounceTime, distinctUntilChanged, map, of, switchMap, takeUntil } from 'rxjs';
import * as L from 'leaflet';
import { LocationService } from './location.service';
import { LocationSuggestion, LocationValue } from './location.models';

@Component({
  selector: 'fitmate-location-picker',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fitmate-location-picker">
      <label class="location-label" [attr.for]="inputId">{{label}}</label>
      <div class="location-search-wrap">
        <div class="location-input-row">
          <input #searchInput [id]="inputId" type="search" [value]="query" [placeholder]="placeholder"
            [disabled]="disabled" autocomplete="off" role="combobox" aria-autocomplete="list"
            [attr.aria-expanded]="suggestions.length > 0" [attr.aria-controls]="listId"
            (input)="onQuery($any($event.target).value)" (focus)="onInputFocus()" (blur)="onTouched()" />
          <button type="button" class="location-current" (click)="useCurrentLocation()" [disabled]="disabled || locating" aria-label="Use current location">
            {{locating ? 'Locating…' : '◎ Use my location'}}
          </button>
        </div>
        <ul *ngIf="suggestions.length" class="location-suggestions" [id]="listId" role="listbox">
          <li *ngFor="let suggestion of suggestions; let i = index" role="option" [attr.aria-selected]="false">
            <button type="button" (mousedown)="$event.preventDefault()" (click)="select(suggestion)">
              <strong>{{suggestion.name}}</strong><span>{{suggestion.address}}</span>
            </button>
          </li>
        </ul>
      </div>
      <p class="location-feedback" *ngIf="loading">Finding places…</p>
      <p class="location-feedback" *ngIf="query.trim().length >= 3 && !value && !loading && !error && suggestions.length === 0">No places found. Try a nearby landmark or area.</p>
      <p class="location-feedback location-error" *ngIf="error" role="status">{{error}}</p>
      <p class="location-selected" *ngIf="value as selected"><strong>{{selected.name}}</strong><span>{{selected.address}}</span></p>
      <div #mapElement class="location-map" [class.location-map-hidden]="!value" aria-label="Map preview. Drag the marker to adjust the selected location"></div>
      <small class="location-attribution" *ngIf="value">Map data © OpenStreetMap contributors</small>
    </div>
  `,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => LocationPickerComponent), multi: true }],
  styles: [`
    :host { display: block; }
    .fitmate-location-picker { font: inherit; color: var(--text, #f3f5f2); }
    .location-label { display: block; margin-bottom: 7px; color: var(--text, #f3f5f2); font-size: 12px; font-weight: 700; }
    .location-input-row { display: flex; gap: 8px; }
    .location-input-row input { min-width: 0; flex: 1; height: 44px; padding: 0 12px; border: 1px solid var(--border, #35413b); border-radius: 8px; outline: none; background: var(--surface-2, #202923); color: var(--text, #f3f5f2); }
    .location-input-row input::placeholder { color: var(--muted, #a1aaa4); }
    .location-input-row input:focus { border-color: var(--primary, #a8d96c); box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary, #a8d96c) 20%, transparent); }
    .location-current { white-space: nowrap; padding: 0 11px; border: 1px solid var(--border, #35413b); border-radius: 8px; background: var(--surface-2, #202923); color: var(--primary, #a8d96c); font-size: 11px; font-weight: 700; cursor: pointer; }
    .location-current:disabled { opacity: .55; cursor: not-allowed; }
    .location-search-wrap { position: relative; }
    .location-suggestions { position: absolute; z-index: 1000; top: 100%; right: 0; left: 0; max-height: 230px; overflow: auto; margin: 4px 0 0; padding: 5px; list-style: none; border: 1px solid var(--border, #35413b); border-radius: 9px; background: var(--surface, #171d19); box-shadow: 0 12px 32px #0008; }
    .location-suggestions button { display: block; width: 100%; padding: 9px; border: 0; border-radius: 6px; background: transparent; color: var(--text, #f3f5f2); text-align: left; cursor: pointer; }
    .location-suggestions button:hover, .location-suggestions button:focus { outline: none; background: var(--surface-2, #202923); }
    .location-suggestions strong, .location-suggestions span, .location-selected span { display: block; }
    .location-suggestions strong, .location-selected strong { color: var(--text, #f3f5f2); font-size: 12px; }
    .location-suggestions span, .location-selected span { margin-top: 3px; color: var(--muted, #a1aaa4); font-size: 10px; }
    .location-feedback { margin: 7px 0; color: var(--muted, #a1aaa4); font-size: 11px; }
    .location-error { color: #ff9b8e; }
    .location-selected { margin: 9px 0 0; padding: 9px 10px; border: 1px solid var(--border, #35413b); border-radius: 7px; background: var(--surface-2, #202923); }
    .location-map { z-index: 0; height: 190px; margin-top: 10px; overflow: hidden; border: 1px solid var(--border, #35413b); border-radius: 9px; }
    .location-map-hidden { display: none; }
    .location-attribution { display: block; margin-top: 3px; color: var(--muted, #a1aaa4); font-size: 9px; text-align: right; }
    @media (max-width: 480px) { .location-input-row { flex-direction: column; } .location-current { height: 39px; } }
  `]
})
export class LocationPickerComponent implements ControlValueAccessor, AfterViewInit, OnDestroy {
  @ViewChild('mapElement') private mapElement?: ElementRef<HTMLDivElement>;
  @ViewChild('searchInput') private searchInput?: ElementRef<HTMLInputElement>;

  private readonly locations = inject(LocationService);
  private readonly queries = new Subject<string>();
  private readonly destroy$ = new Subject<void>();
  private map?: L.Map;
  private marker?: L.Marker;
  private mapReady = false;
  private sequence = 0;
  private onChange: (value: LocationValue | null) => void = () => {};
  onTouched: () => void = () => {};

  readonly inputId = `location-picker-${Math.random().toString(36).slice(2)}`;
  readonly listId = `${this.inputId}-suggestions`;
  @Input() label = 'Activity location';
  @Input() placeholder = 'Search an address, park, or landmark';
  query = '';
  value: LocationValue | null = null;
  suggestions: LocationSuggestion[] = [];
  loading = false;
  locating = false;
  disabled = false;
  error = '';

  constructor() {
    this.queries.pipe(
      map(query => query.trim()),
      debounceTime(400),
      distinctUntilChanged(),
      switchMap(query => {
        if (query.length < 3) { this.loading = false; this.error = ''; return of([] as LocationSuggestion[]); }
        this.loading = true;
        this.error = '';
        return this.locations.search(query).pipe(
          catchError((err: HttpErrorResponse) => { this.error = 'Places could not be loaded. Check your connection and try again.'; return of([] as LocationSuggestion[]); })
        );
      }),
      takeUntil(this.destroy$)
    ).subscribe(results => { this.suggestions = results; this.loading = false; });
  }

  ngAfterViewInit(): void {
    this.mapReady = true;
    if (this.value) this.renderMap(this.value);
  }

  ngOnDestroy(): void {
    this.destroy$.next(); this.destroy$.complete(); this.map?.remove();
  }

  writeValue(value: LocationValue | null): void {
    this.value = value && this.validValue(value) ? value : null;
    this.query = this.value?.name ?? '';
    if (this.mapReady && this.value) this.renderMap(this.value);
    else if (!this.value) this.map?.remove(), this.map = undefined, this.marker = undefined;
  }

  registerOnChange(fn: (value: LocationValue | null) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void { this.disabled = disabled; }

  onQuery(query: string): void {
    this.query = query;
    this.value = null;
    this.onChange(null);
    this.suggestions = [];
    this.error = '';
    this.queries.next(query);
  }

  onInputFocus(): void { if (this.query.trim().length >= 3) this.queries.next(this.query); }

  select(location: LocationSuggestion): void {
    this.setValue(location);
    this.suggestions = [];
    this.searchInput?.nativeElement.blur();
  }

  useCurrentLocation(): void {
    if (!navigator.geolocation) { this.error = 'Location is not available in this browser.'; return; }
    this.locating = true; this.error = ''; this.suggestions = [];
    navigator.geolocation.getCurrentPosition(position => {
      const { latitude: lat, longitude: lng } = position.coords;
      this.locations.reverseGeocode(lat, lng).pipe(takeUntil(this.destroy$)).subscribe({
        next: location => {
          this.locating = false;
          if (!location) { this.error = 'We could not find an address here. Search for a nearby place instead.'; return; }
          this.setValue(location);
        },
        error: () => { this.locating = false; this.error = 'Could not look up this location. Please try searching instead.'; }
      });
    }, err => {
      this.locating = false;
      this.error = err.code === err.PERMISSION_DENIED ? 'Location permission was denied. You can search for a place instead.' : 'Could not get your location. Please try searching instead.';
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  }

  private setValue(location: LocationValue): void {
    this.value = { name: location.name, address: location.address, lat: location.lat, lng: location.lng };
    this.query = location.name;
    this.error = '';
    this.onChange(this.value);
    this.renderMap(this.value);
  }

  private renderMap(value: LocationValue): void {
    const element = this.mapElement?.nativeElement;
    if (!this.mapReady || !element) return;
    const point: L.LatLngExpression = [value.lat, value.lng];
    if (!this.map) {
      this.map = L.map(element, { zoomControl: true, scrollWheelZoom: false }).setView(point, 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(this.map);
      // Inline SVG avoids Leaflet's default relative PNG paths breaking in Angular bundles.
      const markerIcon = L.divIcon({
        className: 'fitmate-map-marker',
        html: '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="44" viewBox="0 0 34 44"><path fill="#a8d96c" stroke="#171d19" stroke-width="2" d="M17 1C8.2 1 1 8.2 1 17c0 11.3 16 26 16 26s16-14.7 16-26C33 8.2 25.8 1 17 1z"/><circle cx="17" cy="17" r="6" fill="#202923"/></svg>',
        iconSize: [34, 44], iconAnchor: [17, 43]
      });
      this.marker = L.marker(point, { draggable: true, icon: markerIcon }).addTo(this.map);
      this.marker.on('dragend', () => this.markerDragged());
    } else {
      this.map.setView(point, 15);
      this.marker?.setLatLng(point);
      setTimeout(() => this.map?.invalidateSize(), 0);
    }
    setTimeout(() => this.map?.invalidateSize(), 0);
  }

  private markerDragged(): void {
    const point = this.marker?.getLatLng();
    if (!point) return;
    this.locating = true; this.error = '';
    this.locations.reverseGeocode(point.lat, point.lng).pipe(takeUntil(this.destroy$)).subscribe({
      next: location => {
        this.locating = false;
        if (location) this.setValue({ ...location, lat: point.lat, lng: point.lng });
        else this.setValue({ name: this.value?.name || 'Selected location', address: `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`, lat: point.lat, lng: point.lng });
      },
      error: () => {
        this.locating = false;
        this.setValue({ name: this.value?.name || 'Selected location', address: `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`, lat: point.lat, lng: point.lng });
        this.error = 'Address lookup failed; coordinates were saved instead.';
      }
    });
  }

  private validValue(value: LocationValue): boolean {
    return typeof value.name === 'string' && typeof value.address === 'string' && Number.isFinite(value.lat) && Number.isFinite(value.lng);
  }
}
