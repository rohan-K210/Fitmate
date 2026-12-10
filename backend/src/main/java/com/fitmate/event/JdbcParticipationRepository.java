package com.fitmate.event;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import java.util.*;
@Repository
public class JdbcParticipationRepository {
 private final JdbcTemplate jdbc; public JdbcParticipationRepository(JdbcTemplate jdbc){this.jdbc=jdbc;}
 public String state(UUID e,String u){return jdbc.query("select status from event_participants where event_id=? and user_id=?",rs->rs.next()?rs.getString(1):null,e,u);}
 public long count(UUID e,String status){return jdbc.queryForObject("select count(*) from event_participants where event_id=? and status=?",Long.class,e,status);}
 public void put(UUID e,String u,String status){jdbc.update("insert into event_participants(event_id,user_id,status) values (?,?,?) on conflict(event_id,user_id) do update set status=excluded.status, created_at=now(), updated_at=now()",e,u,status);}
 public List<Map<String,Object>> list(UUID e,String status){return jdbc.query("select p.user_id,u.display_name,p.status,p.created_at,u.gender,u.about_me,u.experience_level from event_participants p join demo_users u on u.id=p.user_id where p.event_id=? and p.status=? order by p.created_at",(rs,n)->{Map<String,Object> row=new LinkedHashMap<>();row.put("userId",rs.getString(1));row.put("displayName",rs.getString(2));row.put("status",rs.getString(3));row.put("createdAt",rs.getTimestamp(4).toInstant());row.put("gender",rs.getString(5));row.put("about",rs.getString(6));row.put("experienceLevel",rs.getString(7));return row;},e,status);}
 public List<Map<String,Object>> listPublic(UUID e,String status){return jdbc.query("select p.user_id,u.display_name,p.status,p.created_at from event_participants p join demo_users u on u.id=p.user_id where p.event_id=? and p.status=? order by p.created_at",(rs,n)->{Map<String,Object> row=new LinkedHashMap<>();row.put("userId",rs.getString(1));row.put("displayName",rs.getString(2));row.put("status",rs.getString(3));row.put("createdAt",rs.getTimestamp(4).toInstant());return row;},e,status);}
}
