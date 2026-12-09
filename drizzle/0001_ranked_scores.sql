CREATE TABLE `ranked_players` (
	`slot` integer PRIMARY KEY NOT NULL,
	`github_id` text NOT NULL,
	`login` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ranked_players_github_id_unique` ON `ranked_players` (`github_id`);--> statement-breakpoint
CREATE TABLE `ranked_scores` (
	`user` text NOT NULL,
	`slug` text NOT NULL,
	`start` integer NOT NULL,
	`finish` integer,
	`hints` integer DEFAULT 0 NOT NULL,
	`mistakes` integer DEFAULT 0 NOT NULL,
	`points` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`user`, `slug`),
	FOREIGN KEY (`user`) REFERENCES `ranked_players`(`github_id`) ON UPDATE no action ON DELETE no action
);
