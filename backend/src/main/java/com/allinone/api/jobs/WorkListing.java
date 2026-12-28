package com.allinone.api.jobs;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Objects;

@Entity
@Table(name = "aio_work_listing")
public class WorkListing {
    public enum Status { OPEN, ASSIGNED, IN_PROGRESS, COMPLETED, CLOSED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "owner_phone", nullable = false, length = 16)
    private String ownerPhone;
    @Column(nullable = false, length = 120)
    private String title;
    @Column(nullable = false, length = 2000)
    private String details;
    @Column(name = "work_type", nullable = false, length = 80)
    private String workType;
    @Column(name = "work_mode", nullable = false, length = 16)
    private String workMode;
    @Column(nullable = false, length = 200)
    private String location;
    private Double latitude;
    private Double longitude;
    @Column(name = "price_mode", nullable = false, length = 16)
    private String priceMode;
    @Column(precision = 12, scale = 2)
    private BigDecimal amount;
    @Column(name = "min_budget", precision = 12, scale = 2)
    private BigDecimal minBudget;
    @Column(name = "max_budget", precision = 12, scale = 2)
    private BigDecimal maxBudget;
    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;
    @Column(name = "contact_phone", nullable = false, length = 16)
    private String contactPhone;
    @Column(name = "contact_consent", nullable = false)
    private boolean contactConsent;
    @Column(name = "selected_worker_phone", length = 16)
    private String selectedWorkerPhone;
    @Column(name = "assigned_duration_minutes")
    private Integer assignedDurationMinutes;
    @Column(name = "scheduled_end_at")
    private Instant scheduledEndAt;
    @Column(name = "completed_at")
    private Instant completedAt;
    @Column(name = "worker_amount", precision = 12, scale = 2)
    private BigDecimal workerAmount;
    @Column(name = "amount_confirmed", nullable = false)
    private boolean amountConfirmed;
    @Column(name = "arrival_code_encrypted", length = 128)
    private String arrivalCodeEncrypted;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
    @Version
    private long version;

    protected WorkListing() {}

    public WorkListing(String ownerPhone, String title, String details, String workType, String workMode,
                       String location, Double latitude, Double longitude, String priceMode,
                       BigDecimal amount, BigDecimal minBudget, BigDecimal maxBudget, LocalDate dueDate,
                       String contactPhone, boolean contactConsent) {
        this.ownerPhone = ownerPhone;
        this.title = title;
        this.details = details == null ? "" : details;
        this.workType = workType;
        this.workMode = workMode;
        this.location = location;
        this.latitude = latitude;
        this.longitude = longitude;
        this.priceMode = priceMode;
        this.amount = amount;
        this.minBudget = minBudget;
        this.maxBudget = maxBudget;
        this.dueDate = dueDate;
        this.contactPhone = contactPhone;
        this.contactConsent = contactConsent;
        this.status = Status.OPEN;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }

    public void setStatus(Status status) { this.status = status; this.updatedAt = Instant.now(); }
    public void assign(String workerPhone, int durationMinutes, String encryptedCode) {
        this.selectedWorkerPhone = workerPhone;
        this.assignedDurationMinutes = durationMinutes;
        this.scheduledEndAt = null;
        this.arrivalCodeEncrypted = encryptedCode;
        this.status = Status.ASSIGNED;
        this.updatedAt = Instant.now();
    }
    public void startWork() {
        this.status = Status.IN_PROGRESS;
        this.scheduledEndAt = Instant.now().plusSeconds(assignedDurationMinutes * 60L);
        this.arrivalCodeEncrypted = null;
        this.updatedAt = Instant.now();
    }
    public void edit(String title, String details, String location, LocalDate dueDate,
                     String priceMode, BigDecimal amount, BigDecimal minBudget, BigDecimal maxBudget) {
        if (!this.priceMode.equals(priceMode) || !Objects.equals(this.amount, amount)
                || !Objects.equals(this.minBudget, minBudget) || !Objects.equals(this.maxBudget, maxBudget)) {
            this.workerAmount = null;
            this.amountConfirmed = false;
        }
        this.title = title;
        this.details = details == null ? "" : details;
        this.location = location;
        this.dueDate = dueDate;
        this.priceMode = priceMode;
        this.amount = amount;
        this.minBudget = minBudget;
        this.maxBudget = maxBudget;
        this.updatedAt = Instant.now();
    }
    public void submitWorkerAmount(BigDecimal amount) {
        this.workerAmount = amount;
        this.amountConfirmed = false;
        this.updatedAt = Instant.now();
    }
    public void confirmWorkerAmount() {
        this.amount = this.workerAmount;
        this.priceMode = "FIXED";
        this.minBudget = null;
        this.maxBudget = null;
        this.amountConfirmed = true;
        this.updatedAt = Instant.now();
    }
    public void complete() {
        if (this.status != Status.IN_PROGRESS) return;
        this.status = Status.COMPLETED;
        this.completedAt = this.scheduledEndAt == null ? Instant.now() : this.scheduledEndAt;
        this.updatedAt = Instant.now();
    }
    public Long getId() { return id; }
    public String getOwnerPhone() { return ownerPhone; }
    public String getTitle() { return title; }
    public String getDetails() { return details; }
    public String getWorkType() { return workType; }
    public String getWorkMode() { return workMode; }
    public String getLocation() { return location; }
    public Double getLatitude() { return latitude; }
    public Double getLongitude() { return longitude; }
    public String getPriceMode() { return priceMode; }
    public BigDecimal getAmount() { return amount; }
    public BigDecimal getMinBudget() { return minBudget; }
    public BigDecimal getMaxBudget() { return maxBudget; }
    public LocalDate getDueDate() { return dueDate; }
    public String getContactPhone() { return contactPhone; }
    public boolean isContactConsent() { return contactConsent; }
    public String getSelectedWorkerPhone() { return selectedWorkerPhone; }
    public Integer getAssignedDurationMinutes() { return assignedDurationMinutes; }
    public Instant getScheduledEndAt() { return scheduledEndAt; }
    public Instant getCompletedAt() { return completedAt; }
    public BigDecimal getWorkerAmount() { return workerAmount; }
    public boolean isAmountConfirmed() { return amountConfirmed; }
    public String getArrivalCodeEncrypted() { return arrivalCodeEncrypted; }
    public Status getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
}
