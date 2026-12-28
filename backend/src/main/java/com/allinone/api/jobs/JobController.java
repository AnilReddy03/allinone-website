package com.allinone.api.jobs;

import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/jobs")
public class JobController {
    private final JobService jobs;

    public JobController(JobService jobs) {
        this.jobs = jobs;
    }

    @GetMapping
    public List<JobService.JobView> search(Principal principal, @RequestParam(required = false) String q,
                                           @RequestParam(required = false) String area,
                                           @RequestParam(required = false) String type,
                                           @RequestParam(required = false) String mode) {
        return jobs.search(principal == null ? null : principal.getName(), q, area, type, mode);
    }

    @GetMapping("/mine")
    public List<JobService.JobView> mine(Principal principal) {
        return jobs.mine(principal.getName());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public JobService.JobView create(Principal principal, @Valid @RequestBody JobService.CreateJobRequest request) {
        return jobs.create(principal.getName(), request);
    }

    @PatchMapping("/{id}")
    public JobService.JobView edit(Principal principal, @PathVariable long id,
                                  @Valid @RequestBody JobService.EditJobRequest request) {
        return jobs.edit(principal.getName(), id, request);
    }

    @GetMapping("/requests")
    public List<JobService.WorkerRequestView> myRequests(Principal principal) {
        return jobs.myRequests(principal.getName());
    }

    @PostMapping("/{id}/requests")
    @ResponseStatus(HttpStatus.CREATED)
    public JobService.ApplicationView requestJob(Principal principal, @PathVariable long id) {
        return jobs.requestJob(principal.getName(), id);
    }

    @GetMapping("/{id}/requests")
    public List<JobService.ApplicantView> applicants(Principal principal, @PathVariable long id) {
        return jobs.applicants(principal.getName(), id);
    }

    @PostMapping("/{id}/requests/{applicationId}/accept")
    public JobService.AssignmentView accept(Principal principal, @PathVariable long id, @PathVariable long applicationId,
                                             @Valid @RequestBody AcceptRequest request) {
        return jobs.accept(principal.getName(), id, applicationId, request.durationMinutes());
    }

    @PostMapping("/{id}/requests/{applicationId}/amount")
    public JobService.JobView submitAmount(Principal principal, @PathVariable long id, @PathVariable long applicationId,
                                           @Valid @RequestBody AmountRequest request) {
        return jobs.submitAmount(principal.getName(), id, applicationId, request.amount());
    }

    @PatchMapping("/{id}/requests/{applicationId}/amount")
    public JobService.JobView confirmAmount(Principal principal, @PathVariable long id, @PathVariable long applicationId) {
        return jobs.confirmAmount(principal.getName(), id, applicationId);
    }

    @PostMapping("/{id}/confirm-arrival")
    public JobService.JobView confirmArrival(Principal principal, @PathVariable long id,
                                              @Valid @RequestBody ConfirmArrivalRequest request) {
        return jobs.confirmArrival(principal.getName(), id, request.code());
    }

    @GetMapping("/{id}/requests/{applicationId}/messages")
    public List<JobService.MessageView> messages(Principal principal, @PathVariable long id, @PathVariable long applicationId) {
        return jobs.messages(principal.getName(), id, applicationId);
    }

    @PostMapping("/{id}/requests/{applicationId}/messages")
    public JobService.MessageView sendMessage(Principal principal, @PathVariable long id, @PathVariable long applicationId,
                                               @Valid @RequestBody MessageRequest request) {
        return jobs.sendMessage(principal.getName(), id, applicationId, request.text());
    }

    @PatchMapping("/{id}/status")
    public JobService.JobView changeStatus(Principal principal, @PathVariable long id, @Valid @RequestBody StatusRequest request) {
        return jobs.changeStatus(principal.getName(), id, request.status());
    }

    @PostMapping("/{id}/contact")
    public JobService.ContactView contact(Principal principal, @PathVariable long id) {
        return jobs.contact(id, principal.getName());
    }

    public record StatusRequest(@jakarta.validation.constraints.NotBlank String status) {}
    public record AcceptRequest(@jakarta.validation.constraints.Min(1) @jakarta.validation.constraints.Max(10080) int durationMinutes) {}
    public record AmountRequest(@jakarta.validation.constraints.NotNull @jakarta.validation.constraints.Positive
                                java.math.BigDecimal amount) {}
    public record ConfirmArrivalRequest(@jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 6) String code) {}
    public record MessageRequest(@jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 2000) String text) {}
}
