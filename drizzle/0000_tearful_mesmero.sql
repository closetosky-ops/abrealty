CREATE TABLE `site_entries` (
	`kind` text NOT NULL,
	`slug` text NOT NULL,
	`status` text NOT NULL,
	`content` text NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`cover_key` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`published_at` text,
	PRIMARY KEY(`kind`, `slug`)
);
