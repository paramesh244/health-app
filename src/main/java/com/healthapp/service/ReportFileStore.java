package com.healthapp.service;

import org.springframework.core.io.Resource;

/**
 * Where report PDFs live. {@link LocalReportFileStore} keeps them on disk; an S3 implementation can replace it
 * in Phase 8 without touching the rest. Keys are relative paths such as {@code BK7Q2M4X/RP4K9T2M-x8k2.pdf}.
 */
public interface ReportFileStore {

    void put(String key, byte[] content);

    /** The stored file; throws {@link com.healthapp.exception.NotFoundException} when it is missing. */
    Resource get(String key);

    void delete(String key);
}
