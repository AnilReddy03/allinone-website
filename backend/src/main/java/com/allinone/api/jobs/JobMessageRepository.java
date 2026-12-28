package com.allinone.api.jobs;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JobMessageRepository extends JpaRepository<JobMessage, Long> {
    List<JobMessage> findByApplicationIdOrderByCreatedAtAsc(Long applicationId);
}
