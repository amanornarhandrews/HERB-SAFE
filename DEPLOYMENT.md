# Deploying HerbSafe

Three free services, one per layer:

| Layer | Service | Free tier notes |
|-------|---------|-----------------|
| Database | **Neon** | Serverless Postgres. Autosuspends when idle; first query after a pause takes ~1s to wake. |
| Backend API | **Render** | Web service. Free instances spin down after ~15 min idle, so the first request afterwards takes ~50s. |
| Frontend | **Vercel** | Static build on a global CDN. No cold start. |

Deploy in that order — each step needs a value produced by the one before it.

> **Before you start:** the repo must be pushed to GitHub, and `backend/.env`
> must **not** be committed (it is already covered by `.gitignore`). Every
> secret is supplied through each platform's environment-variable settings.

---

## 1. Database — Neon

1. Sign up at [neon.tech](https://neon.tech) and create a project (pick the
   region closest to your users; `eu-central` or `us-east` are fine for Ghana).
2. Neon creates a database automatically. Copy the **pooled** connection
   string from the dashboard — it looks like:

   ```
   postgresql://USER:PASSWORD@ep-xxx-pooler.REGION.aws.neon.tech/neondb?sslmode=require
   ```

   Use the **pooled** URL (the host contains `-pooler`). Render's free tier
   recycles connections, and the pooled endpoint handles that better.

3. Load the schema and data **from your machine**, pointing the existing
   scripts at Neon:

   ```bash
   cd backend
   DATABASE_URL="postgresql://...neon.tech/neondb?sslmode=require" npm run db:rebuild
   ```

   That runs schema → seed → spreadsheet merge, and should end with:

   ```
   Database now holds: 31 herbs, 38 drugs, 119 interactions, 19 references.
   ```

`src/db.js` enables TLS automatically for any non-local host, so the same
scripts work against Neon and your local Postgres without code changes.

> **Note on `pg_trgm`:** `schema.sql` runs `CREATE EXTENSION IF NOT EXISTS
> pg_trgm`, which Neon permits. Fuzzy search therefore works with no extra
> setup. If the extension ever fails to create, the "Did you mean…?" queries
> are the only thing that breaks.

---

## 2. Backend — Render

1. At [render.com](https://render.com) choose **New → Web Service** and connect
   the GitHub repository.
2. Configure:

   | Setting | Value |
   |---------|-------|
   | Root Directory | `backend` |
   | Runtime | Node |
   | Build Command | `npm install` |
   | Start Command | `npm start` |
   | Instance Type | Free |

3. Add environment variables:

   | Key | Value |
   |-----|-------|
   | `DATABASE_URL` | the Neon pooled connection string |
   | `AI_PROVIDER` | `gemini` |
   | `GEMINI_API_KEY` | your key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey) |
   | `GEMINI_MODEL` | `gemini-3.5-flash-lite` |
   | `JWT_SECRET` | a long random string — generate with `openssl rand -hex 32` |
   | `CORS_ORIGIN` | *(leave blank for now — filled in at step 4)* |

   `JWT_SECRET` signs account sessions. It **must** be set on a deployed
   instance: without it the server falls back to a known development value,
   which would let anyone mint a valid session token. Changing it later signs
   every user out, which is also how you revoke all sessions at once.

   Accounts live in the same Neon database. Apply their schema once with:

   ```bash
   cd backend
   DATABASE_URL="postgresql://...neon.tech/neondb?sslmode=require" npm run db:auth
   ```

   It is additive and idempotent, so it is safe to re-run and — unlike
   `db:rebuild` — it never drops anything.

   Do **not** set `PORT`; Render provides it and `server.js` already reads
   `process.env.PORT`.

4. Deploy, then confirm:

   ```bash
   curl https://YOUR-SERVICE.onrender.com/api/health
   ```

   Expected:

   ```json
   {"status":"ok","service":"HerbSafe API",
    "assistant":{"provider":"gemini","model":"gemini-3.5-flash-lite"}}
   ```

   If `assistant.provider` reads `none`, the API key variable did not save.

---

## 3. Frontend — Vercel

