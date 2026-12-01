import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import { canSeePost } from "../../../lib/policy";
export const dynamic = "force-dynamic";
const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
function db() {
  if (!env.DB) throw new Error("Database unavailable");
  return env.DB;
}
async function profile(id: string) {
  return db()
    .prepare("SELECT * FROM profiles WHERE id=?")
    .bind(id)
    .first<any>();
}
async function visible(post: any, viewer: string) {
  const p = await profile(post.author);
  const c = await db()
    .prepare("SELECT * FROM connections WHERE owner=? AND friend=?")
    .bind(post.author, viewer)
    .first<any>();
  return !!p && canSeePost(post, viewer, c, p.threshold);
}
async function state(id: string) {
  const me = await profile(id);
  if (!me) return { me: null, connections: [], posts: [] };
  const contacts = await db()
    .prepare(
      "SELECT c.*,p.name FROM connections c JOIN profiles p ON p.id=c.friend WHERE c.owner=? ORDER BY p.name",
    )
    .bind(id)
    .all();
  const rows = await db()
    .prepare(
      `SELECT p.*,a.name,a.threshold,c.last,c.protected,c.paused,c.circle,
 (SELECT COUNT(*) FROM likes l WHERE l.post=p.id) AS likes,
 EXISTS(SELECT 1 FROM likes l WHERE l.post=p.id AND l.user=?) AS liked
 FROM posts p JOIN profiles a ON a.id=p.author LEFT JOIN connections c ON c.owner=p.author AND c.friend=?
 WHERE p.author=? OR (c.friend IS NOT NULL AND c.paused=0 AND (c.protected=1 OR c.last>=?-a.threshold*86400000) AND (p.audience='friends' OR p.audience=c.circle))
 ORDER BY p.created DESC LIMIT 100`,
    )
    .bind(id, id, id, Date.now())
    .all();
  return {
    me,
    connections: contacts.results,
    posts: rows.results.map((p: any) => ({
      id: p.id,
      author: p.author,
      name: p.name,
      body: p.body,
      audience: p.audience,
      mood: p.mood,
      created: p.created,
      likes: p.likes,
      liked: !!p.liked,
    })),
  };
}
export async function GET() {
  try {
    const u = await getChatGPTUser();
    if (!u) return json({ error: "Sign in to access your account." }, 401);
    return json(await state(u.userId));
  } catch {
    return json({ error: "Unable to load your space. Please try again." }, 503);
  }
}
export async function POST(request: Request) {
  try {
    if (!request.headers.get("content-type")?.includes("application/json"))
      return json({ error: "Use JSON for this request." }, 415);
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin)
      return json({ error: "Invalid request origin." }, 403);
    const u = await getChatGPTUser();
    if (!u) return json({ error: "Sign in to save changes." }, 401);
    if (Number(request.headers.get("content-length") || 0) > 20000)
      return json({ error: "Request too large." }, 413);
    const raw = await request.text();
    if (raw.length > 20000) return json({ error: "Request too large." }, 413);
    let data: any;
    try {
      data = JSON.parse(raw);
    } catch {
      return json({ error: "Invalid request." }, 400);
    }
    const id = u.userId,
      now = Date.now(),
      action = data.action;
    let me = await profile(id);
    if (action === "profile") {
      const name = typeof data.name === "string" ? data.name.trim() : "";
      if (!name || name.length > 60)
        return json({ error: "Use a name between 1 and 60 characters." }, 400);
      if (!me)
        await db()
          .prepare(
            "INSERT INTO profiles(id,name,code,threshold,created) VALUES(?,?,?,?,?)",
          )
          .bind(id, name, crypto.randomUUID().replaceAll("-", ""), 60, now)
          .run();
      else
        await db()
          .prepare("UPDATE profiles SET name=? WHERE id=?")
          .bind(name, id)
          .run();
    } else {
      if (!me) return json({ error: "Create your profile first." }, 400);
      if (action === "connect") {
        const code = typeof data.code === "string" ? data.code.trim() : "";
        const friend = await db()
          .prepare("SELECT id FROM profiles WHERE code=?")
          .bind(code)
          .first<any>();
        if (!friend)
          return json(
            { error: "Invite not found. Check the link with your friend." },
            404,
          );
        if (friend.id === id)
          return json(
            { error: "This is your own invite. Share it with a friend." },
            400,
          );
        await db().batch([
          db()
            .prepare(
              "INSERT OR IGNORE INTO connections(owner,friend,circle,last,protected,paused) VALUES(?,?,?,?,0,0)",
            )
            .bind(id, friend.id, "friends", now),
          db()
            .prepare(
              "INSERT OR IGNORE INTO connections(owner,friend,circle,last,protected,paused) VALUES(?,?,?,?,0,0)",
            )
            .bind(friend.id, id, "friends", now),
        ]);
      } else if (action === "connection") {
        if (
          !["friends", "inner", "work"].includes(data.circle) ||
          ![0, 1].includes(data.protected) ||
          ![0, 1].includes(data.paused)
        )
          return json({ error: "Invalid relationship settings." }, 400);
        await db()
          .prepare(
            "UPDATE connections SET circle=?,protected=?,paused=? WHERE owner=? AND friend=?",
          )
          .bind(
            data.circle,
            data.protected,
            data.paused,
            id,
            String(data.friend),
          )
          .run();
      } else if (action === "touch") {
        await db()
          .prepare("UPDATE connections SET last=? WHERE owner=? AND friend=?")
          .bind(now, id, String(data.friend))
          .run();
      } else if (action === "disconnect") {
        await db().batch([
          db()
            .prepare("DELETE FROM connections WHERE owner=? AND friend=?")
            .bind(id, String(data.friend)),
          db()
            .prepare("DELETE FROM connections WHERE owner=? AND friend=?")
            .bind(String(data.friend), id),
        ]);
      } else if (action === "settings") {
        if (![30, 60, 90, 180].includes(data.threshold))
          return json({ error: "Choose a supported quiet period." }, 400);
        await db()
          .prepare("UPDATE profiles SET threshold=? WHERE id=?")
          .bind(data.threshold, id)
          .run();
      } else if (action === "rotate") {
        await db()
          .prepare("UPDATE profiles SET code=? WHERE id=?")
          .bind(crypto.randomUUID().replaceAll("-", ""), id)
          .run();
      } else if (action === "post") {
        const body = typeof data.body === "string" ? data.body.trim() : "";
        if (
          !body ||
          body.length > 2000 ||
          !["friends", "inner", "work"].includes(data.audience) ||
          !["sage", "rose", "sky", "plain"].includes(data.mood)
        )
          return json(
            { error: "Write 1–2,000 characters and choose an audience." },
            400,
          );
        const count = await db()
          .prepare(
            "SELECT COUNT(*) AS n FROM posts WHERE author=? AND created>?",
          )
          .bind(id, now - 3600000)
          .first<any>();
        if (count.n >= 30)
          return json(
            {
              error:
                "You can share up to 30 moments per hour. Try again later.",
            },
            429,
          );
        await db()
          .prepare(
            "INSERT INTO posts(id,author,body,audience,mood,created) VALUES(?,?,?,?,?,?)",
          )
          .bind(crypto.randomUUID(), id, body, data.audience, data.mood, now)
          .run();
      } else if (action === "delete") {
        const p = await db()
          .prepare("SELECT * FROM posts WHERE id=? AND author=?")
          .bind(String(data.id), id)
          .first();
        if (!p) return json({ error: "Moment not found." }, 404);
        await db().batch([
          db().prepare("DELETE FROM likes WHERE post=?").bind(String(data.id)),
          db()
            .prepare("DELETE FROM posts WHERE id=? AND author=?")
            .bind(String(data.id), id),
        ]);
      } else if (action === "like") {
        const p = await db()
          .prepare("SELECT * FROM posts WHERE id=?")
          .bind(String(data.id))
          .first<any>();
        if (!p || !(await visible(p, id)))
          return json(
            { error: "This moment is no longer available to you." },
            404,
          );
        const liked = await db()
          .prepare("SELECT 1 FROM likes WHERE post=? AND user=?")
          .bind(p.id, id)
          .first();
        if (liked)
          await db()
            .prepare("DELETE FROM likes WHERE post=? AND user=?")
            .bind(p.id, id)
            .run();
        else
          await db().batch([
            db()
              .prepare("INSERT INTO likes(post,user) VALUES(?,?)")
              .bind(p.id, id),
            db()
              .prepare(
                "UPDATE connections SET last=? WHERE (owner=? AND friend=?) OR (owner=? AND friend=?)",
              )
              .bind(now, id, p.author, p.author, id),
          ]);
      } else if (action === "erase") {
        await db().batch([
          db()
            .prepare(
              "DELETE FROM likes WHERE user=? OR post IN (SELECT id FROM posts WHERE author=?)",
            )
            .bind(id, id),
          db().prepare("DELETE FROM posts WHERE author=?").bind(id),
          db()
            .prepare("DELETE FROM connections WHERE owner=? OR friend=?")
            .bind(id, id),
          db().prepare("DELETE FROM profiles WHERE id=?").bind(id),
        ]);
      } else return json({ error: "Unknown action." }, 400);
    }
    return json(await state(id));
  } catch {
    return json({ error: "Could not save the change. Please try again." }, 500);
  }
}
