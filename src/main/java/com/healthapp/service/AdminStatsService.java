package com.healthapp.service;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import com.healthapp.config.AppProperties;
import com.healthapp.dto.StaffBookingDtos.Day;
import com.healthapp.dto.StaffBookingDtos.StatusCount;
import com.healthapp.dto.StaffBookingDtos.Stats;
import com.healthapp.dto.StaffBookingDtos.Today;
import com.healthapp.dto.StaffBookingDtos.TopItem;
import com.healthapp.dto.StaffBookingDtos.Window;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** ADMIN dashboard numbers. "Today" and the per-day buckets use the slot time zone (app.slots.zone). */
@Service
public class AdminStatsService {

    private final NamedParameterJdbcTemplate db;
    private final SlotService slots;
    private final ZoneId zone;

    AdminStatsService(NamedParameterJdbcTemplate db, SlotService slots, AppProperties props) {
        this.db = db;
        this.slots = slots;
        this.zone = props.slots().zone();
    }

    @Transactional(readOnly = true)
    public Stats stats(int days) {
        LocalDate today = slots.now().toLocalDate();
        LocalDate first = today.minusDays(days - 1L);
        MapSqlParameterSource p = new MapSqlParameterSource()
            .addValue("today", today)
            .addValue("dayStart", Timestamp.from(today.atStartOfDay(zone).toInstant()))
            .addValue("dayEnd", Timestamp.from(today.plusDays(1).atStartOfDay(zone).toInstant()))
            .addValue("from", Timestamp.from(first.atStartOfDay(zone).toInstant()))
            .addValue("zone", zone.getId());

        Today t = db.queryForObject("""
            SELECT (SELECT count(*) FROM booking WHERE created_at >= :dayStart AND created_at < :dayEnd)                AS booked,
                   (SELECT count(*) FROM booking WHERE slot_date = :today AND status <> 'cancelled')                   AS collections,
                   (SELECT count(*) FROM booking WHERE status = 'booked')                                              AS unassigned,
                   (SELECT count(*) FROM booking WHERE status IN ('collected', 'processing'))                          AS awaiting""",
            p, (rs, i) -> new Today(rs.getLong("booked"), rs.getLong("collections"), rs.getLong("unassigned"), rs.getLong("awaiting")));

        Window w = db.queryForObject("""
            SELECT count(*)                                                              AS bookings,
                   coalesce(sum(total) FILTER (WHERE status <> 'cancelled'), 0)          AS revenue,
                   coalesce(sum(total) FILTER (WHERE status <> 'cancelled' AND paid), 0) AS paid,
                   count(*) FILTER (WHERE status = 'cancelled')                          AS cancelled
            FROM booking WHERE created_at >= :from""",
            p, (rs, i) -> new Window(rs.getLong("bookings"), rs.getBigDecimal("revenue"), rs.getBigDecimal("paid"), rs.getLong("cancelled")));

        List<StatusCount> active = db.query("""
            SELECT status, count(*) AS n FROM booking WHERE status NOT IN ('report-ready', 'cancelled')
            GROUP BY status ORDER BY array_position(ARRAY['booked','assigned','en-route','collected','processing'], status::text)""",
            p, (rs, i) -> new StatusCount(rs.getString("status"), rs.getLong("n")));

        List<TopItem> top = db.query("""
            SELECT l.item_id, max(l.name) AS name, count(*) AS n, sum(l.price * cardinality(l.patient_ids)) AS revenue
            FROM booking_line l JOIN booking b ON b.id = l.booking_id
            WHERE b.created_at >= :from AND b.status <> 'cancelled'
            GROUP BY l.item_id ORDER BY n DESC, revenue DESC LIMIT 5""",
            p, (rs, i) -> new TopItem(rs.getString("item_id"), rs.getString("name"), rs.getLong("n"), rs.getBigDecimal("revenue")));

        Map<LocalDate, Day> byDay = new HashMap<>();
        db.query("""
            SELECT (created_at AT TIME ZONE :zone)::date AS day, count(*) AS n,
                   coalesce(sum(total) FILTER (WHERE status <> 'cancelled'), 0) AS revenue
            FROM booking WHERE created_at >= :from GROUP BY 1""",
            p, rs -> {
                LocalDate d = rs.getObject("day", LocalDate.class);
                byDay.put(d, new Day(d.toString(), rs.getLong("n"), rs.getBigDecimal("revenue")));
            });
        List<Day> series = first.datesUntil(today.plusDays(1))
            .map(d -> byDay.getOrDefault(d, new Day(d.toString(), 0, BigDecimal.ZERO))).toList();

        return new Stats(today.toString(), days, t, w, active, top, series);
    }
}
