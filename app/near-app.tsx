"use client";
import { useEffect, useRef, useState } from "react";
import {
  House,
  Users,
  Sparkles,
  Settings,
  Plus,
  Heart,
  LockKeyhole,
  Sprout,
  X,
  Check,
  Search,
  ShieldCheck,
  Link as LinkIcon,
  Ellipsis,
  CircleHelp,
  Download,
  LogOut,
  RefreshCw,
  Coffee,
  Feather,
  Eye,
  Trash2,
} from "lucide-react";
import { DAY, isActive, recommendation, type Connection } from "../lib/policy";
type Post = {
  id: string;
  author: string;
  name: string;
  body: string;
  audience: string;
  mood: string;
  created: number;
  likes: number;
  liked: boolean;
};
type Space = {
  me: { id: string; name: string; code: string; threshold: number } | null;
  connections: Connection[];
  posts: Post[];
};
const circles: Record<string, string> = {
  friends: "All friends",
  inner: "Inner circle",
  work: "Work circle",
};
function demo(): Space {
  const now = Date.now();
  return {
    me: { id: "you", name: "Alex Morgan", code: "demo-invite", threshold: 60 },
    connections: [
      {
        friend: "maya",
        name: "Maya Chen",
        circle: "inner",
        last: now - 2 * DAY,
        protected: 1,
        paused: 0,
      },
      {
        friend: "leo",
        name: "Leo Williams",
        circle: "friends",
        last: now - 8 * DAY,
        protected: 0,
        paused: 0,
      },
      {
        friend: "ava",
        name: "Ava Patel",
        circle: "work",
        last: now - 12 * DAY,
        protected: 0,
        paused: 0,
      },
      {
        friend: "jules",
        name: "Jules Park",
        circle: "inner",
        last: now - 96 * DAY,
        protected: 1,
        paused: 0,
      },
      {
        friend: "oliver",
        name: "Oliver Reed",
        circle: "friends",
        last: now - 83 * DAY,
        protected: 0,
        paused: 0,
      },
      {
        friend: "sophie",
        name: "Sophie Brooks",
        circle: "work",
        last: now - 72 * DAY,
        protected: 0,
        paused: 0,
      },
    ],
    posts: [
      {
        id: "demo-1",
        author: "maya",
        name: "Maya Chen",
        body: "A slow morning, a good book, and absolutely nowhere to be. More of this, please. 🌿",
        audience: "inner",
        mood: "sage",
        created: now - 45 * 60000,
        likes: 3,
        liked: false,
      },
      {
        id: "demo-2",
        author: "leo",
        name: "Leo Williams",
        body: "Made pasta from scratch for the first time. The kitchen is a disaster. My heart is very full. 🍝",
        audience: "friends",
        mood: "plain",
        created: now - 3 * 3600000,
        likes: 5,
        liked: false,
      },
      {
        id: "demo-3",
        author: "ava",
        name: "Ava Patel",
        body: "Small milestone: our little side project is finally out in the world. Grateful for everyone who helped along the way.",
        audience: "work",
        mood: "sky",
        created: now - 6 * 3600000,
        likes: 8,
        liked: false,
      },
    ],
  };
}
const initials = (s: string) =>
  s
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
function when(time: number) {
  const d = Math.max(0, Date.now() - time);
  return d < 60000
    ? "Just now"
    : d < 3600000
      ? `${Math.floor(d / 60000)}m ago`
      : d < DAY
        ? `${Math.floor(d / 3600000)}h ago`
        : `${Math.floor(d / DAY)}d ago`;
}
function Avatar({ name, size = "" }: { name: string; size?: string }) {
  return (
    <span
      className={"avatar " + size}
      style={
        {
          "--hue": String(
            [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 360,
          ),
        } as React.CSSProperties
      }
    >
      {initials(name)}
    </span>
  );
}
export default function NearApp({ signedIn }: { signedIn: boolean }) {
  const [space, setSpace] = useState<Space>({
      me: null,
      connections: [],
      posts: [],
    }),
    [loaded, setLoaded] = useState(false),
    [view, setView] = useState("feed"),
    [filter, setFilter] = useState("all"),
    [search, setSearch] = useState(""),
    [modal, setModal] = useState(""),
    [body, setBody] = useState(""),
    [audience, setAudience] = useState("friends"),
    [mood, setMood] = useState("sage"),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [name, setName] = useState(""),
    [invite, setInvite] = useState(""),
    [inviteCode, setInviteCode] = useState(""),
    [confirm, setConfirm] = useState<{
      title: string;
      text: string;
      action: any;
    } | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isDemo = !signedIn;
  useEffect(() => {
    const code = new URLSearchParams(location.search).get("invite");
    if (code) {
      setInviteCode(code);
      setInvite(code);
    }
    if (signedIn) {
      fetch("/api/data")
        .then(async (r) => {
          const d = (await r.json()) as Space & { error: string };
          if (!r.ok) throw new Error(d.error);
          setSpace(d);
          if (!d.me) setModal("onboard");
          else if (code) setModal("invite");
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoaded(true));
    } else {
      try {
        const saved = localStorage.getItem("near-demo-v1");
        setSpace(saved ? JSON.parse(saved) : demo());
      } catch {
        setSpace(demo());
      }
      setLoaded(true);
    }
  }, [signedIn]);
  useEffect(() => {
    if (loaded && isDemo && space.me) {
      try {
        localStorage.setItem("near-demo-v1", JSON.stringify(space));
      } catch {}
    }
  }, [space, loaded, isDemo]);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => setNotice(""), 4500);
      return () => clearTimeout(t);
    }
  }, [notice]);
  useEffect(() => {
    if (modal || confirm) {
      dialogRef.current?.showModal();
    } else dialogRef.current?.close();
  }, [modal, confirm]);
  async function act(data: any, message = "Saved") {
    setBusy(true);
    setError("");
    try {
      if (!isDemo) {
        const r = await fetch("/api/data", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        const d = (await r.json()) as Space & { error: string };
        if (!r.ok) throw new Error(d.error);
        setSpace(d);
      } else {
        setSpace((s) => {
          const n = structuredClone(s);
          if (data.action === "post")
            n.posts.unshift({
              id: crypto.randomUUID(),
              author: n.me!.id,
              name: n.me!.name,
              created: Date.now(),
              likes: 0,
              liked: false,
              ...data,
            });
          if (data.action === "delete")
            n.posts = n.posts.filter((p) => p.id !== data.id);
          if (data.action === "like") {
            const p = n.posts.find((p) => p.id === data.id)!;
            p.liked = !p.liked;
            p.likes += p.liked ? 1 : -1;
            const c = n.connections.find((c) => c.friend === p.author);
            if (c && p.liked) c.last = Date.now();
          }
          if (data.action === "connection") {
            const c = n.connections.find((c) => c.friend === data.friend);
            if (c) Object.assign(c, data);
          }
          if (data.action === "touch") {
            const c = n.connections.find((c) => c.friend === data.friend);
            if (c) c.last = Date.now();
          }
          if (data.action === "disconnect")
            n.connections = n.connections.filter(
              (c) => c.friend !== data.friend,
            );
          if (data.action === "settings") n.me!.threshold = data.threshold;
          if (data.action === "profile") n.me!.name = data.name;
          if (data.action === "erase") return demo();
          return n;
        });
      }
      setNotice(message);
      return true;
    } catch (e: any) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  const me = space.me,
    active = space.connections.filter((c) => isActive(c, me?.threshold || 60)),
    quiet = space.connections.filter(
      (c) => !isActive(c, me?.threshold || 60) && !c.paused,
    ),
    protectedCount = space.connections.filter((c) => c.protected).length;
  const recipients = active.filter(
    (c) => audience === "friends" || c.circle === audience,
  );
  const suggested = recommendation(body);
  const filteredPosts = space.posts.filter(
    (p) =>
      (filter === "all" ||
        (filter === "mine" ? p.author === me?.id : p.audience === filter)) &&
      (!search ||
        (p.body + " " + p.name).toLowerCase().includes(search.toLowerCase())),
  );
  function close() {
    setModal("");
    setConfirm(null);
    setError("");
  }
  function editConnection(c: Connection, changes: any) {
    void act(
      {
        action: "connection",
        friend: c.friend,
        circle: c.circle,
        protected: c.protected,
        paused: c.paused,
        ...changes,
      },
      "Relationship updated",
    );
  }
  async function copyInvite() {
    const url = location.origin + "/?invite=" + me?.code;
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Invite link copied");
    } catch {
      setNotice("Copy the invite link from the field below.");
    }
  }
  function exportData() {
    const a = document.createElement("a"),
      u = URL.createObjectURL(
        new Blob([JSON.stringify(space, null, 2)], {
          type: "application/json",
        }),
      );
    a.href = u;
    a.download = "near-space.json";
    a.click();
    URL.revokeObjectURL(u);
    setNotice("Your space has been exported");
  }
  return (
    <div className="shell">
      <aside className="sidebar">
        <a href="/" className="brand">
          <span className="brand-icon">
            <Sprout size={25} />
          </span>
          near<span className="brand-dot">.</span>
        </a>
        <p className="tagline">A little closer to your people.</p>
        <nav aria-label="Main navigation">
          {[
            { id: "feed", label: "Your moments", icon: House },
            { id: "people", label: "Your circles", icon: Users },
            { id: "assistant", label: "Circle assistant", icon: Sparkles },
            { id: "settings", label: "Your settings", icon: Settings },
          ].map((n) => (
            <button
              key={n.id}
              className={"nav-item " + (view === n.id ? "selected" : "")}
              onClick={() => {
                setView(n.id);
                setSearch("");
              }}
            >
              <n.icon size={20} />
              <span>{n.label}</span>
              {n.id === "assistant" && quiet.length > 0 && (
                <span className="nav-count">{quiet.length}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-note">
          <span className="small-icon">
            <Sprout size={22} />
          </span>
          <h3>Closer, not louder.</h3>
          <p>You don’t need a bigger audience. Just the right one.</p>
          <button className="text-button" onClick={() => setModal("about")}>
            A note about Near
          </button>
        </div>
        <div className="sidebar-bottom">
          <button
            className="profile-button"
            onClick={() => setView("settings")}
          >
            <Avatar name={me?.name || "Your space"} />
            <span>
              <strong>{me?.name || "Your space"}</strong>
              <small>{isDemo ? "Exploring the demo" : "Personal space"}</small>
            </span>
            <Settings size={17} />
          </button>
        </div>
      </aside>
      <main>
        <header className="topbar">
          <span>
            <span className="desktop-label">
              YOUR LITTLE CORNER OF THE INTERNET
            </span>
            <span className="mobile-brand">near.</span>
          </span>
          <div className="top-actions">
            <span className="privacy-label">
              <LockKeyhole size={14} /> Yours by design
            </span>
            <button
              className="icon-button"
              aria-label="About Near"
              onClick={() => setModal("about")}
            >
              <CircleHelp size={20} />
            </button>
          </div>
        </header>
        {isDemo && (
          <div className="demo-banner">
            <span>
              <b>Make yourself at home.</b> This is an interactive demo with
              sample people. Changes stay on this device.
            </span>
            <a
              href={
                "/signin-with-chatgpt?return_to=" +
                encodeURIComponent(
                  "/" + (inviteCode ? "?invite=" + inviteCode : ""),
                )
              }
              target="_top"
            >
              Create your real space
            </a>
          </div>
        )}
        {error && !modal && !confirm && (
          <div className="error" role="alert">
            {error} <button onClick={() => location.reload()}>Retry</button>
          </div>
        )}
        {!loaded ? (
          <div className="loading">
            <Sprout size={36} />
            <p>Opening your space…</p>
          </div>
        ) : (
          <div className="page-content">
            <div className="page-heading">
              <div>
                <p className="eyebrow">
                  {view === "feed"
                    ? "LESS NOISE. MORE CONNECTION."
                    : view === "people"
                      ? "PEOPLE, NOT FOLLOWERS."
                      : view === "assistant"
                        ? "A LITTLE HELP WITH YOUR BOUNDARIES."
                        : "MAKE YOURSELF AT HOME."}
                </p>
                <h1>
                  {view === "feed"
                    ? "Life happens in small circles."
                    : view === "people"
                      ? "Your people, thoughtfully kept."
                      : view === "assistant"
                        ? "Let your circles breathe."
                        : "A space that feels like you."}
                </h1>
                <p className="subtitle">
                  {view === "feed"
                    ? "Share a little of your day with the people who belong in it."
                    : view === "people"
                      ? "Every relationship is different. Your sharing can be, too."
                      : view === "assistant"
                        ? "Relationships change. You’re always in charge of what changes with them."
                        : "Simple controls. Clear boundaries. Always your choice."}
                </p>
              </div>
              {view === "feed" ? (
                <button
                  className="primary"
                  onClick={() => setModal(me ? "compose" : "onboard")}
                >
                  <Plus size={18} /> Share a moment
                </button>
              ) : view === "people" ? (
                <button
                  className="primary"
                  onClick={() => setModal(me ? "invite" : "onboard")}
                >
                  <Plus size={18} /> Invite a friend
                </button>
              ) : null}
            </div>
            {view === "feed" && (
              <>
                <section className="welcome-card">
                  <div>
                    <span className="pill">
                      <Sprout size={14} /> A quieter kind of social
                    </span>
                    <h2>
                      Good things grow
                      <br />
                      in the right company.
                    </h2>
                    <p>
                      Your moments stay within your circles.
                      <br />
                      Your assistant helps you keep them intentional.
                    </p>
                    <button
                      onClick={() => setView("people")}
                      className="outline"
                    >
                      Meet your circles
                    </button>
                  </div>
                  <div className="orbit-art" aria-hidden="true">
                    <div className="orbit o1" />
                    <div className="orbit o2" />
                    <div className="orbit o3" />
                    <span className="orbit-center">
                      <Sprout size={48} />
                    </span>
                    <span className="orbit-person p1">MC</span>
                    <span className="orbit-person p2">LW</span>
                    <span className="orbit-person p3">AP</span>
                    <span className="orbit-person p4">JP</span>
                    <span className="art-label">
                      <Heart size={14} /> A little more connected
                    </span>
                  </div>
                </section>
                <div className="feed-grid">
                  <section>
                    <div className="section-heading">
                      <h2>
                        Your moments <span>{space.posts.length}</span>
                      </h2>
                      <button
                        className="text-button"
                        onClick={async () => {
                          if (isDemo) {
                            setNotice("You’re all caught up");
                            return;
                          }
                          const r = await fetch("/api/data");
                          const d = (await r.json()) as Space & {
                            error: string;
                          };
                          if (r.ok) {
                            setSpace(d);
                            setNotice("Your moments are up to date");
                          } else setError(d.error);
                        }}
                      >
                        <RefreshCw size={14} /> Refresh
                      </button>
                    </div>
                    <div className="tabs" aria-label="Filter moments">
                      {[
                        ["all", "All moments"],
                        ["inner", "Inner circle"],
                        ["work", "Work"],
                        ["mine", "My moments"],
                      ].map(([v, label]) => (
                        <button
                          key={v}
                          className={filter === v ? "active" : ""}
                          onClick={() => setFilter(v)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <button
                      className="quick-compose"
                      onClick={() => setModal(me ? "compose" : "onboard")}
                    >
                      <Avatar name={me?.name || "You"} />
                      <span>What’s a little moment worth sharing?</span>
                      <Plus size={20} />
                    </button>
                    <div className="post-list">
                      {filteredPosts.map((p) => (
                        <article className={"post-card " + p.mood} key={p.id}>
                          <div className="post-header">
                            <Avatar name={p.name} />
                            <div>
                              <strong>
                                {p.author === me?.id ? "You" : p.name}
                              </strong>
                              <small>
                                {when(p.created)} <span>·</span>{" "}
                                <LockKeyhole size={11} /> {circles[p.audience]}
                              </small>
                            </div>
                            {p.author === me?.id && (
                              <button
                                className="icon-button"
                                aria-label="Delete moment"
                                onClick={() =>
                                  setConfirm({
                                    title: "Delete this moment?",
                                    text: "It will disappear from your space and your friends’ feeds.",
                                    action: { action: "delete", id: p.id },
                                  })
                                }
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                          <p className="post-body">{p.body}</p>
                          {p.id === "demo-1" && (
                            <div
                              className="moment-art"
                              aria-label="Illustration of a quiet morning"
                            >
                              <div className="book">
                                <span>
                                  A SLOWER
                                  <br />
                                  KIND OF DAY
                                </span>
                                <Sprout size={36} />
                              </div>
                              <div className="cup">
                                <div />
                              </div>
                              <div className="leaf leaf1" />
                              <div className="leaf leaf2" />
                              <span className="morning-caption">
                                THE ART OF DOING LESS
                              </span>
                            </div>
                          )}
                          <div className="post-footer">
                            <button
                              className={"like " + (p.liked ? "liked" : "")}
                              aria-pressed={p.liked}
                              disabled={busy}
                              onClick={() =>
                                act(
                                  { action: "like", id: p.id },
                                  p.liked
                                    ? "Appreciation removed"
                                    : "A little appreciation sent",
                                )
                              }
                            >
                              <Heart
                                size={18}
                                fill={p.liked ? "currentColor" : "none"}
                              />
                              {p.likes || ""}
                              <span>
                                {p.liked ? "Appreciated" : "Appreciate"}
                              </span>
                            </button>
                            <span>
                              <LockKeyhole size={12} /> Shared intentionally
                            </span>
                          </div>
                        </article>
                      ))}
                      {!filteredPosts.length && (
                        <div className="empty">
                          <Feather size={30} />
                          <h3>A little space for something good.</h3>
                          <p>
                            {filter === "mine"
                              ? "Your moments will appear here."
                              : "Share your first moment or invite a friend to get things growing."}
                          </p>
                          <button
                            className="outline"
                            onClick={() => setModal(me ? "compose" : "onboard")}
                          >
                            Share a moment
                          </button>
                        </div>
                      )}
                    </div>
                  </section>
                  <aside className="right-rail">
                    <section className="panel">
                      <div className="section-heading">
                        <h3>Your circles</h3>
                        <button
                          className="icon-button"
                          aria-label="Manage circles"
                          onClick={() => setView("people")}
                        >
                          <Ellipsis size={20} />
                        </button>
                      </div>
                      {[
                        ["inner", "Inner circle", "Your closest people"],
                        ["friends", "Friends", "Everyday connections"],
                        ["work", "Work circle", "Ideas & shared ambitions"],
                      ].map(([id, label, desc]) => (
                        <button
                          className="circle-summary"
                          key={id}
                          onClick={() => {
                            setView("people");
                            setFilter(id);
                          }}
                        >
                          <span className={"circle-symbol " + id}>
                            {id === "inner" ? (
                              <Heart size={19} />
                            ) : id === "work" ? (
                              <Coffee size={19} />
                            ) : (
                              <Users size={19} />
                            )}
                          </span>
                          <span>
                            <strong>{label}</strong>
                            <small>{desc}</small>
                          </span>
                          <b>
                            {
                              space.connections.filter((c) => c.circle === id)
                                .length
                            }
                          </b>
                        </button>
                      ))}
                      <button
                        className="outline full"
                        onClick={() => setModal(me ? "invite" : "onboard")}
                      >
                        <Plus size={16} /> Invite someone close
                      </button>
                    </section>
                    <section className="assistant-teaser">
                      <span className="assistant-icon">
                        <Sparkles size={20} />
                      </span>
                      <span className="eyebrow">YOUR CIRCLE ASSISTANT</span>
                      <h3>A little room to reconnect.</h3>
                      <p>
                        {quiet.length
                          ? `${quiet.length} connections have been quiet lately. Take a moment to decide what feels right.`
                          : "Your circles are in a good place. We’ll help you notice when a relationship needs a little attention."}
                      </p>
                      <button
                        className="text-button"
                        onClick={() => setView("assistant")}
                      >
                        Check in with your circles
                      </button>
                    </section>
                    <p className="rail-note">
                      <ShieldCheck size={16} /> No public follower counts.
                      <br />
                      No algorithmic popularity contest.
                      <br />
                      Just your people.
                    </p>
                  </aside>
                </div>
              </>
            )}
            {view === "people" && (
              <>
                <div className="stats">
                  <div>
                    <strong>{space.connections.length}</strong>
                    <span>People in your space</span>
                  </div>
                  <div>
                    <strong>{active.length}</strong>
                    <span>Currently in your audience</span>
                  </div>
                  <div>
                    <strong>{protectedCount}</strong>
                    <span>Always close</span>
                  </div>
                </div>
                <div className="people-toolbar">
                  <div className="tabs">
                    {[
                      ["all", "Everyone"],
                      ["inner", "Inner circle"],
                      ["friends", "Friends"],
                      ["work", "Work"],
                    ].map(([v, l]) => (
                      <button
                        className={filter === v ? "active" : ""}
                        key={v}
                        onClick={() => setFilter(v)}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                  <label className="search">
                    <Search size={17} />
                    <input
                      aria-label="Find a person"
                      placeholder="Find a person"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                </div>
                <div className="people-list">
                  {space.connections
                    .filter(
                      (c) =>
                        (!["inner", "friends", "work"].includes(filter) ||
                          c.circle === filter) &&
                        c.name.toLowerCase().includes(search.toLowerCase()),
                    )
                    .map((c) => (
                      <div className="person-card" key={c.friend}>
                        <div className="person-identity">
                          <Avatar name={c.name} />
                          <div>
                            <strong>{c.name}</strong>
                            <small>
                              {c.protected
                                ? "Always close"
                                : `Last interaction ${Math.floor((Date.now() - c.last) / DAY)} days ago`}
                            </small>
                          </div>
                        </div>
                        <span
                          className={
                            "status " +
                            (isActive(c, me?.threshold || 60)
                              ? "active-status"
                              : "quiet-status")
                          }
                        >
                          {c.paused
                            ? "Paused"
                            : isActive(c, me?.threshold || 60)
                              ? "In your audience"
                              : "Quiet"}
                        </span>
                        <label
                          className="sr-only"
                          htmlFor={"circle-" + c.friend}
                        >
                          Circle for {c.name}
                        </label>
                        <select
                          id={"circle-" + c.friend}
                          value={c.circle}
                          disabled={busy}
                          onChange={(e) =>
                            editConnection(c, { circle: e.target.value })
                          }
                        >
                          {Object.entries(circles).map(([k, v]) => (
                            <option value={k} key={k}>
                              {k === "friends" ? "Friends" : v}
                            </option>
                          ))}
                        </select>
                        <button
                          className={
                            "icon-button " + (c.protected ? "protected" : "")
                          }
                          aria-label={
                            (c.protected ? "Unprotect " : "Protect ") + c.name
                          }
                          title="Always close: exempt from inactivity"
                          disabled={busy}
                          onClick={() =>
                            editConnection(c, {
                              protected: c.protected ? 0 : 1,
                            })
                          }
                        >
                          <ShieldCheck size={20} />
                        </button>
                        <button
                          className="outline compact"
                          disabled={busy}
                          onClick={() =>
                            editConnection(c, { paused: c.paused ? 0 : 1 })
                          }
                        >
                          {c.paused ? "Resume" : "Pause"}
                        </button>
                        <button
                          className="icon-button"
                          aria-label={"Remove " + c.name}
                          onClick={() =>
                            setConfirm({
                              title: `Remove ${c.name}?`,
                              text: "You’ll both stop seeing each other’s moments. You can reconnect later with an invite.",
                              action: {
                                action: "disconnect",
                                friend: c.friend,
                              },
                            })
                          }
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                </div>
                {!space.connections.length && (
                  <div className="empty">
                    <Users size={32} />
                    <h3>Good company starts with one person.</h3>
                    <p>
                      Share your invite link with someone you’d like to let in.
                    </p>
                    <button
                      className="primary"
                      onClick={() => setModal("invite")}
                    >
                      Invite a friend
                    </button>
                  </div>
                )}
                <p className="explain">
                  <ShieldCheck size={17} /> Protect someone to keep them close,
                  even when life gets busy. Pausing always takes priority.
                </p>
              </>
            )}
            {view === "assistant" && (
              <>
                <div className="assistant-intro">
                  <div className="assistant-icon">
                    <Sparkles size={26} />
                  </div>
                  <div>
                    <h2>Thoughtful suggestions. You make the call.</h2>
                    <p>
                      After {me?.threshold || 60} days without an interaction,
                      unprotected connections stop seeing your moments. This
                      applies to past and future moments. A like or a logged
                      catch-up refreshes the connection. Private messages are
                      never filtered by Near.
                    </p>
                    <span className="pill">
                      Transparent rules · No paid AI · No automatic messages
                    </span>
                  </div>
                </div>
                <div className="section-heading">
                  <h2>
                    A little attention needed <span>{quiet.length}</span>
                  </h2>
                  <button
                    className="text-button"
                    onClick={() => setView("settings")}
                  >
                    Adjust quiet period
                  </button>
                </div>
                <div className="review-grid">
                  {quiet.map((c) => (
                    <article className="review-card" key={c.friend}>
                      <Avatar name={c.name} size="large" />
                      <h3>{c.name}</h3>
                      <span className="status quiet-status">
                        Quiet for {Math.floor((Date.now() - c.last) / DAY)} days
                      </span>
                      <p>
                        This connection is outside your {me?.threshold}-day
                        window. They currently can’t see your moments. What
                        feels right?
                      </p>
                      <button
                        className="primary full"
                        disabled={busy}
                        onClick={() =>
                          act(
                            { action: "touch", friend: c.friend },
                            "Catch-up logged. They’re back in your audience.",
                          )
                        }
                      >
                        <Check size={16} /> We caught up
                      </button>
                      <button
                        className="outline full"
                        disabled={busy}
                        onClick={() => editConnection(c, { protected: 1 })}
                      >
                        <ShieldCheck size={16} /> Keep always close
                      </button>
                      <button
                        className="text-button"
                        disabled={busy}
                        onClick={() => editConnection(c, { paused: 1 })}
                      >
                        Keep paused
                      </button>
                    </article>
                  ))}
                </div>
                {!quiet.length && (
                  <div className="empty">
                    <Sprout size={36} />
                    <h3>A little breathing room.</h3>
                    <p>No quiet connections to review right now.</p>
                  </div>
                )}
                <section className="policy-note">
                  <h3>Closeness isn’t a number.</h3>
                  <p>
                    A friend you see once a year can still mean the world. Use
                    “Always close” for the people who should never fade out
                    because of a timer. Near only knows about interactions here
                    and catch-ups you log yourself.
                  </p>
                </section>
              </>
            )}
            {view === "settings" && (
              <div className="settings-grid">
                <section className="panel settings-panel">
                  <h2>Your profile</h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await act(
                        { action: "profile", name: name.trim() || me?.name },
                        "Your profile is updated",
                      );
                    }}
                  >
                    <label>
                      Display name
                      <input
                        maxLength={60}
                        value={name || me?.name || ""}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </label>
                    <button className="outline" disabled={busy}>
                      Save name
                    </button>
                  </form>
                  <hr />
                  <h2>Your quiet period</h2>
                  <p>
                    Unprotected connections outside this window can’t see your
                    moments. Changing it takes effect immediately.
                  </p>
                  <label>
                    Time since last interaction
                    <select
                      value={me?.threshold || 60}
                      disabled={busy}
                      onChange={(e) =>
                        act(
                          {
                            action: "settings",
                            threshold: Number(e.target.value),
                          },
                          "Quiet period updated",
                        )
                      }
                    >
                      {[30, 60, 90, 180].map((d) => (
                        <option key={d} value={d}>
                          {d} days
                        </option>
                      ))}
                    </select>
                  </label>
                  <hr />
                  <h2>Your data belongs to you</h2>
                  <p>
                    {isDemo
                      ? "Demo data is saved in this browser only. Create a real space for a saved account."
                      : "Your profile, connections, and moments are stored in your account. Export includes up to 100 recent visible moments."}
                  </p>
                  <button className="outline" onClick={exportData}>
                    <Download size={16} /> Export my space
                  </button>
                  {isDemo ? (
                    <button
                      className="text-button danger"
                      onClick={() =>
                        setConfirm({
                          title: "Reset the demo?",
                          text: "Your demo edits on this device will be replaced with the original sample space.",
                          action: { action: "erase" },
                        })
                      }
                    >
                      Reset demo
                    </button>
                  ) : (
                    <>
                      <button
                        className="text-button danger"
                        onClick={() =>
                          setConfirm({
                            title: "Delete your Near account?",
                            text: "This permanently deletes your profile, moments, likes, and connections. This cannot be undone.",
                            action: { action: "erase" },
                          })
                        }
                      >
                        Delete account and data
                      </button>
                      <a
                        className="text-button"
                        href="/signout-with-chatgpt?return_to=/"
                        target="_top"
                      >
                        <LogOut size={16} /> Sign out
                      </a>
                    </>
                  )}
                </section>
                <section className="panel settings-panel">
                  <ShieldCheck size={30} />
                  <h2>Private by intention.</h2>
                  <p>
                    Only connected people who match your current audience rules
                    can read your posts. Nothing you post goes into a public
                    feed.
                  </p>
                  <h3>What Near does</h3>
                  <p>
                    Helps you share within circles, review quiet relationships,
                    and protect the people who matter.
                  </p>
                  <h3>What to know</h3>
                  <p>
                    Near is an independent app. It does not read or change your
                    WeChat contacts, messages, or Moments. Screenshots and
                    content already seen by a friend can’t be recalled.
                  </p>
                  <button
                    className="text-button"
                    onClick={() => setModal("about")}
                  >
                    Read how Near works
                  </button>
                </section>
              </div>
            )}
            <footer className="page-footer">
              <span>
                near. <span>A little closer.</span>
              </span>
              <button onClick={() => setModal("about")}>
                Privacy & how it works
              </button>
              <a
                href="https://github.com/Jameslovecs/near-circle"
                target="_blank"
                rel="noreferrer"
              >
                Open source
              </a>
            </footer>
          </div>
        )}
      </main>
      <dialog
        ref={dialogRef}
        className="dialog"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) close();
        }}
      >
        {(modal || confirm) && (
          <div className="dialog-content">
            <button
              className="icon-button close"
              aria-label="Close dialog"
              onClick={close}
            >
              <X size={21} />
            </button>
            {error && (
              <div className="error" role="alert">
                {error}
              </div>
            )}
            {confirm ? (
              <>
                <h2>{confirm.title}</h2>
                <p>{confirm.text}</p>
                <div className="dialog-actions">
                  <button className="outline" onClick={close}>
                    Cancel
                  </button>
                  <button
                    className="primary danger-bg"
                    disabled={busy}
                    onClick={async () => {
                      if (await act(confirm.action, "Done")) {
                        close();
                        if (confirm.action.action === "erase" && !isDemo)
                          setModal("onboard");
                      }
                    }}
                  >
                    Confirm
                  </button>
                </div>
              </>
            ) : modal === "compose" ? (
              <>
                <span className="eyebrow">A LITTLE PIECE OF YOUR DAY</span>
                <h2>Share a moment.</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (
                      await act(
                        { action: "post", body, audience, mood },
                        isDemo
                          ? "Moment added to your demo"
                          : "Your moment is shared",
                      )
                    ) {
                      setBody("");
                      close();
                    }
                  }}
                >
                  <label className="sr-only" htmlFor="moment">
                    Your moment
                  </label>
                  <textarea
                    id="moment"
                    autoFocus
                    placeholder="The small things are the big things…"
                    value={body}
                    maxLength={2000}
                    required
                    onChange={(e) => setBody(e.target.value)}
                  />
                  <div className="compose-meta">
                    <span>{body.length}/2,000</span>
                    <div className="swatches">
                      {["sage", "rose", "sky", "plain"].map((m) => (
                        <button
                          type="button"
                          className={
                            "swatch " + m + (mood === m ? " chosen" : "")
                          }
                          aria-label={"Use " + m + " background"}
                          aria-pressed={mood === m}
                          key={m}
                          onClick={() => setMood(m)}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="suggestion">
                    <Sparkles size={19} />
                    <div>
                      <strong>A thoughtful audience</strong>
                      <p>{suggested.reason}</p>
                      {suggested.circle !== audience && (
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => setAudience(suggested.circle)}
                        >
                          Use {circles[suggested.circle]}
                        </button>
                      )}
                    </div>
                  </div>
                  <label>
                    Who is this moment for?
                    <select
                      value={audience}
                      onChange={(e) => setAudience(e.target.value)}
                    >
                      {Object.entries(circles).map(([k, v]) => (
                        <option value={k} key={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="audience-preview">
                    <Eye size={16} />
                    <span>
                      {recipients.length
                        ? `${recipients.length} people can see this: ${recipients.map((c) => c.name.split(" ")[0]).join(", ")}`
                        : "Only you can see this right now. Invite friends or change your circle."}
                    </span>
                  </div>
                  <p className="fine-print">
                    Audience follows your current circle rules, including future
                    connections.
                  </p>
                  <button
                    className="primary full"
                    disabled={busy || !body.trim()}
                  >
                    {busy ? "Sharing…" : "Share moment"}
                  </button>
                </form>
              </>
            ) : modal === "invite" ? (
              <>
                <span className="eyebrow">GOOD COMPANY STARTS HERE</span>
                <h2>Let someone in.</h2>
                {isDemo ? (
                  <>
                    <p>
                      Demo people aren’t real accounts. Create your real space
                      to invite friends and share moments together.
                    </p>
                    <a
                      className="primary full"
                      href="/signin-with-chatgpt?return_to=/"
                      target="_top"
                    >
                      Create my real space
                    </a>
                  </>
                ) : (
                  <>
                    <p>
                      Anyone with your invite link can connect with you. You’ll
                      both start in the Friends circle and can see each other’s
                      All friends moments.
                    </p>
                    <label>
                      Your invite link
                      <input
                        readOnly
                        value={
                          typeof window === "undefined"
                            ? ""
                            : location.origin + "/?invite=" + me?.code
                        }
                      />
                    </label>
                    <button className="primary full" onClick={copyInvite}>
                      <LinkIcon size={16} /> Copy invite link
                    </button>
                    <button
                      className="text-button"
                      disabled={busy}
                      onClick={() =>
                        act(
                          { action: "rotate" },
                          "A fresh link is ready. The old link no longer works.",
                        )
                      }
                    >
                      Replace invite link
                    </button>
                    <hr />
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        let code = invite.trim();
                        try {
                          code =
                            new URL(code).searchParams.get("invite") || code;
                        } catch {}
                        if (
                          await act(
                            { action: "connect", code },
                            "You’re connected. Welcome to a smaller circle.",
                          )
                        ) {
                          setInvite("");
                          history.replaceState({}, "", location.pathname);
                          close();
                          setView("people");
                          setFilter("all");
                        }
                      }}
                    >
                      <label>
                        Have an invite?
                        <input
                          placeholder="Paste an invite link or code"
                          value={invite}
                          onChange={(e) => setInvite(e.target.value)}
                          required
                        />
                      </label>
                      <button
                        className="outline full"
                        disabled={busy || !invite.trim()}
                      >
                        Accept invite & connect
                      </button>
                    </form>
                  </>
                )}
              </>
            ) : modal === "onboard" ? (
              <>
                <div className="brand-icon">
                  <Sprout size={27} />
                </div>
                <h2>Welcome to your little corner.</h2>
                <p>
                  Choose the name your friends will see. Your space starts
                  empty, ready for the people you choose.
                </p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (
                      await act(
                        { action: "profile", name },
                        "Your space is ready",
                      )
                    )
                      setModal(inviteCode ? "invite" : "");
                  }}
                >
                  <label>
                    Your display name
                    <input
                      autoFocus
                      maxLength={60}
                      placeholder="What should we call you?"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>
                  <button
                    className="primary full"
                    disabled={busy || !name.trim()}
                  >
                    Create my space
                  </button>
                </form>
              </>
            ) : (
              <>
                <span className="brand">near.</span>
                <h2>Social, on a human scale.</h2>
                <p>
                  Near is a small social space built around intentional sharing.
                  Your circles decide who can see each moment.
                </p>
                <h3>Clear rules, no guessing</h3>
                <p>
                  All friends includes active connections across every circle.
                  Inner circle and Work circle only include people assigned to
                  that circle. After your chosen quiet period, unprotected
                  connections lose access to past and new moments. Paused
                  connections never have access, even if protected.
                </p>
                <h3>You’re always in control</h3>
                <p>
                  Appreciating a visible moment refreshes your relationship on
                  both sides. Logging a catch-up only refreshes your outgoing
                  sharing. “Always close” keeps someone in your audience
                  regardless of inactivity. Audience suggestions use simple
                  keywords, not an AI model.
                </p>
                <h3>Your privacy</h3>
                <p>
                  Real account data is stored in the hosted database. Sign-in is
                  handled by ChatGPT. Invite links grant a connection, so only
                  share them with people you trust. No ads, analytics trackers,
                  or paid APIs are added. The demo stores sample data locally.
                  Near does not integrate with WeChat.
                </p>
                <button className="primary full" onClick={close}>
                  A little closer. Got it.
                </button>
              </>
            )}
          </div>
        )}
      </dialog>
      {notice && (
        <div className="toast" role="status">
          <Check size={18} />
          {notice}
        </div>
      )}
    </div>
  );
}
