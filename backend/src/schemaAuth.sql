-- HerbSafe accounts and saved history.
--
-- Deliberately kept OUT of schema.sql. That file drops and recreates the herb
-- knowledge base every time `db:rebuild` runs; user accounts and their saved
-- history must survive a dataset reload, so everything here is additive and
-- idempotent (CREATE ... IF NOT EXISTS) and is applied by `npm run db:auth`.

CREATE TABLE IF NOT EXISTS app_user (
    user_id       BIGSERIAL PRIMARY KEY,
    email         VARCHAR(255) NOT NULL,
    -- Stored as scrypt: "scrypt$N$r$p$salt$hash" (see src/auth.js).
    password_hash TEXT NOT NULL,
    display_name  VARCHAR(80),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Case-insensitive uniqueness: Ama@x.com and ama@x.com are the same person.
CREATE UNIQUE INDEX IF NOT EXISTS idx_app_user_email_lower ON app_user (LOWER(email));

-- A chat thread. `title` is derived from the first user message.
CREATE TABLE IF NOT EXISTS conversation (
    conversation_id BIGSERIAL PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES app_user(user_id) ON DELETE CASCADE,
    title           VARCHAR(120) NOT NULL DEFAULT 'New chat',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversation_user ON conversation (user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS message (
    message_id      BIGSERIAL PRIMARY KEY,
    conversation_id BIGINT NOT NULL REFERENCES conversation(conversation_id) ON DELETE CASCADE,
    role            VARCHAR(12) NOT NULL CHECK (role IN ('user', 'assistant')),
    content         TEXT NOT NULL,
    -- The verified rule-engine result rendered alongside an assistant reply,
    -- stored so a reloaded conversation shows the same cards it did live.
    result          JSONB,
    suggestions     JSONB,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_message_conversation ON message (conversation_id, created_at);

-- Interaction checks run from the search page.
CREATE TABLE IF NOT EXISTS check_history (
    check_id    BIGSERIAL PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES app_user(user_id) ON DELETE CASCADE,
    herb_id     VARCHAR(10),
    drug_id     VARCHAR(10),
    herb_name   VARCHAR(100) NOT NULL,
    drug_name   VARCHAR(100) NOT NULL,
    status      VARCHAR(30) NOT NULL,
    severity_id VARCHAR(10),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_check_history_user ON check_history (user_id, created_at DESC);
