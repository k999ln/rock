CREATE TABLE IF NOT EXISTS noah_reward_scenarios (
  owner_id TEXT PRIMARY KEY NOT NULL,
  mode TEXT CHECK (mode IS NULL OR mode IN ('reward', 'card')),
  revision INTEGER NOT NULL CHECK (revision > 0)
);
