CREATE TABLE `guide_requests` (
	`guide` text NOT NULL,
	`email` text NOT NULL,
	`requested_at` text NOT NULL,
	PRIMARY KEY(`guide`, `email`)
);
--> statement-breakpoint
CREATE INDEX `guide_requests_recent_idx` ON `guide_requests` (`requested_at`);