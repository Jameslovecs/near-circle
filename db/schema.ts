import {
  sqliteTable,
  text,
  integer,
  primaryKey,
} from "drizzle-orm/sqlite-core";
export const profiles = sqliteTable("profiles", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  threshold: integer("threshold").notNull().default(60),
  created: integer("created").notNull(),
});
export const connections = sqliteTable(
  "connections",
  {
    owner: text("owner").notNull(),
    friend: text("friend").notNull(),
    circle: text("circle").notNull().default("friends"),
    last: integer("last").notNull(),
    protected: integer("protected").notNull().default(0),
    paused: integer("paused").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.owner, t.friend] })],
);
export const posts = sqliteTable("posts", {
  id: text("id").primaryKey(),
  author: text("author").notNull(),
  body: text("body").notNull(),
  audience: text("audience").notNull(),
  mood: text("mood").notNull(),
  created: integer("created").notNull(),
});
export const likes = sqliteTable(
  "likes",
  { post: text("post").notNull(), user: text("user").notNull() },
  (t) => [primaryKey({ columns: [t.post, t.user] })],
);
