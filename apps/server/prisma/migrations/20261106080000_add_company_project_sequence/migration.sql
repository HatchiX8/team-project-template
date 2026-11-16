-- Before applying, audit each environment's company issuance history.
-- 2026-11-06: the engineer confirmed the local company has never issued a project code.
-- DEFAULT 0 initializes new / verified never-issued companies only.
-- Environments with historical issuance require an audited backfill before application rollout;
-- do not derive historical progress solely from currently assigned project codes.
ALTER TABLE `companies` ADD COLUMN `last_project_sequence` BIGINT NOT NULL DEFAULT 0;
ALTER TABLE `companies` ADD CONSTRAINT `companies_last_project_sequence_nonnegative`
    CHECK (`last_project_sequence` >= 0);
