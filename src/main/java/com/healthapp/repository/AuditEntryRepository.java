package com.healthapp.repository;

import java.util.UUID;

import com.healthapp.entity.AuditEntry;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface AuditEntryRepository extends JpaRepository<AuditEntry, UUID> {

    @Query("""
        select a from AuditEntry a
        where (:entity is null or a.entity = :entity) and (:entityId is null or a.entityId = :entityId)
          and (:staffId is null or a.staffId = :staffId)
        order by a.at desc""")
    Page<AuditEntry> search(String entity, String entityId, UUID staffId, Pageable pageable);
}
