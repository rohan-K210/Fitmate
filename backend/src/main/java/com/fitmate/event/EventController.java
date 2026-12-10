package com.fitmate.event;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import java.util.*;
@RestController @RequestMapping("/api/events")
public class EventController {
 private final EventService service; public EventController(EventService service){this.service=service;}
 @GetMapping public List<Map<String,Object>> list(@AuthenticationPrincipal UserDetails principal){return service.list(service.userId(principal.getUsername()));}
 @PostMapping public Map<String,Object> create(@AuthenticationPrincipal UserDetails principal,@Valid @RequestBody EventService.CreateEvent req){return service.create(service.userId(principal.getUsername()),req);}
 @PostMapping("/{id}/join") public Map<String,Object> join(@PathVariable UUID id,@AuthenticationPrincipal UserDetails principal){return service.join(id,service.userId(principal.getUsername()));}
 @PostMapping("/{id}/leave") public Map<String,String> leave(@PathVariable UUID id,@AuthenticationPrincipal UserDetails principal){service.leave(id,service.userId(principal.getUsername()));return Map.of("status","LEFT");}
 @GetMapping("/{id}/requests") public List<Map<String,Object>> requests(@PathVariable UUID id,@AuthenticationPrincipal UserDetails principal){return service.requests(id,service.userId(principal.getUsername()));}
 @GetMapping("/{id}/participants") public List<Map<String,Object>> participants(@PathVariable UUID id,@AuthenticationPrincipal UserDetails principal){return service.confirmed(id,service.userId(principal.getUsername()));}
 @PostMapping("/{id}/requests/{userId}/approve") public Map<String,Object> approve(@PathVariable UUID id,@PathVariable String userId,@AuthenticationPrincipal UserDetails principal){return service.decide(id,userId,service.userId(principal.getUsername()),true);}
 @PostMapping("/{id}/requests/{userId}/reject") public Map<String,Object> reject(@PathVariable UUID id,@PathVariable String userId,@AuthenticationPrincipal UserDetails principal){return service.decide(id,userId,service.userId(principal.getUsername()),false);}
 @GetMapping("/mine") public List<Map<String,Object>> mine(@AuthenticationPrincipal UserDetails principal){return service.mine(service.userId(principal.getUsername()));}
}
