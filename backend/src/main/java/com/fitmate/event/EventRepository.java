package com.fitmate.event;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
public interface EventRepository extends JpaRepository<Event,UUID> {
 @Lock(LockModeType.PESSIMISTIC_WRITE) @Query("select e from Event e where e.id=:id") Optional<Event> lockById(@Param("id") UUID id);
}
