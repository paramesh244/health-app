package com.healthapp.service;

import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import com.healthapp.dto.AccountDtos.PatientDto;
import com.healthapp.dto.AccountDtos.PatientRequest;
import com.healthapp.dto.AccountDtos.Saved;
import com.healthapp.entity.Patient;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.exception.NotFoundException;
import com.healthapp.repository.PatientRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PatientService {

    static final int MAX_MEMBERS = 20;

    private final PatientRepository patients;
    private final Clock clock;

    /** The user's members, "Self" first, then in the order they were added. */
    @Transactional(readOnly = true)
    public List<PatientDto> list(UUID userId) {
        return patients.findByUserIdOrderByCreatedAt(userId).stream()
            .sorted(Comparator.comparing((Patient p) -> !p.isSelf())) // stable: keeps creation order otherwise
            .map(PatientDto::from)
            .toList();
    }

    /** The user's members with these ids, in the order given; throws 422 if any isn't theirs. */
    @Transactional(readOnly = true)
    public List<PatientDto> findOwned(UUID userId, List<UUID> ids) {
        java.util.Map<UUID, Patient> owned = patients.findAllById(ids).stream()
            .filter(p -> p.getUserId().equals(userId))
            .collect(java.util.stream.Collectors.toMap(Patient::getId, p -> p));
        if (owned.size() != new java.util.HashSet<>(ids).size()) {
            throw BusinessRuleException.unprocessable("One of the selected people is no longer in your family list.");
        }
        return ids.stream().distinct().map(owned::get).map(PatientDto::from).toList();
    }

    /** Creates the member with this id, or updates it if the user already owns it. */
    @Transactional
    public Saved<PatientDto> upsert(UUID userId, UUID id, PatientRequest req) {
        Instant now = clock.instant();
        Patient p = patients.findById(id).orElse(null);
        if (p != null && !p.getUserId().equals(userId)) throw NotFoundException.of("Family member", id);
        boolean created = p == null;
        if (created && patients.countByUserId(userId) >= MAX_MEMBERS) {
            throw BusinessRuleException.unprocessable("You can save up to " + MAX_MEMBERS + " family members.");
        }
        if (Patient.SELF.equals(req.relation()) && patients.existsByUserIdAndRelationAndIdNot(userId, Patient.SELF, id)) {
            throw BusinessRuleException.conflict("You already have a member saved as Self.");
        }
        if (created) p = new Patient(id, userId, now);
        p.setName(req.name().trim());
        p.setAge(req.age());
        p.setGender(req.gender());
        p.setRelation(req.relation());
        p.setUpdatedAt(now);
        return new Saved<>(PatientDto.from(patients.save(p)), created);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        Patient p = patients.findById(id).filter(x -> x.getUserId().equals(userId))
            .orElseThrow(() -> NotFoundException.of("Family member", id));
        if (p.isSelf()) throw BusinessRuleException.conflict("Your own profile (Self) can't be removed.");
        patients.delete(p);
    }
}
