package com.fitmate.event;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
@Entity @Table(name="events")
public class Event {
    @Id private UUID id;
    @Column(name="organizer_id", nullable=false) private String organizerId;
    @Column(nullable=false) private String title;
    @Column(nullable=false) private String activity;
    private String description;
    @Column(nullable=false) private String venue;
    @Column(name="starts_at", nullable=false) private Instant startsAt;
    @Column(nullable=false) private int capacity;
    @Column(name="join_mode", nullable=false) private String joinMode;
    @Column(name="activity_type") private String activityType;
    @Column(name="route_type") private String routeType;
    @Column(name="location_name") private String locationName;
    @Column(name="address") private String address;
    private Double lat;
    private Double lng;
    @Column(name="start_name") private String startName;
    @Column(name="start_address") private String startAddress;
    @Column(name="start_lat") private Double startLat;
    @Column(name="start_lng") private Double startLng;
    @Column(name="end_name") private String endName;
    @Column(name="end_address") private String endAddress;
    @Column(name="end_lat") private Double endLat;
    @Column(name="end_lng") private Double endLng;
    @Column(name="distance_km") private Double distanceKm;
    @Column(name="duration_minutes") private Integer durationMinutes;
    private String level;
    protected Event() {}
    public Event(String organizerId,String title,String activity,String description,String venue,Instant startsAt,int capacity,String joinMode) {
      this.id=UUID.randomUUID(); this.organizerId=organizerId; this.title=title; this.activity=activity; this.description=description; this.venue=venue; this.startsAt=startsAt; this.capacity=capacity; this.joinMode=joinMode;
    }
    public Event(String organizerId, EventService.CreateEvent req, String resolvedRouteType) {
      this(organizerId, req.title(), req.activity(), req.description(), legacyVenue(req), req.startsAt(), req.capacity(), req.joinMode().toUpperCase(java.util.Locale.ROOT));
      this.activityType = req.activityType() == null ? null : req.activityType().toUpperCase(java.util.Locale.ROOT);
      this.routeType = resolvedRouteType;
      this.locationName = req.name(); this.address = req.address(); this.lat = req.lat(); this.lng = req.lng();
      this.startName = req.startName(); this.startAddress = req.startAddress(); this.startLat = req.startLat(); this.startLng = req.startLng();
      this.endName = req.endName(); this.endAddress = req.endAddress(); this.endLat = req.endLat(); this.endLng = req.endLng();
      this.distanceKm = req.distanceKm(); this.durationMinutes = req.durationMinutes(); this.level = req.level();
    }
    private static String legacyVenue(EventService.CreateEvent req) {
      if (req.venue() != null && !req.venue().isBlank()) return req.venue();
      return req.address() != null ? req.address() : req.startAddress();
    }
    public UUID getId(){return id;} public String getOrganizerId(){return organizerId;} public String getTitle(){return title;} public String getActivity(){return activity;} public String getDescription(){return description;} public String getVenue(){return venue;} public Instant getStartsAt(){return startsAt;} public int getCapacity(){return capacity;} public String getJoinMode(){return joinMode;}
    public String getActivityType(){return activityType;} public String getRouteType(){return routeType;} public String getLocationName(){return locationName;} public String getAddress(){return address;} public Double getLat(){return lat;} public Double getLng(){return lng;}
    public String getStartName(){return startName;} public String getStartAddress(){return startAddress;} public Double getStartLat(){return startLat;} public Double getStartLng(){return startLng;} public String getEndName(){return endName;} public String getEndAddress(){return endAddress;} public Double getEndLat(){return endLat;} public Double getEndLng(){return endLng;} public Double getDistanceKm(){return distanceKm;} public Integer getDurationMinutes(){return durationMinutes;} public String getLevel(){return level;}
}
