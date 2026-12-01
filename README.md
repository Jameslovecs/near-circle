# Near

**A little closer to your people.** Near is a working, English-language social web app for intentional sharing. It turns the idea of relationship-aware visibility into a small usable product: invite people, put them in circles, and share moments with a deliberate audience.

**Live:** https://near-circle-james.jamesbonds520.chatgpt.site

## Use it now

1. Open the public link. The anonymous demo requires no account and uses clearly labeled sample people. Demo edits stay in your browser.
2. Choose **Create your real space**, sign in with ChatGPT, and set a display name.
3. Open **Your circles → Invite a friend**. Send your invite yourself to someone you trust. They sign in, create a profile, and accept it.
4. Both people begin in the Friends circle. Use the circle selector to move someone into Inner circle or Work circle.
5. **Share a moment** shows an audience preview before posting. Moments persist in the hosted database.
6. Use **Circle assistant** to review inactive relationships. **We caught up** restores your outgoing visibility; **Always close** exempts a relationship from inactivity.

No WeChat access is requested. This is an independent product, not a WeChat extension.

## What works

- Public, account-free interactive demo with local persistence
- Hosted ChatGPT sign-in and per-user profiles
- Invite links, link rotation, reciprocal connections, and removing connections
- Text moments (up to 2,000 characters), audience choices, background styles, reactions, and deletion
- Server-enforced audience rules on feed reads and reaction writes
- Friends, Inner circle, and Work circle
- Configurable inactivity windows: 30, 60, 90, or 180 days
- Protected relationships, manual pause, and manually logged catch-ups
- Transparent keyword-based audience suggestions, requiring the author's selection
- Data export of the currently loaded space and account deletion
- Responsive desktop and phone layouts, keyboard controls, modal focus handling, reduced-motion support

## Exact privacy model

Relationships are directional. Your settings control whether a connection can see **your** moments. Their settings independently control your access to theirs.

- **All friends** includes active connections in all three circles.
- **Inner circle / Work circle** requires an active connection assigned to that circle.
- A connection is active when not paused and either protected or within the author's inactivity window.
- Manual pause always wins over protection.
- Authors always retain access to their own posts.
- Audience rules are evaluated server-side at read time. Circle changes, inactivity, protection, and pauses affect existing and future moments. New connections can see older matching moments.
- A like refreshes the relationship in both directions. Removing a like does not undo the interaction timestamp. Logging a catch-up refreshes only the current user's outgoing relationship.
- Anyone holding your invite can connect. Keep the link private; rotate it to invalidate unused old links. Rotation does not remove existing connections.
- Content already delivered to another browser, copied, or screenshotted cannot be recalled. There is no claim of end-to-end encryption.
- Database records are bound to the trusted identity supplied by Sites. The production app relies on Sites stripping untrusted identity headers and supplying authenticated headers.
- Demo records and real accounts are separate. The demo is not a simulation of a second user's actual permissions.

## Stack and costs

React 19 + TypeScript + Vinext/Vite, Cloudflare Worker runtime, D1/SQLite, Drizzle schema migrations, and Sites-managed authentication/hosting. No API keys, paid model calls, subscriptions, or custom domain purchases are required by this app. No paid service was enabled during launch. Hosting remains subject to the hosting provider's account limits and policies; this repository does not promise unlimited free infrastructure.

The assistant uses explicit rules and keyword matching, **not an LLM**. Google Fonts supplies typography; there are no advertising or analytics SDKs. You can remove the CSS font import for fully system-font rendering.

## Local setup

Prerequisites: Node.js 22.13+ (Node 24+ recommended), npm, Git.

```sh
git clone https://github.com/Jameslovecs/near-circle.git
cd near-circle
npm ci
npm run build
npm run db:local
npm run dev -- --port 5193
```

Open http://127.0.0.1:5193. The portable starter supplies a **loopback-only fake sign-in** at `/signin-with-chatgpt?return_to=/` as `local_seedy`. It is not part of the production build. The local D1 database lives in ignored `.wrangler/state/`; local data is never deployed.

No `.env` file is needed. Never put secrets in browser code, `.openai/hosting.json`, Git commits, issue text, or shell command arguments. `.env*`, `.dev.vars*`, local runtime state, and dependency/build directories are ignored.

### Checks

```sh
npm run typecheck
npm test
# With npm run dev listening on 127.0.0.1:5193 in another terminal:
npm run test:api
npm run build
```

The API test requires a **disposable local development database**. It uses the local mock identity, creates named synthetic fixtures, exercises real HTTP routes and SQL visibility, and cleans up its peer fixtures. It changes the local test profile and refuses non-loopback URLs. It never runs against production.

### Database changes

Edit `db/schema.ts`, run `npm run db:generate`, and review/commit the generated SQL and Drizzle metadata. Apply each new migration locally once with the documented Wrangler D1 command. Never edit migrations after they have been deployed. Sites applies pending migrations during deployment.

### Deploying your own copy

The checked-in `.openai/hosting.json` identifies the original live Site. **Do not deploy to that project from a fork.** Create your own Site with Sites, replace `project_id` with the exact returned ID, preserve `"d1": "DB"`, build, push through the Sites source workflow, save an archive-backed version, set the requested audience to public, and deploy the saved version. Keep source credentials in memory/stdin only.

The Sites skill controls publishing. Its helpers are not repository dependencies; standalone developers can run the npm build/dev commands. `dist/server/index.js` is the built Worker, with generated deployment configuration under `dist/server/`. Deploying outside Sites requires replacing its trusted authentication integration; do not expose a raw Worker that trusts caller-supplied identity headers.

## Project map

- `app/near-app.tsx`: responsive app UI, demo mode, account actions
- `app/api/data/route.ts`: authenticated API, ownership checks, SQL audience filtering
- `lib/policy.ts`: audience policy and deterministic suggestions
- `db/schema.ts`, `drizzle/`: database schema and migrations
- `app/chatgpt-auth.ts`: Sites-managed authentication helpers
- `tests/`: audience unit tests and local API integration checks
- `scripts/`: starter build/runtime helpers plus local migration runner
- `.openai/hosting.json`: hosting identity and D1 binding, no credentials

## Current limits / next work

This is an early usable release, not a complete messaging platform. It has no private messaging, media uploads, push/email notifications, contact import, WeChat integration, or LLM agent. The feed and export include the latest 100 visible moments; pagination and full archival export are not yet implemented. There is no real-time synchronization; refresh to see another person's updates. Sign-in requires a ChatGPT account; anonymous visitors can use the demo. Further scale work should add database indexes, broader rate limiting, abuse reporting, observability, and an independent security review. A single-account local sign-in cannot validate the hosted OAuth flow for multiple real users; hosted real-account onboarding should be checked after deployment.

## License

MIT for the authored application. Retained starter files carry their respective notices, including `scripts/vite/sites-vite-plugin.LICENSE`.
