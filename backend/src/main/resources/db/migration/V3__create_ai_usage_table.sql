-- Counts model tokens per calendar month, so the spending limit survives restarts.
-- It stores no prompts, answers or visitor details.
CREATE TABLE ai_usage_monthly (
    usage_month CHAR(7) NOT NULL,
    model_calls INT NOT NULL DEFAULT 0,
    tokens BIGINT NOT NULL DEFAULT 0,
    PRIMARY KEY (usage_month)
);
