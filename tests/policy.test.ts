import test from "node:test";
import assert from "node:assert/strict";
import { canSeePost, isActive, recommendation, DAY } from "../lib/policy.ts";
const now = 200 * DAY;
const c = {
  friend: "reader",
  name: "Friend",
  circle: "inner",
  last: now - 5 * DAY,
  protected: 0,
  paused: 0,
};
test("only connected active recipients in the selected circle can view", () => {
  assert.equal(
    canSeePost({ author: "owner", audience: "inner" }, "reader", c, 60, now),
    true,
  );
  assert.equal(
    canSeePost({ author: "owner", audience: "work" }, "reader", c, 60, now),
    false,
  );
  assert.equal(
    canSeePost({ author: "owner", audience: "friends" }, "reader", c, 60, now),
    true,
  );
  assert.equal(
    canSeePost(
      { author: "owner", audience: "friends" },
      "stranger",
      undefined,
      60,
      now,
    ),
    false,
  );
});
test("quiet relationships lose access to old and new posts", () => {
  assert.equal(isActive({ ...c, last: now - 61 * DAY }, 60, now), false);
  assert.equal(isActive({ ...c, last: now - 60 * DAY }, 60, now), true);
  assert.equal(
    canSeePost(
      { author: "owner", audience: "friends" },
      "reader",
      { ...c, last: 0 },
      60,
      now,
    ),
    false,
  );
});
test("protection overrides inactivity but never a manual pause", () => {
  assert.equal(isActive({ ...c, last: 0, protected: 1 }, 60, now), true);
  assert.equal(
    isActive({ ...c, last: 0, protected: 1, paused: 1 }, 60, now),
    false,
  );
});
test("authors retain access to their own moments", () => {
  assert.equal(
    canSeePost(
      { author: "owner", audience: "inner" },
      "owner",
      undefined,
      60,
      now,
    ),
    true,
  );
});
test("audience suggestions are explicit deterministic rules", () => {
  assert.equal(recommendation("My family is visiting").circle, "inner");
  assert.equal(recommendation("We launch our project today").circle, "work");
  assert.equal(recommendation("A lovely walk").circle, "friends");
});
