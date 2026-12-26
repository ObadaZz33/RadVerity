CREATE TABLE `market_review_rate_limits` (
	`bucket` text PRIMARY KEY NOT NULL,
	`request_count` integer DEFAULT 0 NOT NULL,
	`expires_at` integer NOT NULL
);
