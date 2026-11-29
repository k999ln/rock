-- Optional owner feedback for independently verified Eve participant jobs.
CREATE TABLE IF NOT EXISTS noah_compute_review_jobs (
  job_id TEXT PRIMARY KEY NOT NULL REFERENCES noah_compute_jobs(id) ON DELETE CASCADE,
  owner_scope TEXT NOT NULL,
  environment TEXT NOT NULL,
  task_kind TEXT NOT NULL,
  agent_version TEXT NOT NULL,
  period_end INTEGER NOT NULL,
  provider_subscription TEXT,
  mode TEXT NOT NULL CHECK(mode IN ('normal','strict','sample')),
  request_confirmation INTEGER NOT NULL CHECK(request_confirmation IN (0,1)),
  revision INTEGER NOT NULL DEFAULT 0,
  last_operation TEXT,
  forgotten INTEGER NOT NULL DEFAULT 0 CHECK(forgotten IN (0,1)),
  needs_revision INTEGER NOT NULL DEFAULT 0 CHECK(needs_revision IN (0,1)),
  quota_released INTEGER NOT NULL DEFAULT 0 CHECK(quota_released IN (0,1))
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS noah_compute_review_group ON noah_compute_review_jobs(owner_scope,environment,task_kind,agent_version);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS noah_compute_review_events (
  operation_id TEXT PRIMARY KEY NOT NULL,
  job_id TEXT NOT NULL REFERENCES noah_compute_review_jobs(job_id) ON DELETE CASCADE,
  prior_operation TEXT,
  decision TEXT NOT NULL CHECK(decision IN ('use','edit','reject')),
  reason TEXT CHECK(reason IN ('format','content','missing','other')),
  edited_hash TEXT,
  output_hash TEXT NOT NULL,
  require_numbers INTEGER NOT NULL CHECK(require_numbers IN (0,1)),
  recorded_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS noah_compute_review_history ON noah_compute_review_events(job_id,recorded_at);

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS noah_compute_review_quota_adjustments (
  operation_id TEXT PRIMARY KEY NOT NULL,
  job_id TEXT NOT NULL REFERENCES noah_compute_review_jobs(job_id) ON DELETE CASCADE,
  contract_attempt TEXT NOT NULL,
  provider_subscription TEXT NOT NULL,
  delta INTEGER NOT NULL CHECK(delta IN (-1,1)),
  recorded_at INTEGER NOT NULL,
  period_start INTEGER
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS noah_compute_review_quota_period ON noah_compute_review_quota_adjustments(contract_attempt,provider_subscription,period_start);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS noah_compute_review_quota_source ON noah_compute_review_quota_adjustments(job_id);

--> statement-breakpoint
-- Verified subscription renewals attach each pending unit to the first observed matching open period.
CREATE TRIGGER IF NOT EXISTS noah_compute_review_quota_renewal
AFTER UPDATE OF period_start,period_end,status,closed,subscription_id,checked_at ON noah_compute_subscriptions
WHEN NEW.closed=0 AND NEW.status IN ('active','ending') AND NEW.checked_at>=NEW.period_start AND NEW.checked_at<NEW.period_end
BEGIN
  UPDATE noah_compute_review_quota_adjustments SET period_start=NEW.period_start
  WHERE period_start IS NULL AND contract_attempt=NEW.attempt AND provider_subscription=NEW.subscription_id
    AND recorded_at<NEW.period_end AND EXISTS (SELECT 1 FROM noah_compute_review_jobs b
    WHERE b.job_id=noah_compute_review_quota_adjustments.job_id AND b.owner_scope=NEW.owner_scope AND b.period_end<=NEW.period_start
    AND b.environment=json_array(NEW.mode,NEW.stripe_account));
END;
