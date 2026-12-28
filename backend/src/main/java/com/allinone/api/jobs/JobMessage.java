package com.allinone.api.jobs;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "aio_job_message")
public class JobMessage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "application_id", nullable = false)
    private JobApplication application;

    @Column(name = "sender_phone", nullable = false, length = 16)
    private String senderPhone;

    @Column(name = "message_text", nullable = false, length = 2000)
    private String text;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected JobMessage() {}

    public JobMessage(JobApplication application, String senderPhone, String text) {
        this.application = application;
        this.senderPhone = senderPhone;
        this.text = text;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getSenderPhone() { return senderPhone; }
    public String getText() { return text; }
    public Instant getCreatedAt() { return createdAt; }
}