1. At [vercel.com](https://vercel.com) choose **Add New → Project** and import
   the same repository.
2. Configure:

   | Setting | Value |
   |---------|-------|
   | Root Directory | `frontend` |
   | Framework Preset | Vite (detected) |
   | Build Command | `npm run build` (default) |
   | Output Directory | `dist` (default) |

3. Add one environment variable:

   | Key | Value |
   |-----|-------|
   | `VITE_API_URL` | `https://YOUR-SERVICE.onrender.com/api` |

   The `/api` suffix matters — `services/api.js` appends paths directly to it.

   Vite inlines `VITE_*` variables **at build time**, so changing this value
   later requires a redeploy, not just a restart.

4. Deploy. `frontend/vercel.json` is already committed and handles SPA
   routing — without its rewrite rule, refreshing `/chat` would return a 404.

---

## 4. Close the loop — CORS

Back in Render, set:

```
CORS_ORIGIN=https://YOUR-PROJECT.vercel.app
```

and redeploy the service.

Until this is set the API accepts requests from **any** origin. That is
deliberate for local development, but a deployed API should name its frontend
explicitly. Multiple origins are comma-separated, which is useful if you want
to keep local development working against the hosted API:

```
CORS_ORIGIN=https://YOUR-PROJECT.vercel.app,http://localhost:5173
```

Note that Vercel gives every preview deployment its own URL, so preview builds
will not be able to call the API unless you add their domains too.

---

## 5. Verify the deployment

```bash
# API is up and knows its provider
curl https://YOUR-SERVICE.onrender.com/api/health

# The rule engine path (no AI involved)
curl "https://YOUR-SERVICE.onrender.com/api/interactions/check?herb=Moringa&drug=Metformin"

# The assistant path
curl -X POST https://YOUR-SERVICE.onrender.com/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"sessionId":"test","message":"Can I take Moringa with Metformin?"}'
```

Then in the browser:

1. Open the Vercel URL — the checker should load with its example combinations.
2. Run a check; confirm a severity card appears.
3. Open **Ask HerbSafe** and send a message.
4. Refresh the page while on `/chat` — it must reload, not 404.

---

## Things that will bite you

**Render's free tier sleeps.** After ~15 minutes idle the service spins down,
and the next request takes roughly 50 seconds.

The frontend already handles this without showing an error:

- `wakeBackend()` runs in `main.jsx` **before the first render**, so the server
  begins booting the moment someone opens the site rather than when they press
  a button.
- Any request made while the server is still starting is **queued and retried**
  through the connection failures and 502/503s a booting instance returns,
  instead of failing.
- A banner reads *"Getting things ready…"* with a live counter, and disappears
  by itself once the API answers. It only appears if the wait exceeds 1.2s, so a
  warm visit never sees it.

  The user-facing copy deliberately says nothing about servers, hosting tiers or
  infrastructure — that is our concern, not theirs, and naming it invites doubt
  about the product. If you change this wording, keep it neutral: the same rule
  applies to the error strings in `services/api.js`.

That covers the visitor who arrives while the service is asleep. It cannot
prevent the sleep itself — nothing running in the browser can, because the site
has to be *open* for its code to run. To stop the instance sleeping at all, ping
the health endpoint from outside:

- **UptimeRobot** (free) — add an HTTP monitor for
  `https://YOUR-SERVICE.onrender.com/api/health` at a 5–10 minute interval.
- **GitHub Actions** — a scheduled workflow running `curl` on the same URL.

Either keeps the instance warm continuously. For a viva, the simplest
insurance is still to open the health endpoint a minute before you present.

**Neon autosuspends too**, but wakes in about a second — not a practical issue.

**AI quotas are per day.** The assistant already degrades to deterministic
database answers when the provider is rate-limited, so the chat keeps working
with terser wording rather than failing. If a hosted demo starts returning
short template-style replies, that is what has happened — check the Render
logs for `falling back to stored text`.

**The `VITE_API_URL` is baked in at build time.** If the frontend still calls
`localhost:4000` after deployment, the variable was missing during the build;
set it and redeploy.

**Rotate any key that has been shared.** `backend/.env` is gitignored, but if a
key was ever pasted into a commit, an issue, or a screenshot, treat it as
public and generate a new one.

---

## Cost

All three services stay within free tiers for this workload. Neon's free
project and Render's free web service have no time limit; Vercel's Hobby plan
covers personal and academic projects. The only paid upgrade worth considering
is Render's cheapest paid instance, purely to remove the cold-start delay.
