package com.healthapp.dto;

import java.util.List;
import java.util.function.Function;

import org.springframework.data.domain.Page;

/** A page of results: {@code page} is 0-based. */
public record PageDto<T>(List<T> items, int page, int size, long total, int totalPages) {

    public static <E, T> PageDto<T> of(Page<E> page, Function<E, T> map) {
        return new PageDto<>(page.getContent().stream().map(map).toList(), page.getNumber(), page.getSize(),
            page.getTotalElements(), page.getTotalPages());
    }
}
