package com.allinone.api.jobs;

import com.allinone.api.config.Crypto;
import com.allinone.api.user.UserAccount;
import com.allinone.api.user.UserAccountRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class JobService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private final WorkListingRepository listings;
    private final JobApplicationRepository applications;
    private final JobMessageRepository messages;
    private final UserAccountRepository users;
    private final Crypto crypto;
    private final String codeSecret;

    public JobService(WorkListingRepository listings, JobApplicationRepository applications,
                      JobMessageRepository messages, UserAccountRepository users, Crypto crypto,
                      @Value("${app.workflow.code-secret:${DB_PASSWORD:}}") String codeSecret) {
        this.listings = listings;
        this.applications = applications;
        this.messages = messages;
        this.users = users;
        this.crypto = crypto;
        this.codeSecret = codeSecret;
    }

    @Transactional(readOnly = true)
    public List<JobView> search(String requester, String query, String area, String workType, String workMode) {
        String normalizedQuery = normalize(query);
        String normalizedArea = normalize(area);
        String normalizedType = normalize(workType);
        String normalizedMode = normalize(workMode);
        return listings.findByStatusAndDueDateGreaterThanEqualOrderByCreatedAtDesc(WorkListing.Status.OPEN, LocalDate.now())
                .stream()
                .filter(job -> requester == null || !job.getOwnerPhone().equals(requester))
                .filter(job -> normalizedQuery.isBlank()
                        || normalize(job.getTitle() + " " + job.getDetails() + " " + job.getWorkType()).contains(normalizedQuery))
                .filter(job -> normalizedArea.isBlank() || normalize(job.getLocation()).contains(normalizedArea))
                .filter(job -> normalizedType.isBlank() || normalize(job.getWorkType()).equals(normalizedType))
                .filter(job -> normalizedMode.isBlank() || normalize(job.getWorkMode()).equals(normalizedMode))
                .map(job -> view(job, false))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<JobView> mine(String phone) {
        return listings.findByOwnerPhoneOrderByCreatedAtDesc(phone).stream().map(job -> view(job, true)).toList();
    }

    @Transactional(readOnly = true)
    public List<WorkerRequestView> myRequests(String workerPhone) {
        return applications.findByWorkerPhoneOrderByCreatedAtDesc(workerPhone).stream()
                .map(application -> {
                    WorkListing job = application.getJob();
                    boolean selected = job.getSelectedWorkerPhone() != null
                            && job.getSelectedWorkerPhone().equals(workerPhone);
                    String code = selected && job.getArrivalCodeEncrypted() != null
                            ? decryptArrivalCode(job, workerPhone) : null;
                    return new WorkerRequestView(application.getId(), job.getId(), job.getTitle(), job.getLocation(),
                            application.getStatus().name(), job.getStatus().name(),
                            selected && job.isContactConsent() ? job.getContactPhone() : null,
                            code, job.getAssignedDurationMinutes(), job.getScheduledEndAt(), job.getAmount(),
                            job.getWorkerAmount(), job.isAmountConfirmed(),
                            selected ? job.getLatitude() : null, selected ? job.getLongitude() : null,
                            job.getCompletedAt());
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ApplicantView> applicants(String ownerPhone, long jobId) {
        WorkListing job = ownedJob(jobId, ownerPhone);
        return applications.findByJobIdOrderByCreatedAtDesc(jobId).stream()
                .map(application -> {
                    UserAccount worker = users.findById(application.getWorkerPhone())
                            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker account not found"));
                    return new ApplicantView(application.getId(), worker.getFullName(), worker.getArea(),
                            worker.getWorkTypes(), application.getStatus().name(),
                            job.getSelectedWorkerPhone() != null && job.getSelectedWorkerPhone().equals(worker.getPhone()),
                            job.getWorkerAmount(), job.isAmountConfirmed());
                })
                .toList();
    }

    @Transactional
    public JobView create(String ownerPhone, CreateJobRequest request) {
        if (!users.existsById(ownerPhone))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account not found");
        String priceMode = request.priceMode().toUpperCase(Locale.ROOT);
        if (!List.of("FIXED", "PROPOSAL", "RANGE").contains(priceMode))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid pricing method");
        if (priceMode.equals("FIXED") && (request.amount() == null || request.amount().signum() <= 0))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A positive fixed price is required");
        if (priceMode.equals("RANGE") && (request.minBudget() == null || request.maxBudget() == null
                || request.minBudget().signum() <= 0 || request.maxBudget().compareTo(request.minBudget()) < 0))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A valid budget range is required");
        if (!request.contactConsent())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Contact-number consent is required");
        if (request.dueDate().isBefore(LocalDate.now()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Due date must be today or later");
        if (!List.of("ONLINE", "OFFLINE", "HYBRID").contains(request.workMode().toUpperCase(Locale.ROOT)))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid work mode");
        WorkListing job = listings.save(new WorkListing(ownerPhone, request.title().trim(), request.details(),
                request.workType(), request.workMode().toUpperCase(Locale.ROOT), request.location().trim(),
                request.latitude(), request.longitude(), priceMode, request.amount(), request.minBudget(),
                request.maxBudget(), request.dueDate(), ownerPhone, true));
        return view(job, true);
    }

    @Transactional
    public JobView edit(String ownerPhone, long id, EditJobRequest request) {
        WorkListing job = ownedJob(id, ownerPhone);
        if (job.getStatus() != WorkListing.Status.OPEN && job.getStatus() != WorkListing.Status.ASSIGNED)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only jobs not yet in progress can be edited");
        String priceMode = request.priceMode().toUpperCase(Locale.ROOT);
        validatePrice(priceMode, request.amount(), request.minBudget(), request.maxBudget());
        if (request.dueDate().isBefore(LocalDate.now()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Due date must be today or later");
        job.edit(request.title().trim(), request.details(), request.location().trim(), request.dueDate(),
                priceMode, request.amount(), request.minBudget(), request.maxBudget());
        return view(listings.save(job), true);
    }

    @Transactional
    public JobView changeStatus(String phone, long id, String rawStatus) {
        WorkListing job = ownedJob(id, phone);
        if (!"CLOSED".equalsIgnoreCase(rawStatus) || job.getStatus() != WorkListing.Status.OPEN)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only an open job can be closed");
        job.setStatus(WorkListing.Status.CLOSED);
        return view(listings.save(job), true);
    }

    @Transactional
    public ApplicationView requestJob(String workerPhone, long jobId) {
        WorkListing job = listings.findById(jobId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found"));
        if (job.getOwnerPhone().equals(workerPhone))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot request your own job");
        if (job.getStatus() != WorkListing.Status.OPEN)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This job is no longer accepting requests");
        if (applications.findByJobIdAndWorkerPhone(jobId, workerPhone).isPresent())
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already requested this job");
        JobApplication application = applications.save(new JobApplication(job, workerPhone));
        return new ApplicationView(application.getId(), job.getId(), application.getStatus().name());
    }

    @Transactional
    public AssignmentView accept(String ownerPhone, long jobId, long applicationId, int durationMinutes) {
        if (durationMinutes < 1 || durationMinutes > 10080)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Duration must be between 1 minute and 7 days");
        WorkListing job = ownedJob(jobId, ownerPhone);
        if (job.getStatus() != WorkListing.Status.OPEN)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This job already has an assigned worker");
        if (!job.isContactConsent())
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "The owner did not consent to share contact details");
        JobApplication selected = applications.findByIdAndJobId(applicationId, jobId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker request not found"));
        if (selected.getStatus() != JobApplication.Status.REQUESTED)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This worker request is no longer pending");
        if (codeSecret.isBlank())
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Set JOB_CODE_SECRET or DB_PASSWORD to enable arrival codes");

        String code = "%06d".formatted(RANDOM.nextInt(1_000_000));
        job.assign(selected.getWorkerPhone(), durationMinutes, encryptArrivalCode(job, selected.getWorkerPhone(), code));
        selected.setStatus(JobApplication.Status.ACCEPTED);
        applications.findByJobIdOrderByCreatedAtDesc(jobId).stream()
                .filter(application -> !application.getId().equals(applicationId))
                .filter(application -> application.getStatus() == JobApplication.Status.REQUESTED)
                .forEach(application -> application.setStatus(JobApplication.Status.DECLINED));
        listings.save(job);
        return new AssignmentView(job.getId(), selected.getId(), job.getStatus().name(), durationMinutes);
    }

    @Transactional
    public JobView confirmArrival(String ownerPhone, long jobId, String submittedCode) {
        WorkListing job = ownedJob(jobId, ownerPhone);
        if (job.getStatus() != WorkListing.Status.ASSIGNED || job.getSelectedWorkerPhone() == null
                || job.getArrivalCodeEncrypted() == null)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This job is not waiting for arrival confirmation");
        String expectedCode = decryptArrivalCode(job, job.getSelectedWorkerPhone());
        boolean matches = MessageDigest.isEqual(expectedCode.getBytes(StandardCharsets.UTF_8),
                (submittedCode == null ? "" : submittedCode.trim()).getBytes(StandardCharsets.UTF_8));
        if (!matches)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The confirmation code is incorrect");
        job.startWork();
        return view(listings.save(job), true);
    }

    @Transactional
    public JobView submitAmount(String workerPhone, long jobId, long applicationId, java.math.BigDecimal amount) {
        JobApplication application = authorizedApplication(workerPhone, jobId, applicationId);
        WorkListing job = application.getJob();
        if (!workerPhone.equals(job.getSelectedWorkerPhone()) || application.getStatus() != JobApplication.Status.ACCEPTED)
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the accepted worker can submit an amount");
        if (job.getStatus() != WorkListing.Status.ASSIGNED && job.getStatus() != WorkListing.Status.IN_PROGRESS)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This job is no longer accepting amount details");
        job.submitWorkerAmount(amount);
        return view(listings.save(job), false, true);
    }

    @Transactional
    public JobView confirmAmount(String ownerPhone, long jobId, long applicationId) {
        JobApplication application = authorizedApplication(ownerPhone, jobId, applicationId);
        WorkListing job = application.getJob();
        if (!job.getOwnerPhone().equals(ownerPhone))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the job owner can confirm the amount");
        if (application.getStatus() != JobApplication.Status.ACCEPTED
                || !application.getWorkerPhone().equals(job.getSelectedWorkerPhone()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The selected worker request is not accepted");
        if (job.getWorkerAmount() == null)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The worker has not submitted an amount");
        job.confirmWorkerAmount();
        return view(listings.save(job), true);
    }

    @Transactional
    public List<MessageView> messages(String requester, long jobId, long applicationId) {
        JobApplication application = authorizedApplication(requester, jobId, applicationId);
        ensureChatOpen(application.getJob());
        return messages.findByApplicationIdOrderByCreatedAtAsc(application.getId()).stream()
                .map(message -> new MessageView(message.getId(), message.getText(),
                        message.getSenderPhone().equals(requester), message.getCreatedAt()))
                .toList();
    }

    @Transactional
    public MessageView sendMessage(String sender, long jobId, long applicationId, String text) {
        JobApplication application = authorizedApplication(sender, jobId, applicationId);
        ensureChatOpen(application.getJob());
        if (application.getStatus() == JobApplication.Status.DECLINED)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This request's chat is closed");
        String cleanText = text == null ? "" : text.trim();
        if (cleanText.isBlank() || cleanText.length() > 2000)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Message must contain 1 to 2000 characters");
        JobMessage saved = messages.save(new JobMessage(application, sender, cleanText));
        return new MessageView(saved.getId(), saved.getText(), true, saved.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public ContactView contact(long id, String requester) {
        WorkListing job = listings.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found"));
        if (job.getStatus() != WorkListing.Status.ASSIGNED && job.getStatus() != WorkListing.Status.IN_PROGRESS
                || !requester.equals(job.getSelectedWorkerPhone()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "The owner's contact details are available only to the accepted worker");
        if (!job.isContactConsent())
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "The owner did not consent to share contact details");
        return new ContactView(job.getContactPhone());
    }

    @Scheduled(fixedDelayString = "${app.workflow.completion-check-ms:30000}")
    @Transactional
    public void completeExpiredJobs() {
        listings.findByStatusAndScheduledEndAtLessThanEqual(WorkListing.Status.IN_PROGRESS, Instant.now())
                .forEach(WorkListing::complete);
    }

    private JobApplication authorizedApplication(String requester, long jobId, long applicationId) {
        JobApplication application = applications.findByIdAndJobId(applicationId, jobId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker request not found"));
        WorkListing job = application.getJob();
        if (!job.getOwnerPhone().equals(requester) && !application.getWorkerPhone().equals(requester))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot access this job conversation");
        return application;
    }

    private WorkListing ownedJob(long id, String ownerPhone) {
        return listings.findByIdAndOwnerPhone(id, ownerPhone)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found"));
    }

    private void ensureChatOpen(WorkListing job) {
        if (job.getStatus() == WorkListing.Status.COMPLETED || job.getStatus() == WorkListing.Status.IN_PROGRESS) {
            Instant completedAt = job.getCompletedAt() == null ? job.getScheduledEndAt() : job.getCompletedAt();
            if (completedAt == null) completedAt = job.getCreatedAt();
            if (!Instant.now().isBefore(completedAt.plusSeconds(3600)))
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Chat closed one hour after job completion");
        }
    }

    private void validatePrice(String priceMode, java.math.BigDecimal amount,
                               java.math.BigDecimal minBudget, java.math.BigDecimal maxBudget) {
        if (!List.of("FIXED", "PROPOSAL", "RANGE").contains(priceMode))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid pricing method");
        if (priceMode.equals("FIXED") && (amount == null || amount.signum() <= 0))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A positive fixed price is required");
        if (priceMode.equals("RANGE") && (minBudget == null || maxBudget == null
                || minBudget.signum() <= 0 || maxBudget.compareTo(minBudget) < 0))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A valid budget range is required");
    }

    private JobView view(WorkListing job, boolean mine) {
        return view(job, mine, mine);
    }

    private JobView view(WorkListing job, boolean mine, boolean showAmountDetails) {
        return new JobView(job.getId(), job.getTitle(), job.getDetails(), job.getWorkType(), job.getWorkMode(),
                job.getLocation(), mine ? job.getLatitude() : null, mine ? job.getLongitude() : null,
                job.getPriceMode(), job.getAmount(),
                job.getMinBudget(), job.getMaxBudget(), job.getDueDate(), job.getStatus().name(),
                job.getCreatedAt(), mine, job.getAssignedDurationMinutes(), job.getScheduledEndAt(),
                job.getCompletedAt(), showAmountDetails ? job.getWorkerAmount() : null,
                showAmountDetails && job.isAmountConfirmed());
    }

    private String encryptArrivalCode(WorkListing job, String workerPhone, String code) {
        return crypto.encrypt(code, codeSecret + ":job-arrival:" + job.getId() + ":" + workerPhone);
    }

    private String decryptArrivalCode(WorkListing job, String workerPhone) {
        return crypto.decrypt(job.getArrivalCodeEncrypted(), codeSecret + ":job-arrival:" + job.getId() + ":" + workerPhone);
    }

    private String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }

    public record CreateJobRequest(
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 120) String title,
            @jakarta.validation.constraints.Size(max = 2000) String details,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 80) String workType,
            @jakarta.validation.constraints.NotBlank String workMode,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 200) String location,
            Double latitude, Double longitude,
            @jakarta.validation.constraints.NotBlank String priceMode,
            @jakarta.validation.constraints.Positive java.math.BigDecimal amount,
            @jakarta.validation.constraints.Positive java.math.BigDecimal minBudget,
            @jakarta.validation.constraints.Positive java.math.BigDecimal maxBudget,
            @jakarta.validation.constraints.NotNull LocalDate dueDate,
            boolean contactConsent) {}

    public record EditJobRequest(
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 120) String title,
            @jakarta.validation.constraints.Size(max = 2000) String details,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 200) String location,
            @jakarta.validation.constraints.NotNull LocalDate dueDate,
            @jakarta.validation.constraints.NotBlank String priceMode,
            @jakarta.validation.constraints.Positive java.math.BigDecimal amount,
            @jakarta.validation.constraints.Positive java.math.BigDecimal minBudget,
            @jakarta.validation.constraints.Positive java.math.BigDecimal maxBudget) {}

    public record JobView(long id, String title, String details, String type, String workMode, String area,
                          Double latitude, Double longitude, String priceMode, java.math.BigDecimal amount,
                          java.math.BigDecimal minBudget, java.math.BigDecimal maxBudget, LocalDate date,
                          String status, Instant createdAt, boolean mine, Integer assignedDurationMinutes,
                          Instant scheduledEndAt, Instant completedAt, java.math.BigDecimal workerAmount,
                          boolean amountConfirmed) {}
    public record ContactView(String phone) {}
    public record ApplicationView(long id, long jobId, String status) {}
    public record WorkerRequestView(long id, long jobId, String title, String area, String status, String jobStatus,
                                    String ownerPhone, String confirmationCode, Integer durationMinutes, Instant endsAt,
                                    java.math.BigDecimal amount, java.math.BigDecimal workerAmount,
                                    boolean amountConfirmed, Double latitude, Double longitude, Instant completedAt) {}
    public record ApplicantView(long id, String name, String area, String skills, String status, boolean selected,
                                java.math.BigDecimal workerAmount, boolean amountConfirmed) {}
    public record AssignmentView(long jobId, long applicationId, String status, int durationMinutes) {}
    public record MessageView(long id, String text, boolean mine, Instant createdAt) {}
}
