
BEGIN;

ALTER TABLE messages
ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ NULL;

CREATE TABLE IF NOT EXISTS message_receipts (
    id SERIAL PRIMARY KEY,

    message_id INTEGER NOT NULL
        REFERENCES messages(id) ON DELETE CASCADE,

    user_id INTEGER NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    delivered_at TIMESTAMPTZ NULL,
    read_at TIMESTAMPTZ NULL,

    CONSTRAINT uq_message_receipt_user
        UNIQUE (message_id, user_id)
);

CREATE INDEX IF NOT EXISTS
ix_message_receipts_message_id
ON message_receipts(message_id);

CREATE INDEX IF NOT EXISTS
ix_message_receipts_user_id
ON message_receipts(user_id);

COMMIT;
