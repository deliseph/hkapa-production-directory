CREATE TABLE `revisions` (
	`id` text PRIMARY KEY NOT NULL,
	`production` text NOT NULL,
	`owner` text NOT NULL,
	`revision` integer NOT NULL,
	`data` text NOT NULL
);
