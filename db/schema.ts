import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core";
export const players = sqliteTable("players", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  avatar: integer("avatar").notNull(),
});
export const runs = sqliteTable(
  "runs",
  {
    user: text("user").notNull(),
    slug: text("slug").notNull(),
    repo: text("repo").notNull(),
    num: integer("num").notNull(),
    title: text("title").notNull(),
    level: text("level").notNull(),
    lang: text("lang").notNull(),
    start: integer("start").notNull(),
    finish: integer("finish"),
    mistakes: integer("mistakes").notNull().default(0),
    hints: integer("hints").notNull().default(0),
    points: integer("points").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.user, t.slug] })],
);
export const imports = sqliteTable("imports", {
  slug: text("slug").primaryKey(),
  puzzle: text("puzzle").notNull(),
});

// Legacy guest tables above are retained for existing installations.
export const rankedPlayers = sqliteTable("ranked_players", {
  slot: integer("slot").primaryKey(),
  githubId: text("github_id").notNull().unique(),
  login: text("login").notNull(),
});
export const rankedScores = sqliteTable("ranked_scores", {
  user: text("user").notNull().references(() => rankedPlayers.githubId),
  slug: text("slug").notNull(),
  start: integer("start").notNull(),
  finish: integer("finish"),
  hints: integer("hints").notNull().default(0),
  mistakes: integer("mistakes").notNull().default(0),
  points: integer("points").notNull().default(0),
}, t => [primaryKey({ columns: [t.user, t.slug] })]);
