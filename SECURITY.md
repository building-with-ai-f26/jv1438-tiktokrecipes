# SECURITY.md — Fridge to Feast

**Live site:** https://fridge-to-feast-oguz.onrender.com
**Lane:** Beginner
**Audit date:** November 21, 2026 (Build 3, AI app with no database) · **Updated November 22, 2026** for Google sign-in (section 8)

## What kind of app this is
**Now: an app with sign-in** (Google, via Supabase Auth) **plus AI routes.** Signing in is optional. Signed-out visitors keep everything in their browser, as before. Signed-in users also get their data saved to their own row in Supabase; see section 8.

**At the Build 3 audit (Nov 21): AI app, no database.** The server (`server.js`, plain Node with no npm packages) has three AI routes: `/api/suggest`, `/api/extract` and `/api/grocery`. They call OpenRouter with a key that lives only on the server. Each visitor's kitchen, plan and grocery list are saved in **their own browser's localStorage**. The server stores nothing, so there is no database, no sign-in and no file storage.

Hosting is a Render free Web Service in Virginia (US East), connected as a public Git repository. Deploys are manual (**Manual Deploy → Deploy latest commit**). Requests reach the app through Cloudflare.

## What we checked and what we found

### 1. Access control test (AI app, no database)
| Check | Result |
|---|---|
| Searched the live page's code for `sk-or-`, `sk-ant-`, `sk-proj-`, `sk_live_`, `sb_secret_`, `service_role` | ✅ None found. The only key in the page is PostHog's `phc_…`, which is meant to be public. |
| Called `/api/suggest` 30 times in a row on the live site | ✅ Requests 1–20 → `400` (empty request, never reaches the AI). Requests 21–30 → **`429 Too many requests`** with a `Retry-After` header. |

The test requests were empty on purpose: the rate limit is checked first, so the test cost $0.

### 2. Secret keys stay on the server
- Searched **every commit on every branch** (`git log --all -p`) for the patterns above. The only matches are the placeholder `sk-or-v1-replace-with-your-key` in `.env.example` and the search command written in `AGENTS.md`. ✅ No real key was ever committed.
- `.env` is listed in `.gitignore` (`git check-ignore .env` confirms it).
- On Render, the key is set in the **Environment** tab. The start command is `node server.js` with no `.env` file on the server.
- **Nothing to rotate.**

### 3. File storage
Not applicable. Screenshots for recipe import are shrunk in the browser (max 1600 px JPEG), sent to the model once, and never saved.

### 4. Protecting production from the coding agent
- `AGENTS.md` has an **Ask me first** list: deleting data, `git reset --hard` / force-push, keys and `.env`, Render/GitHub/OpenRouter/PostHog settings, anything that costs money, and merging to `main` (which deploys).
- The agent works on branches and opens pull requests. A human merges them and clicks deploy on Render.
- **Database backup:** not applicable at the Build 3 audit. Since sign-in, the `user_data` table is backed up by hand; see section 8.

### 5. Spending caps and rate limits
- **OpenRouter key "Tiktok Recipes": hard credit limit of $1, resetting monthly.** Auto top-up is off and no payment method is saved. The app currently uses `openrouter/free` ($0 per request).
- **Per-visitor rate limit on every AI route:** 20 requests per minute per visitor IP, counted before any work happens. The limit was chosen so that a pod testing together on one shared classroom Wi-Fi IP isn't blocked (an earlier draft used 10).

### 6. Dependencies
No npm packages (there is no `package.json`), so `npm audit` has nothing to check. The server uses only Node's built-in `http`, `fs` and `path`. Render runs Node 24 (`NODE_VERSION=24`).

### 7. Agent security review: trying to break the app
The coding agent (Claude Code) reviewed the code and attacked the live site. Results:

| # | Attack | What happened | Status |
|---|---|---|---|
| 1 | Send 30 AI requests in a row | Blocked at request 21 with `429` | ✅ Working as designed |
| 2 | **Dodge the rate limit with a fake `X-Forwarded-For` IP on each request** | **All 30 got through, with no limit.** The server trusted the first IP in that header, and visitors control it. | ✅ **Fixed** (commit `8e6ce45`): the server now uses `cf-connecting-ip`, which Cloudflare sets. Render logs confirm this source is used. Retest: blocked at request 20. |
| 3 | Fake `CF-Connecting-IP` / `True-Client-IP` headers | Cloudflare rejected every request with `403` before it reached the app | ✅ Not possible |
| 4 | **Send one huge request (191 MB) to an AI route** (tested on a local copy, not the live site) | **Server memory jumped to about 1,210 MB.** Render's free plan has 512 MB, so one or two of these could crash the live site for everyone. The rate limit doesn't help, because it counts requests, not size. | ✅ **Fixed:** request bodies over 3 MB get `413` and the connection is closed. Local retest: 191 MB with its size declared → `413` immediately; 191 MB sent in chunks with no size declared → `413` once 3 MB arrives. Memory after both: **61 MB**. A normal 2 MB screenshot-sized request still goes through. |
| 5 | Inject HTML or script through AI output or TikTok captions | The page builds everything with `textContent` and never puts this text into the page as HTML, so injected text shows as text | ✅ Not possible |

