CREATE TABLE `productions` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`share` text,
	`data` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `productions_share_unique` ON `productions` (`share`);