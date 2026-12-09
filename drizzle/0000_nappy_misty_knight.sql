CREATE TABLE `imports` (
	`slug` text PRIMARY KEY NOT NULL,
	`puzzle` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `players` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`avatar` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `runs` (
	`user` text NOT NULL,
	`slug` text NOT NULL,
	`repo` text NOT NULL,
	`num` integer NOT NULL,
	`title` text NOT NULL,
	`level` text NOT NULL,
	`lang` text NOT NULL,
	`start` integer NOT NULL,
	`finish` integer,
	`mistakes` integer DEFAULT 0 NOT NULL,
	`hints` integer DEFAULT 0 NOT NULL,
	`points` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`user`, `slug`)
);