Other things reviewed:
- **Diet field and prompt injection:** the new Diet setting sends `vegetarian` or `vegan`, and the server only maps those exact values to fixed rules. Anything else is ignored, so the field can't carry someone's own instructions into the prompt.
- **TikTok link:** must match `https://(www.|vm.|m.)tiktok.com/`, so the server can't be pointed at other sites.
- **Screenshot upload:** must be a `data:image/(png|jpeg|webp|gif);base64,` value.

### 8. Sign-in update (November 22): Google sign-in with Supabase
**Setup:**
- One table, `user_data`, with one row per signed-in user holding their app data as JSON.
- Everything is in `supabase/schema.sql`, tracked in git.
- **Row Level Security is on**, with policies that let a user read, add, change and delete only the row where `user_id = auth.uid()`.
- Signed-in users get table access (`grant … to authenticated`). Anonymous visitors have all access revoked.
- Rows are capped at about 1 MB (`pg_column_size(data) < 1000000`).
- The browser uses Supabase's **publishable** key, which can only do what RLS allows. The server hands it to the page from environment variables (`/api/config`). The **secret key is not used anywhere** in the app.

| Test | Result |
|---|---|
| **Account B tries to read Account A's data** (signed in as a second Google account, in the browser console) | ✅ Account B sees **1 row (its own)**. Reading A's row → **0 rows**. Changing A's row → **0 rows**. Deleting A's row → **0 rows**. Creating a row as A → **blocked: "new row violates row-level security policy"** (`403`). A's row was unchanged afterwards. |
| Visitor who isn't signed in reads `user_data` with the publishable key | ✅ **Blocked**: "permission denied for table user_data" (`401`) |
| Visitor who isn't signed in inserts a fake row | ✅ **Blocked** (`401`) |
| Search the repo and full git history for `sb_secret_` / `service_role` keys | ✅ None |
| **Manual backup** of `user_data` | ✅ Exported as CSV from Supabase's Table Editor and kept outside the repo, because it holds personal data. Supabase's free plan has no automatic backups. |
| Google sign-in, save, sign out, sign back in (localhost) | ✅ The row is created on first sign-in and updated on each change. Sign-out clears the browser, and signing back in restores the data. |

**Found and fixed while building it:**
- **Saves were refused.** The first `schema.sql` had RLS policies but no grant, so every signed-in save failed with "permission denied for table user_data". Fixed by adding the grant. It's also now `AGENTS.md` rule 8.
- **Session replay would have recorded users' emails.** PostHog replays record page text, and sign-in shows the email at the top. The account area now has PostHog's `ph-no-capture` class, so replays skip it.

**Google sign-in settings:**
- The Google app was in **Testing** mode (listed test users only) at first. **Since Nov 29 it's published ("In production")**, so anyone with a Google account can sign in. It only asks for name and email, so Google didn't require a review. RLS still limits each account to its own row.
- Supabase only redirects back to the live site and `localhost:3000`.
- A privacy page is at `/privacy`.

## What we fixed
1. Added a per-visitor rate limit (20/min) with `429` responses.
2. Fixed the rate-limit bypass via fake `X-Forwarded-For` (attack #2).
3. Request size cap of 3 MB, so oversized requests get `413` (attack #4).
4. Signed-in saves failing with "permission denied" (missing table grant).
5. Session replay no longer records the signed-in email.

## Remaining issues and known limits
- **Rate-limit counts are in memory.** They reset when Render restarts the server, and they wouldn't be shared if the app ever ran on more than one server.
- **Shared IPs share a limit.** Everyone on one network (a classroom, an office) shares 20 requests per minute.
- **Typing a recipe or craving in the box is still free text sent to the AI.** Someone could try to make the AI say odd things, but it can only answer that one visitor, has no tools, and can't reach other users' data. Worst case is a strange recipe card for the person who typed it.
- **The OpenRouter key expires Feb 7, 2027.** After that, AI features stop until a new key is created and pasted into Render's Environment tab.
- **No automatic deploys.** Render isn't connected to the class GitHub organization (that needs owner approval), so deploys are manual.
- **PostHog session replay** records page use on the live site, including kitchen items people type (not sensitive). The signed-in email is excluded with `ph-no-capture`.
- **Database writes aren't rate-limited by our server.** Signed-in browsers write straight to Supabase, which our rate limit doesn't see. Limits on the damage: each user has exactly one row, it's capped at about 1 MB, writes are batched to at most one a second by the page, only Google test users can sign in, and RLS keeps each user to their own row.
- **Two devices at once:** if one account is open on two devices, the last save wins.
- **Backups are manual.** Export `user_data` again before any database change (it's on the Ask me first list).
- **Account deletion is by request** (see `/privacy`). There's no delete-my-account button yet.
- **Free model.** `openrouter/free` is slow (about 110–130 s per suggestion on the live site) and its quality varies.
