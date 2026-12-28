ALTER TABLE aio_user ADD COLUMN email VARCHAR(254);
CREATE UNIQUE INDEX uq_aio_user_email ON aio_user(email);
