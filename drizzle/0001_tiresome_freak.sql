CREATE TABLE `report_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`receipt_hash` text NOT NULL,
	`owner_id` text,
	`input_json` text NOT NULL,
	`status` text NOT NULL,
	`report_json` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`lease_until` integer,
	`lease_token` text,
	`claimed_by` text,
	`attempts` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `report_jobs_receipt_hash_unique` ON `report_jobs` (`receipt_hash`);