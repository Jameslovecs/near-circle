export const DAY = 86400000;
export type Connection = {
  owner?: string;
  friend: string;
  name: string;
  circle: string;
  last: number;
  protected: number;
  paused: number;
};
export function isActive(
  c: Pick<Connection, "last" | "protected" | "paused">,
  threshold: number,
  now = Date.now(),
) {
  return !c.paused && (!!c.protected || now - c.last <= threshold * DAY);
}
export function canSeePost(
  post: { author: string; audience: string },
  viewer: string,
  connection: Connection | undefined,
  threshold: number,
  now = Date.now(),
) {
  return (
    post.author === viewer ||
    (!!connection &&
      isActive(connection, threshold, now) &&
      (post.audience === "friends" || post.audience === connection.circle))
  );
}
export function recommendation(body: string) {
  if (
    /\b(work|launch|project|hiring|career|team|client|startup|job)\b/i.test(
      body,
    )
  )
    return {
      circle: "work",
      reason:
        "This sounds work-related. Your Work circle may be the right audience.",
    };
  if (
    /\b(family|personal|anxious|therapy|health|love|home|baby|relationship)\b/i.test(
      body,
    )
  )
    return {
      circle: "inner",
      reason: "This feels personal. Consider keeping it in your Inner circle.",
    };
  return {
    circle: "friends",
    reason:
      "An everyday moment. Share with your active connections, or choose a smaller circle.",
  };
}
