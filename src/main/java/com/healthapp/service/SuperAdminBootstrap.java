package com.healthapp.service;

import com.healthapp.config.AppProperties;
import com.healthapp.entity.StaffAccount;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.repository.StaffAccountRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/**
 * Creates the first SUPER_ADMIN from SUPER_ADMIN_USERNAME / SUPER_ADMIN_PASSWORD when there is no active one.
 * Does nothing once a super admin exists, so the variables can (and should) be removed after the first login.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class SuperAdminBootstrap implements ApplicationRunner {

    private final StaffAccountRepository accounts;
    private final StaffAccountService service;
    private final AppProperties props;

    @Override
    public void run(ApplicationArguments args) {
        if (accounts.countByRoleAndActiveTrue(StaffAccount.SUPER_ADMIN) > 0) return;
        AppProperties.Staff staff = props.staff();
        if (!staff.hasBootstrap()) {
            log.warn("No active super admin. Set SUPER_ADMIN_USERNAME and SUPER_ADMIN_PASSWORD and restart to create one.");
            return;
        }
        StaffAccount a;
        try {
            a = service.create(staff.bootstrapUsername(), "Super admin", StaffAccount.SUPER_ADMIN, null, staff.bootstrapPassword(), false);
        } catch (BusinessRuleException e) {
            log.error("Could not create the super admin from SUPER_ADMIN_USERNAME/PASSWORD: {}", e.getMessage());
            return;
        }
        log.info("Created super admin '{}' from SUPER_ADMIN_USERNAME. Remove SUPER_ADMIN_* from the environment now.", a.getUsername());
    }
}
