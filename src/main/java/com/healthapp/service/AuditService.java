package com.healthapp.service;

import java.time.Clock;
import java.util.Map;
import java.util.UUID;

import com.healthapp.dto.PageDto;
import com.healthapp.entity.AuditEntry;
import com.healthapp.repository.AuditEntryRepository;
import com.healthapp.util.CurrentStaff;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/** Records admin changes (who, what, before/after). Written in the caller's transaction, so a failed change logs nothing. */
@Service
@RequiredArgsConstructor
public class AuditService {

    private static final TypeReference<Map<String, Object>> MAP = new TypeReference<>() {};

    private final AuditEntryRepository entries;
    private final JsonMapper json;
    private final Clock clock;

    public record AuditDto(String id, String at, String staffId, String staffUsername, String action, String entity,
                           String entityId, Map<String, Object> before, Map<String, Object> after) {
        static AuditDto from(AuditEntry e) {
            return new AuditDto(e.getId().toString(), e.getAt().toString(), e.getStaffId() == null ? null : e.getStaffId().toString(),
                e.getStaffUsername(), e.getAction(), e.getEntity(), e.getEntityId(), e.getBefore(), e.getAfter());
        }
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void record(CurrentStaff actor, String action, String entity, String entityId, Object before, Object after) {
        entries.save(new AuditEntry(clock.instant(), actor.id(), actor.username(), action, entity, entityId, toMap(before), toMap(after)));
    }

    @Transactional(readOnly = true)
    public PageDto<AuditDto> search(String entity, String entityId, UUID staffId, int page, int size) {
        return PageDto.of(entries.search(entity, entityId, staffId, PageRequest.of(page, size)), AuditDto::from);
    }

    private Map<String, Object> toMap(Object value) {
        if (value == null) return null;
        if (value instanceof Map<?, ?> m) return json.convertValue(m, MAP);
        return json.convertValue(value, MAP);
    }
}
