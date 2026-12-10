import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, Subscription, take } from 'rxjs';
import { ApiService } from './core/api.service';
import { AuthService } from './core/auth.service';
import { CreateEventRequest, CurrentUser, FitEvent, MemberProfile, Participant } from './core/models';
import { MemberProfileApi } from './core/member-profile.api';
import { LocationPickerComponent } from './location/location-picker.component';
import { LocationValue } from './location/location.models';
import { RoutePreviewComponent } from './location/route-preview.component';
import { EventMapComponent } from './location/event-map.component';
import { RouteMetrics } from './location/route.service';
import { ActivityImagePipe } from './activity-image.pipe';
import { clampNearbyRadius, DEFAULT_NEARBY_RADIUS_KM, GeolocationState, isWithinNearbyRadius, requestBrowserLocation } from './location/nearby-discovery';
import { PendingRequestPoller } from './core/pending-request-poller';

@Component({ selector: 'fitmate-root', standalone: true, imports: [CommonModule, ReactiveFormsModule, LocationPickerComponent, RoutePreviewComponent, EventMapComponent, ActivityImagePipe], template: `
<div class="auth-loading" *ngIf="!auth.initialized()"><div class="auth-brand">f <b>fitmate<span>.</span></b></div><p>Getting your space ready…</p></div>
<div class="auth-loading" *ngIf="auth.initialized() && auth.user() && !profileReady()"><div class="auth-brand">f <b>fitmate<span>.</span></b></div><p>Loading your member profile…</p></div>
<main class="profile-page" *ngIf="auth.initialized() && auth.user() && profileReady() && (!memberProfile() || profileEditing())">
  <section class="profile-card">
    <a class="profile-brand" href="#">f <b>fitmate<span>.</span></b></a>
    <small class="profile-eyebrow">{{memberProfile() ? 'YOUR FITMATE PROFILE' : 'ONE LAST STEP'}}</small>
    <h1>{{memberProfile() ? 'Edit your profile' : 'Tell the community about you'}}</h1>
    <p class="profile-intro">{{memberProfile() ? 'Keep your details up to date so activity hosts know who is joining.' : 'Hosts can see this when you request to join. Complete your profile to find your people.'}}</p>
    <form [formGroup]="profileForm" (ngSubmit)="saveProfile()">
      <label>Gender
        <select formControlName="gender"><option value="">Choose an option</option><option>Woman</option><option>Man</option><option>Non-binary</option><option>Prefer not to say</option><option>Self describe</option></select>
      </label>
      <label>Tell us what you enjoy<span class="profile-hint">Hosts will see this when you request to join. For example, “beginner runner who enjoys easy routes.”</span>
        <textarea formControlName="about" rows="3" maxlength="280" placeholder="A little about your fitness interests"></textarea>
      </label>
      <label>Fitness experience
        <select formControlName="experienceLevel"><option value="">Choose your experience</option><option value="BEGINNER">Beginner</option><option value="INTERMEDIATE">Intermediate</option><option value="ADVANCED">Experienced</option></select>
      </label>
      <p class="profile-error" role="alert" *ngIf="profileError()">{{profileError()}}</p>
      <div class="profile-actions"><button type="button" class="profile-cancel" *ngIf="memberProfile()" (click)="cancelProfileEdit()">Cancel</button><button class="primary" [disabled]="profileForm.invalid||profileSaving()">{{profileSaving() ? 'Saving…' : memberProfile() ? 'Save changes' : 'Save profile & continue'}}</button></div>
    </form>
    <p class="profile-contract-note" *ngIf="profileContractUnavailable()">Profile saving needs the backend member-profile endpoint. Your entries stay on this screen until that endpoint is available; they are not saved locally.</p>
  </section>
</main>
<main class="auth-page" *ngIf="auth.initialized() && !auth.user()">
  <section class="auth-aside"><a class="brand" href="#">f <b>fitmate<span>.</span></b></a><div><small>FIND YOUR PEOPLE. MAKE PLANS. GET MOVING.</small><h1>Good things<br>happen <em>together.</em></h1><p>Find friendly activities, meet your people, and make moving part of your week.</p></div><span class="auth-foot">A little movement goes a long way.</span></section>
  <section class="auth-panel"><div class="auth-card"><div class="mobile-brand">f <b>fitmate<span>.</span></b></div><small class="eyebrow">{{authMode()==='login'?'WELCOME BACK':'YOUR NEXT GOOD THING'}}</small><h2>{{authMode()==='login'?'Welcome back':'Create your account'}}</h2><p class="auth-sub">{{authMode()==='login'?'Sign in to find your next activity.':'Join a community that makes moving more fun.'}}</p>
    <div class="auth-error" role="alert" *ngIf="authError()">{{authError()}}</div>
    <form [formGroup]="authForm" (ngSubmit)="submitAuth()" novalidate>
      <label *ngIf="authMode()==='register'">Your name<input formControlName="displayName" autocomplete="name" placeholder="e.g. Asha Menon" [class.invalid-field]="fieldInvalid('displayName')"><span class="field-error" *ngIf="fieldInvalid('displayName')">Enter your name (2–80 characters).</span></label>
      <label>Email address<input type="email" formControlName="email" autocomplete="email" placeholder="you@example.com" [class.invalid-field]="fieldInvalid('email')"><span class="field-error" *ngIf="fieldInvalid('email')">Enter a valid email address.</span></label>
      <label>Password<input type="password" formControlName="password" [autocomplete]="authMode()==='login'?'current-password':'new-password'" placeholder="At least 8 characters" [class.invalid-field]="fieldInvalid('password')"><span class="field-error" *ngIf="fieldInvalid('password')">Use at least 8 characters.</span></label>
      <button class="auth-submit" type="submit" [disabled]="authForm.invalid||authBusy()">{{authBusy()?(authMode()==='login'?'Signing in…':'Creating account…'):(authMode()==='login'?'Sign in':'Create account')}} <span *ngIf="!authBusy()">→</span></button>
    </form><p class="auth-switch">{{authMode()==='login'?"New to Fitmate?":"Already have an account?"}} <button type="button" (click)="toggleAuthMode()">{{authMode()==='login'?'Create an account':'Sign in'}}</button></p>
    <p class="privacy-note">Your account helps keep your activities and plans in one place.</p>
  </div></section>
</main>
<div class="shell" *ngIf="auth.user() as user" [hidden]="!profileReady() || !memberProfile() || profileEditing()"><aside><a class="brand" href="#">f <b>fitmate<span>.</span></b></a><small>MENU</small><button (click)="showExplore()">⌂ &nbsp; Explore</button><button (click)="loadMine()">▤ &nbsp; My activities</button><button (click)="editProfile()">♙ &nbsp; Edit profile</button><div class="identity"><div class="user-avatar">{{initials(user)}}</div><div class="user-copy"><b>{{user.displayName}}</b><small>{{user.email}}</small></div><button class="logout" (click)="logout()" [disabled]="loggingOut">{{loggingOut?'Signing out…':'Sign out'}}</button></div></aside>
<main><header><span>FITMATE <i>/</i> {{mine()?'My activities':'Explore'}}</span><div class="header-user"><span>{{user.displayName}}</span><button class="primary" (click)="openCreate()">＋ Create activity</button></div></header><section class="welcome"><small>FIND YOUR PEOPLE. MAKE PLANS. GET MOVING.</small><h1>Good {{greeting()}}, {{user.displayName.split(' ')[0]}}.</h1><p>A little movement goes a long way. Find your next good thing.</p></section><section class="banner"><small>YOUR NEXT GOOD THING</small><h2>Better days start<br><em>together.</em></h2><p>Find a plan, meet your people, and make moving the best part of your day.</p></section><div class="heading"><div><small>{{mine()?'YOUR PLANS':'MADE FOR YOU'}}</small><h2>{{mine()?'My activities':'Activities near you'}}</h2></div><input placeholder="Search activities or places" (input)="query.set($any($event.target).value)"></div><nav class="activity-filters" aria-label="Filter activities"><button *ngFor="let f of activityFilters" [class.active]="activityFilter()===f" (click)="activityFilter.set(f)">{{f}}</button></nav><nav class="status-filters" aria-label="Filter participation status"><button *ngFor="let f of statusFilters" [class.active]="statusFilter()===f" (click)="statusFilter.set(f)">{{f}}</button></nav><div class="view-tools"><span>{{shown().length}} nearby activities · Live updates every 5s</span><div class="radius-control"><ng-container *ngIf="nearbyLocation().status === 'available'; else locationStatus"><button type="button" aria-label="Decrease distance radius" [disabled]="nearbyRadiusKm()<=1" (click)="adjustNearbyRadius(-1)">−</button><b>{{nearbyRadiusKm()}} km radius</b><button type="button" aria-label="Increase distance radius" [disabled]="nearbyRadiusKm()>=100" (click)="adjustNearbyRadius(1)">+</button></ng-container><ng-template #locationStatus><span>{{nearbyMessage()}}</span><button type="button" (click)="locateMe()" [disabled]="nearbyLocation().status === 'requesting'">Use my location</button></ng-template></div><div><button [class.active]="viewMode()==='list'" (click)="viewMode.set('list')">List</button><button [class.active]="viewMode()==='map'" (click)="viewMode.set('map')">Map</button></div></div><div class="error" *ngIf="error()">{{error()}} <button (click)="refresh()">Retry</button></div><div class="loading" *ngIf="loading">Loading activities…</div><section class="grid" [class.list-view]="viewMode()==='list'"><article *ngFor="let e of shown(); trackBy: trackEvent"><div class="cover" (click)="openEventDetails(e)"><img [src]="(e) | activityImage" [alt]="e.title||e.activity" class="activity-image" /><span>{{e.activityName||e.activity}}</span><span>{{e.joinMode==='APPROVAL'?'Approval needed':'Open to join'}}</span></div><div class="card"><div class="card-tags"><small>{{e.activityName||e.activity|uppercase}}</small><strong class="status-badge" [attr.data-status]="statusOf(e)">{{statusLabel(e)}}</strong></div><h3>{{e.title}}</h3><p>{{e.organizerName}} · {{e.routeType==='ROUTE'?((e.startName||'Start')+' → '+(e.endName||'Finish')):(e.locationName||e.venueName||e.venue)}}</p><div class="meta"><span>{{e.startsAt|date:'EEE, MMM d · h:mm a'}}{{e.distanceKm?' · '+(e.distanceKm|number:'1.1-1')+' km':''}}</span><b>{{e.participantCount||0}} / {{e.capacity}} going</b></div><div class="requests" *ngIf="isHost(e)&&pending(e.id).length"><b>Join requests</b><div *ngFor="let r of pending(e.id); trackBy: trackParticipant">{{r.displayName}} <details class="request-profile"><summary>View profile</summary><span><b>Gender:</b> {{r.gender||'Not shared'}}</span><span><b>Fitness experience:</b> {{r.experienceLevel||'Not specified'}}</span><span><b>About:</b> {{r.about||'No introduction'}}</span></details> <button (click)="respond(e,r,true);$event.stopPropagation()">Approve</button><button (click)="respond(e,r,false);$event.stopPropagation()">Decline</button></div></div><button type="button" class="event-details-link" (click)="openEventDetails(e)">View details</button><button type="button" class="join" [disabled]="isHost(e)||busy().has(e.id)||statusOf(e)==='FULL'" (click)="participate(e)">{{label(e)}} <span>→</span></button></div></article><fitmate-event-map *ngIf="viewMode()==='map'" [events]="shown()" (selected)="openEventDetails($event)"></fitmate-event-map><div class="empty" *ngIf="nearbyLocation().status === 'available' && !loading && !shown().length">{{mine()?'No activities within your radius. Try increasing it.' : 'No activities within '+nearbyRadiusKm()+' km. Try increasing the radius or changing your filters.'}}</div></section><div class="detail-shade" *ngIf="selectedEvent() as selected" (click)="selectedEvent.set(null)"><section class="event-detail" (click)="$event.stopPropagation()"><button class="close" (click)="selectedEvent.set(null)">×</button><small>{{selected.activityType||selected.activity}}</small><h2>{{selected.title}}</h2><p>{{selected.description}}</p><p><b>When</b> · {{selected.startsAt|date:'EEE, MMM d · h:mm a'}}</p><p><b>Where</b> · {{selected.routeType==='ROUTE'?selected.startName+' → '+selected.endName:(selected.locationName||selected.address||selected.venue)}}</p><p><b>Organizer</b> · {{selected.organizerName}}</p><p><b>Going</b> · {{selected.participantCount}} / {{selected.capacity}} · {{selected.level||'All levels'}}</p><div class="attendee-list" *ngIf="selectedParticipants().length"><b>Participants</b><div class="attendee-card" *ngFor="let attendee of selectedParticipants(); trackBy: trackParticipant"><span>{{attendee.displayName}}</span><details class="confirmed-profile" *ngIf="isHost(selected)"><summary>View profile</summary><span><b>Gender:</b> {{attendee.gender||'Not shared'}}</span><span><b>Fitness experience:</b> {{attendee.experienceLevel||'Not specified'}}</span><span><b>About:</b> {{attendee.about||'No introduction'}}</span></details></div></div><button type="button" class="primary" [disabled]="isHost(selected)||statusOf(selected)==='FULL'" (click)="participate(selected)">{{label(selected)}}</button></section></div></main></div>
<div class="shade" *ngIf="dialog()" (click)="dialog.set(false)"><form class="modal create-modal" [formGroup]="form" (ngSubmit)="create()" (click)="$event.stopPropagation()"><button type="button" class="close" (click)="dialog.set(false)">×</button><small>MAKE IT HAPPEN</small><h2>Create an activity</h2><div class="create-section"><label>What are you planning?<input formControlName="title" placeholder="e.g. Easy evening run"></label><div class="activity-choices" aria-label="Choose activity"><button type="button" *ngFor="let option of activityOptions" [class.selected]="form.controls.activity.value===option.value" (click)="selectActivity(option.value)">{{option.label}}</button></div></div><div class="create-section"><label>When?<input type="datetime-local" formControlName="startsAt" [min]="minimumStartTime()"><span class="field-error" *ngIf="form.controls.startsAt.touched&&form.controls.startsAt.hasError('future')">Choose a start time at least one minute from now.</span></label><label>Maximum participants<input type="number" min="2" formControlName="capacity"></label></div><div class="create-section"><label>Where?</label><div class="location-mode"><button type="button" [class.selected]="locationMode()==='point'" (click)="setLocationMode('point')">One place</button><button type="button" [class.selected]="locationMode()==='route'" (click)="setLocationMode('route')">A route</button></div><fitmate-location-picker *ngIf="locationMode()==='point'" formControlName="location"></fitmate-location-picker><div class="route-locations" *ngIf="locationMode()==='route'"><div><fitmate-location-picker label="Starting point" formControlName="startLocation"></fitmate-location-picker></div><div><fitmate-location-picker label="Finish point" formControlName="endLocation"></fitmate-location-picker></div></div><button type="button" class="swap-route" (click)="swapRoute()">↕ Swap start and finish</button><fitmate-route-preview *ngIf="locationMode()==='route'&&routeSummary() as route" [start]="route.start" [end]="route.end" [profile]="form.controls.activity.value==='Cycling'?'bike':'foot'" (routeChanged)="routeMetrics.set($event)"></fitmate-route-preview><div class="location-summary" *ngIf="locationSummary() as location"><span>Selected location</span><b>{{location.name}}</b><small>{{location.address}}</small></div></div><div class="create-section"><label>Details<textarea formControlName="description" rows="3" placeholder="Who is this activity for? What should people bring?"></textarea></label><label>Experience level<select formControlName="level"><option value="">Any level</option><option value="BEGINNER">Beginner</option><option value="INTERMEDIATE">Intermediate</option><option value="ADVANCED">Advanced</option></select></label><label>Join preference<select formControlName="joinMode"><option value="INSTANT">Open to everyone · instant join</option><option value="APPROVAL">Review requests first</option></select></label></div><p class="error" *ngIf="error()">{{error()}}</p><button class="primary create-submit" [disabled]="form.invalid||!locationReady()||saving">{{saving?'Creating…':'Create activity'}}</button></form></div><div class="toast" *ngIf="toast()">{{toast()}}</div>
` })
export class AppComponent implements OnInit, OnDestroy {
  readonly auth = inject(AuthService); private readonly api = inject(ApiService); private readonly fb = inject(FormBuilder); private readonly profileApi = inject(MemberProfileApi);
  private readonly requestPoller = new PendingRequestPoller(this.api);
  profileReady = signal(false); memberProfile = signal<MemberProfile|null>(null); profileEditing = signal(false);
  profileSaving = signal(false); profileError = signal(''); profileContractUnavailable = signal(false);
  profileForm = this.fb.nonNullable.group({gender:['',Validators.required],about:['',[Validators.required,Validators.maxLength(280)]],experienceLevel:['']});
  events = signal<FitEvent[]>([]); mine = signal(false); query = signal(''); activityFilter=signal('All'); statusFilter=signal('All'); viewMode=signal<'list'|'map'>('list'); locationMode=signal<'point'|'route'>('route'); selectedEvent=signal<FitEvent|null>(null); selectedParticipants=signal<Participant[]>([]); routeMetrics=signal<RouteMetrics|null>(null); loading = false; saving = false; loggingOut = false;
  nearbyRadiusKm=signal(DEFAULT_NEARBY_RADIUS_KM); nearbyLocation=signal<GeolocationState>({status:'idle'});
  readonly activityFilters=['All','Run','Walk','Cycle','Football/Turf','Badminton','Gym','Yoga','Other'];
  readonly statusFilters=['All','Open','Approval needed','Almost full','Joined','Pending','Full'];
  readonly activityOptions=[{label:'Run',value:'Running'},{label:'Walk',value:'Walking'},{label:'Cycle',value:'Cycling'},{label:'Football/Turf',value:'Football'},{label:'Badminton',value:'Badminton'},{label:'Gym',value:'Gym'},{label:'Yoga',value:'Yoga'},{label:'Other',value:'Other'}];
  error = signal(''); authError = signal(''); authBusy = signal(false); authMode = signal<'login'|'register'>('login'); dialog = signal(false); toast = signal(''); busy = signal(new Set<string>()); pendingRequests = signal<Record<string,Participant[]>>({});
  authForm = this.fb.nonNullable.group({ displayName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]], email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]], password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]] });
  form = this.fb.nonNullable.group({ title: ['', [Validators.required, Validators.maxLength(100)]], activity: ['Running', Validators.required], location: [null as LocationValue|null], startLocation: [null as LocationValue|null], endLocation: [null as LocationValue|null], startsAt: ['', [Validators.required, (control: AbstractControl) => { if (!control.value) return null; const time=new Date(control.value).getTime(); return Number.isFinite(time)&&time>Date.now()+30_000 ? null : {future:true}; }]], capacity: [8, [Validators.required, Validators.min(2)]], joinMode: ['INSTANT' as 'INSTANT'|'APPROVAL', Validators.required], description: [''], level: [''] });
  shown = computed(() => { const user=this.auth.user(), location=this.nearbyLocation(); if(location.status!=='available')return []; return this.events().filter(e => {const activity=e.activityName||e.activity||'';const queryOk=(`${e.title} ${activity} ${e.venueName||e.venue||''} ${e.address||''}`).toLowerCase().includes(this.query().toLowerCase());const activityOk=this.activityFilter()==='All'||this.activityKey(activity)===this.activityFilter();const status=this.statusOf(e);const statusOk=this.statusFilter()==='All'||(this.statusFilter()==='Open'&&status==='OPEN')||(this.statusFilter()==='Full'&&status==='FULL')||this.statusFilter()===this.statusLabel(e);const nearby=isWithinNearbyRadius(location.coordinates,e,this.nearbyRadiusKm());return nearby&&(!this.mine() || e.organizerId===user?.id || ['CONFIRMED','PENDING','WAITLISTED'].includes(e.currentUserStatus||''))&&queryOk&&activityOk&&statusOk;}); });
  ngOnInit(): void { this.auth.initialize().pipe(take(1)).subscribe(user => { if (user) this.loadProfile(); else this.profileReady.set(true); }); }
  private eventPollTimer: ReturnType<typeof setInterval> | null = null;
  private eventPollSubscription: Subscription | null = null;
  private eventPollInFlight = false;
  private eventPollQueued = false;
  ngOnDestroy(): void { this.stopEventPolling();this.requestPoller.stop(); }
  private startEventPolling(): void {
    this.stopEventPolling();
    this.eventPollTimer = setInterval(() => {
      if (!this.canPollEvents()) { this.stopEventPolling(); return; }
      if (this.eventPollInFlight) { this.eventPollQueued = true; return; }
      this.refresh(true);
    }, 5000);
  }
  private stopEventPolling(): void {
    if (this.eventPollTimer !== null) clearInterval(this.eventPollTimer);
    this.eventPollTimer = null;
    this.eventPollQueued = false;
    this.eventPollSubscription?.unsubscribe();
    this.eventPollSubscription = null;
  }
  private canPollEvents(): boolean {
    return !!this.auth.user() && this.profileReady() && !!this.memberProfile() && !this.profileEditing();
  }
  locateMe():void{this.nearbyLocation.set({status:'requesting'});requestBrowserLocation().then(coordinates=>this.nearbyLocation.set({status:'available',coordinates})).catch(state=>this.nearbyLocation.set(state as GeolocationState));}
  adjustNearbyRadius(delta:number):void{this.nearbyRadiusKm.set(clampNearbyRadius(this.nearbyRadiusKm()+delta));}
  nearbyMessage():string{const state=this.nearbyLocation();return state.status==='denied'||state.status==='unavailable'?state.message:state.status==='requesting'?'Finding you…':'Turn on location to find nearby activities.';}
  private loadProfile():void {
    this.profileReady.set(false); this.profileError.set(''); this.profileContractUnavailable.set(false);
    this.profileApi.getMine().subscribe({next:profile=>{this.memberProfile.set(profile.profileComplete?profile:null);this.profileForm.reset({gender:profile.gender||'',about:profile.about||'',experienceLevel:profile.experienceLevel||''});this.profileReady.set(true);if(profile.profileComplete){this.locateMe();this.refresh();this.startEventPolling();}},error:err=>{this.stopEventPolling();this.memberProfile.set(null);this.profileReady.set(true);this.profileContractUnavailable.set(true);this.profileError.set(this.message(err,'Could not load your member profile.'));}});
  }
  saveProfile():void {
    if(this.profileForm.invalid){this.profileForm.markAllAsTouched();return;}
    this.profileSaving.set(true);this.profileError.set('');
    const value=this.profileForm.getRawValue();
    this.profileApi.saveMine({gender:value.gender,about:value.about.trim(),experienceLevel:value.experienceLevel}).pipe(finalize(()=>this.profileSaving.set(false))).subscribe({next:profile=>{
      this.memberProfile.set(profile);this.profileEditing.set(false);this.profileContractUnavailable.set(false);
      this.auth.user.update(user=>user?{...user,profileComplete:true,experienceLevel:profile.experienceLevel}:user);
      this.notify('Profile saved.');this.refresh();this.startEventPolling();
    },error:err=>{this.profileError.set(this.message(err,'Could not save your profile. Please try again.'));}});
  }
  editProfile():void{this.stopEventPolling();this.requestPoller.stop();this.profileError.set('');this.profileEditing.set(true);}
  cancelProfileEdit():void{if(this.memberProfile()){const p=this.memberProfile()!;this.profileForm.reset({gender:p.gender||'',about:p.about||'',experienceLevel:p.experienceLevel||''});this.profileEditing.set(false);this.refresh();this.startEventPolling();}}
  openEventDetails(event:FitEvent):void{this.selectedEvent.set(event);this.selectedParticipants.set([]);this.api.participants(event.id).subscribe({next:people=>this.selectedParticipants.set(people),error:()=>{}});}
  greeting(): string { const h=new Date().getHours(); return h<12?'morning':h<18?'afternoon':'evening'; }
  minimumStartTime(): string { const min=new Date(Date.now()+60_000); min.setSeconds(0,0); const pad=(n:number)=>String(n).padStart(2,'0'); return `${min.getFullYear()}-${pad(min.getMonth()+1)}-${pad(min.getDate())}T${pad(min.getHours())}:${pad(min.getMinutes())}`; }
  openCreate():void{this.error.set('');this.dialog.set(true);}
  setLocationMode(mode:'point'|'route'):void{this.locationMode.set(mode);this.routeMetrics.set(null);this.form.controls.location.setValue(null);this.form.controls.startLocation.setValue(null);this.form.controls.endLocation.setValue(null);}
  selectActivity(activity:string):void{this.form.controls.activity.setValue(activity);this.setLocationMode(['Running','Walking','Cycling'].includes(activity)?'route':'point');}
  swapRoute():void{const start=this.form.controls.startLocation.value,end=this.form.controls.endLocation.value;this.form.controls.startLocation.setValue(end);this.form.controls.endLocation.setValue(start);}
  locationReady():boolean{return this.locationMode()==='point'?!!this.form.controls.location.value:!!this.form.controls.startLocation.value&&!!this.form.controls.endLocation.value;}
  locationSummary():LocationValue|null{return this.locationMode()==='point'?this.form.controls.location.value:null;}
  routeSummary():{start:LocationValue;end:LocationValue}|null{const start=this.form.controls.startLocation.value,end=this.form.controls.endLocation.value;return start&&end?{start,end}:null;}
  activityKey(activity:string):string{const value=activity.toLowerCase();if(value.includes('run'))return'Run';if(value.includes('walk')||value.includes('hik'))return'Walk';if(value.includes('cycl')||value.includes('bik'))return'Cycle';if(value.includes('football')||value.includes('soccer'))return'Football/Turf';if(value.includes('badminton'))return'Badminton';if(value.includes('gym')||value.includes('fitness'))return'Gym';if(value.includes('yoga'))return'Yoga';return'Other';}
  statusOf(e:FitEvent):string{if(e.currentUserStatus==='PENDING')return'PENDING';if(e.currentUserStatus==='CONFIRMED'||e.currentUserStatus==='WAITLISTED')return'JOINED';if(this.spotsLeft(e)===0)return'FULL';if(this.spotsLeft(e)===1)return'ALMOST_FULL';return e.joinMode==='APPROVAL'?'APPROVAL':'OPEN';}
  statusLabel(e:FitEvent):string{return this.statusOf(e)==='PENDING'?'Pending':this.statusOf(e)==='JOINED'?'Joined':this.statusOf(e)==='FULL'?'Full':this.statusOf(e)==='ALMOST_FULL'?'Almost full':this.statusOf(e)==='APPROVAL'?'Approval needed':'Open';}
  spotsLeft(e:FitEvent):number{return Math.max(0,Number(e.capacity)-(Number(e.participantCount)||0));}
  initials(user: CurrentUser): string { return user.displayName.split(/\s+/).map(part=>part[0]).slice(0,2).join('').toUpperCase(); }
  fieldInvalid(name:'displayName'|'email'|'password'): boolean { const field=this.authForm.controls[name]; return field.invalid&&(field.touched||field.dirty); }
  toggleAuthMode(): void { this.authMode.update(mode=>mode==='login'?'register':'login'); this.authError.set(''); this.authForm.reset({displayName:'',email:'',password:''}); }
  submitAuth(): void {
    if (this.authForm.invalid) { this.authForm.markAllAsTouched(); return; }
    const value=this.authForm.getRawValue(); this.authBusy.set(true); this.authError.set('');
    const request=this.authMode()==='login' ? this.auth.login({email:value.email.trim(),password:value.password}) : this.auth.register({displayName:value.displayName.trim(),email:value.email.trim(),password:value.password});
    request.pipe(finalize(()=>this.authBusy.set(false))).subscribe({next:()=>{this.authForm.reset();this.profileEditing.set(false);this.loadProfile();},error:e=>this.authError.set(this.message(e, this.authMode()==='login'?'We couldn’t sign you in. Check your email and password.':'We couldn’t create your account. Check your details and try again.'))});
  }
  logout(): void { this.stopEventPolling();this.requestPoller.stop();this.loggingOut=true; this.apiLogout(); }
  private apiLogout(): void { this.auth.logout().pipe(finalize(()=>this.loggingOut=false)).subscribe({next:()=>{this.events.set([]);this.mine.set(false);this.pendingRequests.set({});this.auth.initialize().pipe(take(1)).subscribe();},error:e=>{this.authError.set(this.message(e,'Could not sign out. Please try again.'));}}); }
  refresh(background=false): void {
    if (background && !this.canPollEvents()) return;
    if (this.eventPollInFlight) { if (background) this.eventPollQueued=true; return; }
    this.eventPollInFlight=true;
    if (!background) { this.loading=true;this.error.set('');this.pendingRequests.set({}); }
    const request=this.mine()?this.api.myEvents():this.api.events();
    const subscription=request.pipe(finalize(()=>{this.eventPollInFlight=false;if(background)this.eventPollSubscription=null;if(!background)this.loading=false;const queued=this.eventPollQueued;this.eventPollQueued=false;if(queued&&this.canPollEvents())this.refresh(true);})).subscribe({next:r=>{
      if (!background || this.canPollEvents()) this.events.set(r);
      if (!background && this.canPollEvents()) this.startPendingRequestPolling();
    },error:e=>{if(!background)this.fail(e,'Could not load activities. Please try again.');}});
    if(background)this.eventPollSubscription=subscription;
  }
  loadMine(): void { this.stopEventPolling();this.requestPoller.stop();this.mine.set(true);this.loading=true;this.api.myEvents().pipe(finalize(()=>this.loading=false)).subscribe({next:r=>{this.events.set(r);this.startEventPolling();this.startPendingRequestPolling();},error:e=>this.fail(e,'Could not load your activities.')}); }
  showExplore():void{this.mine.set(false);this.startEventPolling();this.refresh();}
  private startPendingRequestPolling():void{this.requestPoller.start(()=>this.events(),()=>this.auth.user()?.id,requests=>this.pendingRequests.set(requests));}
  isHost(e:FitEvent): boolean { return e.organizerId===this.auth.user()?.id; } pending(id:string):Participant[]{return this.pendingRequests()[id]||[];} trackEvent(_index:number,event:FitEvent):string{return event.id;} trackParticipant(_index:number, participant:Participant):string{return participant.userId;}
  label(e:FitEvent):string{if(this.statusOf(e)==='FULL')return 'Full';if(e.currentUserStatus==='PENDING')return 'Cancel request';if(e.currentUserStatus==='CONFIRMED'||e.currentUserStatus==='WAITLISTED')return 'Leave activity';return e.joinMode==='APPROVAL'?'Request to join':'Join activity';}
  participate(e:FitEvent):void{const leave=['CONFIRMED','PENDING','WAITLISTED'].includes(e.currentUserStatus||'');this.setBusy(e.id,true);(leave?this.api.leave(e.id):this.api.join(e.id)).pipe(finalize(()=>this.setBusy(e.id,false))).subscribe({next:()=>{this.notify(leave?'You left the activity.':e.joinMode==='APPROVAL'?'Request sent to organizer.':'You joined the activity.');this.mine()?this.loadMine():this.refresh()},error:x=>this.fail(x,'Could not update participation.')});}
  respond(e:FitEvent,p:Participant,approve:boolean):void{(approve?this.api.approve(e.id,p.userId):this.api.reject(e.id,p.userId)).subscribe({next:()=>{this.notify(approve?'Request approved.':'Request declined.');this.refresh()},error:x=>this.fail(x,'Could not update request.')});}
  create():void{if(this.form.invalid||!this.locationReady())return;const v=this.form.getRawValue();const point=v.location;const routeStart=v.startLocation,routeEnd=v.endLocation;const isRoute=this.locationMode()==='route';const venue=isRoute?`${routeStart!.name} → ${routeEnd!.name}`:(point!.address||point!.name);const activityType=this.activityType(v.activity);const metrics=this.routeMetrics();const body:CreateEventRequest={title:v.title,activity:v.activity,venue,startsAt:new Date(v.startsAt).toISOString(),capacity:Number(v.capacity),joinMode:v.joinMode,description:v.description||undefined,activityType,routeType:isRoute?'ROUTE':'POINT',level:v.level||undefined,...(isRoute?{startName:routeStart!.name,startAddress:routeStart!.address,startLat:routeStart!.lat,startLng:routeStart!.lng,endName:routeEnd!.name,endAddress:routeEnd!.address,endLat:routeEnd!.lat,endLng:routeEnd!.lng,distanceKm:metrics?.distanceKm,durationMinutes:metrics?.durationMinutes}:{name:point!.name,address:point!.address,lat:point!.lat,lng:point!.lng})};this.saving=true;this.error.set('');this.api.createEvent(body).pipe(finalize(()=>this.saving=false)).subscribe({next:()=>{this.dialog.set(false);this.form.reset({activity:'Running',location:null,startLocation:null,endLocation:null,capacity:8,joinMode:'INSTANT',level:''});this.locationMode.set('point');this.routeMetrics.set(null);this.mine.set(false);this.refresh();this.notify('Activity created.')},error:e=>this.fail(e,'Could not create activity.')});}
  activityType(activity:string):string{if(activity==='Running')return'RUN';if(activity==='Walking')return'WALK';if(activity==='Cycling')return'CYCLE';if(activity==='Football')return'FOOTBALL/TURF';return activity.toUpperCase();}
  private setBusy(id:string,on:boolean):void{this.busy.update(s=>{const n=new Set(s);on?n.add(id):n.delete(id);return n});}
  private notify(s:string):void{this.toast.set(s);setTimeout(()=>this.toast.set(''),2600);}
  private fail(e:unknown,fallback:string):void{this.error.set(this.message(e,fallback));}
  private message(e:unknown,fallback:string):string{const candidate=e as {status?:number;error?:{message?:string;detail?:string;title?:string}};return candidate?.error?.message||candidate?.error?.detail||candidate?.error?.title||fallback;}
}

