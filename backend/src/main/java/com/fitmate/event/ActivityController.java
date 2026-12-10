package com.fitmate.event;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/activities")
public class ActivityController {
    @GetMapping
    public List<Map<String, String>> list() {
        return List.of("Walking", "Running", "Cycling", "Badminton", "Football", "Basketball", "Cricket", "Volleyball", "Hiking", "Yoga", "Swimming", "Other")
                .stream().map(name -> Map.of("id", name.toLowerCase(), "name", name)).toList();
    }
}
