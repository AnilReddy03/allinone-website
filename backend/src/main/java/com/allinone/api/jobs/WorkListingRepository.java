package com.allinone.api.jobs;

import java.time.LocalDate;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkListingRepository extends JpaRepository<WorkListing, Long> {
    List<WorkListing> findByStatusAndDueDateGreaterThanEqualOrderByCreatedAtDesc(WorkListing.Status status, LocalDate dueDate);
    List<WorkListing> findByOwnerPhoneOrderByCreatedAtDesc(String ownerPhone);
    Optional<WorkListing> findByIdAndOwnerPhone(Long id, String ownerPhone);
    List<WorkListing> findByStatusAndScheduledEndAtLessThanEqual(WorkListing.Status status, Instant now);
}
