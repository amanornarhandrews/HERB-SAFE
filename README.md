# HerbSafe — AI-Powered Herb-Drug Interaction Checker

Final-year project implementation matching the design document: a React PWA
frontend, a Node/Express API, a PostgreSQL knowledge base, a deterministic
rule-based decision engine, and an AI conversational assistant layered on
top of it. The AI never decides whether a combination is safe — it only
extracts intent from free text and rephrases verified database results.

## Project layout

```
herbsafe/
├── backend/
│   ├── server.js            Express app entry point
│   ├── routes/               herbs.js, drugs.js, interactions.js, chat.js
│   └── src/
│       ├── db.js             PostgreSQL connection pool
│       ├── schema.sql        Table definitions (herb, drug, interaction, severity, reference)
│       ├── seed.js           Seeds the base 20 herbs, 30 drugs, 46 interaction records
│       ├── importXlsx.js     Merges the curated spreadsheet on top of the seed
│       ├── setupDb.js        Applies schema.sql
│       ├── ruleEngine.js     Rules 1-4 (validate input / found / not found / severity)
│       └── aiAssistant.js    NLU (tool-call extraction) + plain-language explanation
├── frontend/                 React (Vite) Progressive Web App
│   └── src/
│       ├── pages/            Home.jsx (search + result dashboard), Chat.jsx (AI assistant)
│       ├── components/       AutocompleteInput, SeverityGauge, InteractionResultCard, Layout
│       └── services/api.js   Backend API client
└── docker-compose.yml         Local Postgres for development
```

## 1. Start Postgres

```
docker compose up -d
```

Starts Postgres 16 on `localhost:5432`, database `herbsafe`, user/password
`postgres`/`postgres` (see `docker-compose.yml`). No Docker? Point
`DATABASE_URL` in `backend/.env` at any Postgres 14+ instance instead —
the schema enables the `pg_trgm` extension itself.

## 2. Backend setup

```
cd backend
cp .env.example .env       # fill in GROQ_API_KEY (get one from console.groq.com/keys)
npm install
npm run db:setup            # applies schema.sql
npm run db:seed             # loads the base herbs/drugs/interactions
npm run db:import           # merges "HerbSafe Database new (1).xlsx" on top
npm run dev                 # starts API on http://localhost:4000
```

`npm run db:rebuild` runs those three database steps in order and is the
fastest way to get back to a known-good dataset. `db:import` is idempotent,
so re-running it after editing the spreadsheet is safe.

Health check: `GET http://localhost:4000/api/health`

### Backend endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/herbs` | List all herbs |
| GET | `/api/herbs/search/:term` | Fuzzy match + "Did you mean...?" suggestions |
| GET | `/api/herbs/:identifier` | Full herb record, by id or exact name |
| GET | `/api/drugs` | List all drugs |
| GET | `/api/drugs/search/:term` | Fuzzy match + suggestions |
| GET | `/api/drugs/:identifier` | Full drug record |
| GET | `/api/interactions/check?herb=&drug=` | Rule-engine lookup (Rules 1-4) — the direct Search Interface path, no AI involved |
| POST | `/api/chat` | AI assistant turn: `{ sessionId, message }` → NLU → rule engine → plain-language reply |

`herb`/`drug`/`identifier` accept either the database ID (`H001`) or an
exact name (`Moringa`) — `ruleEngine.js` resolves both.

## 3. Frontend setup

```
cd frontend
cp .env.example .env       # points VITE_API_URL at the backend
npm install
npm run dev                 # http://localhost:5173
```

`npm run build` produces an installable PWA in `frontend/dist/` (manifest,
service worker, and icons are already wired up).

## Design notes for the report / defense

- **Separation of concerns**: `ruleEngine.js` is the only module that reads
  or evaluates interaction data. `aiAssistant.js` receives only
  already-verified results and its system prompt explicitly forbids adding
  facts not present in the supplied record — this is the "AI as interface,
  not decision-maker" architecture from the design document, and it's a
  good thing to point at directly in a viva.
