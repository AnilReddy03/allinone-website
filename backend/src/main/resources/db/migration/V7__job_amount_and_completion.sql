ALTER TABLE aio_work_listing ADD COLUMN completed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE aio_work_listing ADD COLUMN worker_amount NUMERIC(12, 2);
ALTER TABLE aio_work_listing ADD COLUMN amount_confirmed BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE aio_work_listing
SET completed_at = COALESCE(scheduled_end_at, updated_at)
WHERE status = 'COMPLETED';
