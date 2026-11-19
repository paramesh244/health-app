package com.healthapp.repository;

import java.util.List;

import com.healthapp.entity.CatalogItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface CatalogItemRepository extends JpaRepository<CatalogItem, String> {
    List<CatalogItem> findByActiveTrueOrderBySortOrder();

    boolean existsByKindAndSlugAndIdNot(String kind, String slug, String id);

    @Query("""
        select i from CatalogItem i
        where (:kind is null or i.kind = :kind) and (:active is null or i.active = :active)
          and (:q is null or lower(i.name) like :q or i.slug like :q)
        order by i.kind desc, i.sortOrder, i.name""")
    Page<CatalogItem> search(String kind, Boolean active, String q, Pageable pageable);

    @Query("select count(l) from BookingLine l where l.itemId = :itemId")
    long timesBooked(String itemId);
}
