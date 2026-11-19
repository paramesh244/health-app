package com.healthapp.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.healthapp.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;

public interface BookingRepository extends JpaRepository<Booking, UUID> {
    List<Booking> findByUserIdOrderByCreatedAtDesc(UUID userId);

    Optional<Booking> findByCodeAndUserId(String code, UUID userId);

    boolean existsByCode(String code);

    Optional<Booking> findByCode(String code);

    List<Booking> findByStatusAndCreatedAtBefore(String status, Instant before);

    List<Booking> findByStatusInAndUpdatedAtBefore(java.util.Collection<String> statuses, Instant before);

    long countByCouponCode(String couponCode);

    /** [couponCode, times used] for every coupon that has been used. */
    @Query("select b.couponCode, count(b) from Booking b where b.couponCode is not null group by b.couponCode")
    List<Object[]> couponUsage();

    /** Admin search; each row is [Booking, AppUser]. {@code q} matches the code exactly or the customer's phone/name (LIKE). */
    @Query(value = """
        select b, u from Booking b join AppUser u on u.id = b.userId left join b.emedic e
        where (:status is null or b.status = :status)
          and (:activeOnly = false or b.status not in ('report-ready', 'cancelled'))
          and (:date is null or b.slotDate = :date)
          and (:city is null or b.citySlug = :city)
          and (:mode is null or b.mode = :mode)
          and (:emedicId is null or e.id = :emedicId)
          and (:q is null or b.code = :code or u.phone like :q or lower(u.name) like :q)
        order by b.slotDate desc, b.slotStart desc, b.createdAt desc""",
        countQuery = """
        select count(b) from Booking b join AppUser u on u.id = b.userId left join b.emedic e
        where (:status is null or b.status = :status)
          and (:activeOnly = false or b.status not in ('report-ready', 'cancelled'))
          and (:date is null or b.slotDate = :date)
          and (:city is null or b.citySlug = :city)
          and (:mode is null or b.mode = :mode)
          and (:emedicId is null or e.id = :emedicId)
          and (:q is null or b.code = :code or u.phone like :q or lower(u.name) like :q)""")
    Page<Object[]> search(String status, boolean activeOnly, java.time.LocalDate date, String city, String mode, UUID emedicId,
                          String code, String q, Pageable pageable);

    /** An eMedic's bookings in the given statuses, earliest slot first. */
    @Query("select b from Booking b where b.emedic.id = :emedicId and b.status in :statuses order by b.slotDate, b.slotStart")
    List<Booking> findForEmedic(UUID emedicId, java.util.Collection<String> statuses);

    /** An eMedic's bookings on a day (any status), earliest slot first. */
    @Query("select b from Booking b where b.emedic.id = :emedicId and b.slotDate = :date order by b.slotStart")
    List<Booking> findForEmedicOn(UUID emedicId, java.time.LocalDate date);

    /** [emedicId, count] of non-cancelled bookings per eMedic on a day. */
    @Query("select b.emedic.id, count(b) from Booking b where b.slotDate = :date and b.status <> 'cancelled' and b.emedic is not null group by b.emedic.id")
    List<Object[]> emedicLoad(java.time.LocalDate date);
}