- **Structured extraction, not free-text JSON parsing**: `aiAssistant.js`
  uses Groq's JSON-schema structured output for the NLU
  step, so the model is constrained to return valid JSON matching the
  intent/herb/drug shape rather than being asked to hand-write JSON.
- **Runs on a free tier, and survives running out of it**: the assistant
  supports two free providers, chosen with `AI_PROVIDER` in `backend/.env`.
  Gemini (`gemini-3.5-flash-lite`) is the default; Groq
  (`openai/gpt-oss-20b`) works as an alternative. Only `aiAssistant.js`
  knows which is in use — `ruleEngine.js` and the routes are
  provider-agnostic. `GET /api/health` reports the active provider and model.
- **Graceful degradation is the important part.** Free tiers are metered per
  minute and per day, so the assistant is built to lose the model without
  losing the feature:
  1. **Hybrid NLU** — `nluFallback.js` resolves herb/drug names directly
     against the database first. Most real phrasings ("is bitter leaf ok with
     amlodipine") never need an API call at all; the model is spent only on
     messages the string match cannot resolve.
  2. **Reply cache + concurrency gate** — a verified record's explanation is
     stable, so it is reused, and simultaneous requests are queued rather than
     fired in parallel into a per-minute limit.
  3. **Deterministic wording** — if the provider is rate-limited, misconfigured,
     or absent entirely, replies are composed from stored database text. They
     read more tersely, but the herb, drug, severity and recommendation stay
     correct. **The chat works with no API key at all.**
  This matters beyond robustness: a rate limit must never surface to a user as
  "I didn't understand you", because that discards a question the rule engine
  could have answered correctly.
- **Bilingual safety**: `effect_tw` / `recommendation_tw` are curated Twi
  columns in the database, not live-translated by the LLM — mistranslating
  a safety-critical warning is a real risk, so the Twi path uses stored
  text as its primary source rather than generated text.
- **Fuzzy matching**: implemented with PostgreSQL's `pg_trgm` extension
  (deterministic, testable), not delegated to the LLM — keeps "Did you
  mean...?" behaviour consistent and easy to demo/test.
- **Session model**: `POST /api/chat` keeps multi-turn slot-filling
  ("Can I take Moringa?" → "Which medication?") server-side in an
  in-memory Map keyed by `sessionId`, with a 30-minute TTL. Fine for a
  single-instance academic deployment; swap for Redis before scaling out.
- **Dataset**: the database is built in two layers. `backend/src/seed.js`
  ships the base 20 herbs, 30 drugs, and 46 interaction records with curated
  Twi translations; `backend/src/importXlsx.js` then merges the curated
  spreadsheet on top, giving **31 herbs, 38 drugs, and 119 interactions**.
  Treat this as a demonstration dataset — a real deployment needs pharmacist
  sign-off on every record.
- **The import is a name-based merge, not an ID load**: the spreadsheet reuses
  the same ID space as the seed with different meanings (its `H001` is Neem;
  the seed's `H001` is Moringa), so importing by ID would attach every
  interaction to the wrong herb and drug. Entities are matched on English,
  local/Twi, and generic drug names, and unmatched rows are inserted under
  freshly allocated IDs. Where a pair exists in both sources the spreadsheet
  wins on the clinical fields while the existing Twi text is preserved.
- **Five severity levels**: the spreadsheet introduced *Insufficient Data*
  (`S005`), which is an absence of evidence rather than a point on the
  severity scale. It carries `severity_rank = 0` so it can never sort above
  Contraindicated, and the UI renders it as an empty dashed dial with a
  question mark — never as a low/green reading, which would tell a user a
  combination is safer than the data supports.

## Suggested next steps

1. Add unit tests for `ruleEngine.js` (Rules 1-4 are pure functions and
   easy to test in isolation — good coverage story for the report).
2. Add a herb/drug detail page in the frontend for Core Function 4
   (educational Q&A) as a standalone view, not just inside the chat.
3. Move `sessions` in `routes/chat.js` to a persistent/shared store if
   deploying more than one backend instance.
4. Expand the interaction dataset further and get a pharmacist to review
   entries before treating this as anything beyond a course project.
5. Deploy: Render/Railway for backend + Postgres, Vercel/Netlify for the
   frontend PWA.
