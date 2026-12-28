package com.allinone.api.jobs;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {
    List<JobApplication> findByJobIdOrderByCreatedAtDesc(Long jobId);
    List<JobApplication> findByWorkerPhoneOrderByCreatedAtDesc(String workerPhone);
    Optional<JobApplication> findByJobIdAndWorkerPhone(Long jobId, String workerPhone);
    Optional<JobApplication> findByIdAndJobId(Long id, Long jobId);
}
