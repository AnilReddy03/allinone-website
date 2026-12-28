CREATE TABLE whatsapp_login_challenge (
    challenge_id VARCHAR(36) PRIMARY KEY,
    phone VARCHAR(16) NOT NULL,
    code_hash VARCHAR(64) NOT NULL,
    browser_session_hash VARCHAR(64) NOT NULL,
    state VARCHAR(16) NOT NULL,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    approved_at TIMESTAMP WITH TIME ZONE,
    completion_token_ciphertext VARCHAR(512)
);
CREATE INDEX idx_whatsapp_challenge_phone_state_expiry
    ON whatsapp_login_challenge(phone, state, expires_at);
CREATE INDEX idx_whatsapp_challenge_expiry ON whatsapp_login_challenge(expires_at);

CREATE TABLE whatsapp_webhook_event (
    message_id VARCHAR(255) PRIMARY KEY,
    received_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_whatsapp_webhook_event_received ON whatsapp_webhook_event(received_at);

CREATE TABLE whatsapp_rate_bucket (
    subject_hash VARCHAR(64) NOT NULL,
    window_start_epoch BIGINT NOT NULL,
    attempts INTEGER NOT NULL,
    PRIMARY KEY (subject_hash, window_start_epoch)
);
