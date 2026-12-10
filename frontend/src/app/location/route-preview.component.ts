import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, of, switchMap, takeUntil } from 'rxjs';
import * as L from 'leaflet';
import { LocationValue } from './location.models';
import { RouteMetrics, RouteService } from './route.service';

@Component({ selector:'fitmate-route-preview', standalone:true, imports:[CommonModule], template:`
  <div class="route-preview-map" #map></div>
  <p class="route-measure" *ngIf="metrics">{{metrics.distanceKm|number:'1.1-1'}} km · {{metrics.durationMinutes}} min{{metrics.estimated?' · estimated':''}}</p>
`, styles:[`:host{display:block}.route-preview-map{height:170px;margin-top:12px;border:1px solid var(--border,#35413b);border-radius:10px;overflow:hidden;background:var(--surface-2,#202923)}.route-measure{margin:8px 0 0;font-size:11px;color:var(--muted,#a1aaa4)}`] })
export class RoutePreviewComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() start:LocationValue|null=null;
  @Input() end:LocationValue|null=null;
  @Input() profile:'foot'|'bike'='foot';
  @Output() routeChanged=new EventEmitter<RouteMetrics|null>();
  @ViewChild('map') private mapElement?:ElementRef<HTMLDivElement>;
  private readonly routing=inject(RouteService);
  private readonly request$=new Subject<{start:LocationValue;end:LocationValue;profile:'foot'|'bike'}|null>(); private readonly destroy$=new Subject<void>();
  private map?:L.Map; private line?:L.Polyline; private markers?:L.LayerGroup;
  metrics:RouteMetrics|null=null; private ready=false; private readonly icon=L.divIcon({className:'fitmate-map-marker',html:'<span>●</span>',iconSize:[24,24],iconAnchor:[12,12]});
  constructor(){this.request$.pipe(switchMap(value=>value?this.routing.route(value.start,value.end,value.profile):of(null)),takeUntil(this.destroy$)).subscribe(result=>{this.metrics=result;this.routeChanged.emit(result);if(result&&this.map){const points=result.coordinates.map(([lng,lat])=>L.latLng(lat,lng));this.line?.remove();this.line=L.polyline(points,{color:'#e58a46',weight:5,opacity:.95}).addTo(this.map);this.markers?.remove();this.markers=L.layerGroup([L.marker([this.start!.lat,this.start!.lng],{icon:this.icon}).bindTooltip('Start'),L.marker([this.end!.lat,this.end!.lng],{icon:this.icon}).bindTooltip('Finish')]).addTo(this.map);this.map.fitBounds(this.line.getBounds().pad(.18));}});}
  ngAfterViewInit():void{this.map=L.map(this.mapElement!.nativeElement,{scrollWheelZoom:false}).setView([9.9312,76.2673],12);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(this.map);this.ready=true;this.update();}
  ngOnChanges(_changes:SimpleChanges):void{if(this.ready)this.update();}
  ngOnDestroy():void{this.request$.complete();this.destroy$.next();this.destroy$.complete();this.map?.remove();}
  private update():void{
    this.request$.next(null);this.line?.remove();this.markers?.remove();this.metrics=null;
    if(!this.start||!this.end){this.routeChanged.emit(null);return;}
    this.request$.next({start:this.start,end:this.end,profile:this.profile});
  }
}
