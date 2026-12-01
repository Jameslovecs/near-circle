import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
const base = process.env.NEAR_TEST_URL || "http://127.0.0.1:5193";
if (!["localhost", "127.0.0.1"].includes(new URL(base).hostname))
  throw new Error(
    "This test only operates on a local disposable development database.",
  );
const cookie = "__sites_local_auth=1";
async function req(data, auth = true, origin = base) {
  const r = await fetch(base + "/api/data", {
    method: data ? "POST" : "GET",
    headers: {
      ...(auth ? { cookie } : {}),
      ...(data ? { "Content-Type": "application/json", Origin: origin } : {}),
    },
    ...(data ? { body: JSON.stringify(data) } : {}),
  });
  const text = await r.text();
  let result;
  try {
    result = JSON.parse(text);
  } catch {
    result = { error: text };
  }
  return { status: r.status, data: result };
}
function sql(command) {
  execFileSync(
    process.execPath,
    [
      "--import",
      "./scripts/sites-env.mjs",
      "./node_modules/wrangler/bin/wrangler.js",
      "d1",
      "execute",
      "DB",
      "--local",
      "--config",
      "dist/server/wrangler.json",
      "--persist-to",
      ".wrangler/state",
      "--command",
      command,
    ],
    { stdio: "pipe" },
  );
}
const now = Date.now();
assert.equal((await req(null, false)).status, 401);
assert.equal(
  (
    await req(
      {
        action: "post",
        body: "Unauthorized",
        audience: "friends",
        mood: "sage",
      },
      false,
    )
  ).status,
  401,
);
assert.equal(
  (
    await req(
      { action: "profile", name: "Test" },
      true,
      "https://untrusted.example",
    )
  ).status,
  403,
);
assert.equal(
  (await req({ action: "profile", name: "Local integration test" })).status,
  200,
);
sql(
  `INSERT OR REPLACE INTO profiles VALUES('test_peer','Test Peer','test-peer-invite',60,${now}); INSERT OR REPLACE INTO profiles VALUES('test_stranger','Test Stranger','test-stranger-invite',60,${now});`,
);
let r = await req({ action: "connect", code: "test-peer-invite" });
assert.equal(r.status, 200);
assert.ok(r.data.connections.some((c) => c.friend === "test_peer"));
assert.equal((await req({ action: "connect", code: "invalid" })).status, 404);
assert.equal(
  (await req({ action: "post", body: "", audience: "friends", mood: "sage" }))
    .status,
  400,
);
r = await req({
  action: "post",
  body: "Local integration moment",
  audience: "inner",
  mood: "sage",
});
assert.equal(r.status, 200);
const own = r.data.posts.find((p) => p.body === "Local integration moment");
assert.ok(own);
sql(
  `INSERT OR REPLACE INTO posts VALUES('test-friends','test_peer','Friends-only body','friends','plain',${now}); INSERT OR REPLACE INTO posts VALUES('test-inner','test_peer','Inner-only body','inner','plain',${now}); INSERT OR REPLACE INTO posts VALUES('test-stranger-post','test_stranger','Never visible','friends','plain',${now});`,
);
r = await req();
assert.ok(r.data.posts.some((p) => p.id === "test-friends"));
assert.ok(!r.data.posts.some((p) => p.id === "test-inner"));
assert.ok(!r.data.posts.some((p) => p.id === "test-stranger-post"));
assert.equal((await req({ action: "delete", id: "test-friends" })).status, 404);
assert.equal(
  (await req({ action: "like", id: "test-stranger-post" })).status,
  404,
);
sql(
  `UPDATE connections SET circle='inner' WHERE owner='test_peer' AND friend='local_seedy'`,
);
r = await req();
assert.ok(r.data.posts.some((p) => p.id === "test-inner"));
sql(
  `UPDATE connections SET last=0 WHERE owner='test_peer' AND friend='local_seedy'`,
);
r = await req();
assert.ok(!r.data.posts.some((p) => p.id === "test-inner"));
assert.equal((await req({ action: "like", id: "test-inner" })).status, 404);
sql(
  `UPDATE connections SET protected=1 WHERE owner='test_peer' AND friend='local_seedy'`,
);
r = await req();
assert.ok(r.data.posts.some((p) => p.id === "test-inner"));
sql(
  `UPDATE connections SET paused=1 WHERE owner='test_peer' AND friend='local_seedy'`,
);
r = await req();
assert.ok(!r.data.posts.some((p) => p.id === "test-inner"));
sql(
  `UPDATE connections SET paused=0 WHERE owner='test_peer' AND friend='local_seedy'`,
);
r = await req({ action: "like", id: "test-inner" });
assert.equal(r.status, 200);
assert.equal(r.data.posts.find((p) => p.id === "test-inner").liked, true);
r = await req({ action: "like", id: "test-inner" });
assert.equal(r.data.posts.find((p) => p.id === "test-inner").liked, false);
r = await req({
  action: "connection",
  friend: "test_peer",
  circle: "work",
  protected: 1,
  paused: 1,
});
assert.equal(
  r.data.connections.find((c) => c.friend === "test_peer").paused,
  1,
);
const oldCode = r.data.me.code;
r = await req({ action: "rotate" });
assert.notEqual(r.data.me.code, oldCode);
r = await req({ action: "settings", threshold: 90 });
assert.equal(r.data.me.threshold, 90);
assert.equal((await req({ action: "settings", threshold: -1 })).status, 400);
r = await req({ action: "delete", id: own.id });
assert.ok(!r.data.posts.some((p) => p.id === own.id));
r = await req({ action: "disconnect", friend: "test_peer" });
assert.ok(!r.data.connections.some((c) => c.friend === "test_peer"));
assert.ok(!r.data.posts.some((p) => p.id === "test-inner"));
// Remove only named synthetic fixtures; leave any unrelated development data intact.
sql(
  `DELETE FROM likes WHERE post IN ('test-friends','test-inner','test-stranger-post'); DELETE FROM posts WHERE id IN ('test-friends','test-inner','test-stranger-post'); DELETE FROM connections WHERE owner IN ('test_peer','test_stranger') OR friend IN ('test_peer','test_stranger'); DELETE FROM profiles WHERE id IN ('test_peer','test_stranger');`,
);
console.log(
  "PASS: authentication, origin protection, profiles, invites, posting, circle visibility, inactivity, protection, pause precedence, unauthorized likes/deletes, reactions, settings, invite rotation, deletion, disconnection.",
);
