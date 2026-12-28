package com.allinone.api.jobs;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;

@Entity
@Table(name = "aio_job_application",
        uniqueConstraints = @UniqueConstraint(name = "uq_aio_job_application_worker", columnNames = {"job_id", "worker_phone"}))
public class JobApplication {
    public enum Status { REQUESTED, ACCEPTED, DECLINED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "job_id", nullable = false)
    private WorkListing job;

    @Column(name = "worker_phone", nullable = false, length = 16)
    private String workerPhone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected JobApplication() {}

    public JobApplication(WorkListing job, String workerPhone) {
        this.job = job;
        this.workerPhone = workerPhone;
        this.status = Status.REQUESTED;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }

    public void setStatus(Status status) {
        this.status = status;
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public WorkListing getJob() { return job; }
    public String getWorkerPhone() { return workerPhone; }
    public Status getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
}
