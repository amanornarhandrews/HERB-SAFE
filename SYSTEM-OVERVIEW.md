# HerbSafe — System Overview

A web application that checks whether a Ghanaian herbal medicine and an
orthodox drug are safe to take together, and explains the answer in plain
English or Twi.

The guiding architectural rule is **AI as interface, not decision-maker**: a
deterministic rule engine owns every clinical fact, and the language model is
allowed only to read the user's question and rephrase verified results.

---

## 1. Functionality

| # | Feature | Description |
|---|---------|-------------|
| 1 | Interaction checker | Select a herb and a medication; get severity, effect, mechanism, recommendation, and a literature source. |
| 2 | Conversational assistant | Ask in free text ("Can I take Moringa with Metformin?"), including multi-turn slot filling ("Is Sobolo safe?" → "Which medication?" → "Warfarin"). |
| 3 | Fuzzy search | Misspellings resolve to real entries via trigram matching ("morin" → Moringa), with "Did you mean…?" suggestions. |
| 4 | Educational lookup | "What is Prekese used for?" returns the stored herb or drug record. |
| 5 | Bilingual output | English and Twi. Twi safety text is curated in the database, not machine-translated. |
| 6 | Progressive Web App | Installable, with manifest, service worker and icons. |
| 7 | Presentation | Light/dark theme, responsive to mobile, motion throughout. |

---

## 2. Technology stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18.3, Vite 5.4, React Router 6.26, `vite-plugin-pwa` |
| Styling | Hand-written CSS built on a design-token system — no UI framework |
| Backend | Node.js, Express 4.19 (CommonJS) |
| Database | PostgreSQL 16 with the `pg_trgm` extension, accessed through the `pg` connection pool |
| AI provider | Provider-agnostic. Google Gemini (`gemini-3.5-flash-lite`) by default; Groq (`openai/gpt-oss-20b`) as an alternative |
| Data import | `xlsx` for merging the curated spreadsheet into the database |

Both AI providers run on their free tiers, and the assistant is designed to
keep working when those limits are reached (see §6).

---

## 3. Data model

Five tables: `herb`, `drug`, `severity`, `reference`, `interaction`.

```
herb ──┐
       ├──< interaction >── severity
drug ──┘         │
                 └──── reference
```

Current contents:

| Table | Rows |
|-------|------|
| herb | 31 |
| drug | 38 |
| interaction | 119 |
| reference | 19 |
| severity | 5 |

`interaction` is unique on `(herb_id, drug_id)` — one verified record per
combination — and carries both English and Twi text plus an `evidence_level`
that makes uncertainty visible in the UI rather than hiding it.

### Severity levels

| ID | Name | Rank | UI |
|----|------|------|----|
| S001 | Low | 1 | Low Risk |
| S002 | Moderate | 2 | Use with Caution |
| S003 | High | 3 | High Risk |
| S004 | Contraindicated | 4 | Do Not Use Together |
| S005 | Insufficient Data | **0** | Not Enough Evidence |

*Insufficient Data* is an absence of evidence, not a point on the severity
scale, so it is ranked 0 and can never sort above Contraindicated. The UI
renders it as an empty dashed dial with a question mark — never as a
low/green reading, which would tell a user a combination is safer than the
data supports.

### How the database is built

Two layers, in order:

1. `seed.js` — the base 20 herbs, 30 drugs and 46 interactions, with curated
   Twi translations.
2. `importXlsx.js` — merges the curated spreadsheet on top.

The spreadsheet reuses the same ID space as the seed with **different
meanings** (its `H001` is Neem; the seed's `H001` is Moringa), so the import
matches entities by *name* — English, local/Twi, and generic drug names — and
allocates fresh IDs for anything unmatched. Importing by ID would silently
attach every interaction to the wrong herb and drug. The import is idempotent.

---

## 4. Backend API

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/health` | Status, plus the active AI provider and model |
| GET | `/api/herbs` | List all herbs |
| GET | `/api/herbs/search/:term` | Fuzzy match + suggestions |
| GET | `/api/herbs/:identifier` | Full herb record, by ID or exact name |
| GET | `/api/drugs` | List all drugs |
| GET | `/api/drugs/search/:term` | Fuzzy match + suggestions |
| GET | `/api/drugs/:identifier` | Full drug record |
| GET | `/api/interactions/check?herb=&drug=` | Rule-engine lookup — no AI involved |
| POST | `/api/chat` | Assistant turn: `{ sessionId, message }` |

`herb` / `drug` / `identifier` accept either a database ID (`H001`) or an
exact name (`Moringa`); `ruleEngine.js` resolves both.

---

## 5. How it works

### The safety boundary

`ruleEngine.js` is the **only** module that reads or evaluates interaction
data. It implements four rules:

1. **Validate input** — resolve the herb and drug, or return suggestions.
2. **Interaction found** — return the verified record.
3. **Not found** — say so explicitly, without implying safety.
4. **Severity evaluation** — attach the severity band and its guidance text.

`aiAssistant.js` never decides anything. It has exactly two jobs: convert a
sentence into `{ intent, herbName, drugName, language }`, and rewrite an
already-verified record into friendly prose. Its system prompt forbids adding
any fact not present in the supplied record.

### Path A — direct search (no AI)

```
Home page → /api/herbs/search + /api/drugs/search   (pg_trgm fuzzy match)
          → user selects both
          → /api/interactions/check
          → ruleEngine (Rules 1–4)
          → severity-coded result card
```

### Path B — conversational assistant

```
POST /api/chat
  → intent extraction        (deterministic first, model when ambiguous)
  → session slot-filling     (in-memory Map, 30-minute TTL)
  → ruleEngine (Rules 1–4)   ← all facts come from here
  → explanation step         (model rewrites the verified record; cached)
  → reply + structured result rendered as a card in the chat
```

The AI brackets the rule engine on both sides but never replaces it.

---

## 6. Resilience of the assistant

Free tiers are metered per minute and per day, so the assistant is built to
lose the model without losing the feature.

1. **Hybrid NLU.** `nluFallback.js` matches herb and drug names directly
   against the database first. Most real phrasings ("is bitter leaf ok with
   amlodipine") never need an API call; the model is spent only on messages
   the string match cannot resolve — paraphrase, misspellings, pronouns.
2. **Reply cache and concurrency gate.** A verified record's explanation is
   stable, so it is reused; simultaneous requests are queued rather than fired
   in parallel into a per-minute limit.
3. **Retry with backoff** on transient errors, honouring the provider's own
   retry hint.
4. **Deterministic wording.** If the provider is rate-limited, misconfigured,
   or absent entirely, replies are composed from stored database text. They
   read more tersely, but the herb, drug, severity and recommendation stay
   correct.

**The chat works with no API key at all.**

This matters beyond robustness: a rate limit must never surface to the user as
"I didn't understand you", because that discards a question the rule engine
could have answered correctly.

---

## 7. Project layout

```
herbsafe/
├── backend/
│   ├── server.js              Express entry point
│   ├── routes/                herbs.js, drugs.js, interactions.js, chat.js
│   └── src/
│       ├── db.js              PostgreSQL connection pool
│       ├── schema.sql         Table definitions
│       ├── seed.js            Base dataset with Twi translations
│       ├── importXlsx.js      Name-based merge of the curated spreadsheet
│       ├── setupDb.js         Applies schema.sql
│       ├── ruleEngine.js      Rules 1–4 — the only evaluator of interaction data
│       ├── aiAssistant.js     Provider-agnostic NLU + explanation
│       └── nluFallback.js     Deterministic, database-backed intent extraction
└── frontend/
    └── src/
        ├── pages/             Home.jsx (search + results), Chat.jsx (assistant)
        ├── components/        AutocompleteInput, SeverityGauge,
        │                      InteractionResultCard, Layout
        ├── hooks/useTheme.js  Light/dark theme, follows OS until overridden
        └── services/api.js    Backend API client
```

---

## 8. Running the system

```bash
# Database (PostgreSQL must be running)
cd backend
npm install
npm run db:rebuild        # schema → seed → spreadsheet merge
npm run dev               # API on http://localhost:4001

# Frontend
cd frontend
npm install
npm run dev               # http://localhost:5173
```

`npm run db:rebuild` is the fastest way back to a known-good dataset;
`db:import` alone is safe to re-run after editing the spreadsheet.

Configuration lives in `backend/.env` (see `.env.example`): `DATABASE_URL`,
`PORT`, `CORS_ORIGIN`, and the assistant settings `AI_PROVIDER`,
`GEMINI_API_KEY` / `GEMINI_MODEL`, `GROQ_API_KEY` / `GROQ_MODEL`.

---

## 9. Scope and limitations

- The dataset is a **demonstration dataset**. Entries are drawn from published
  pharmacology literature, but a real deployment needs pharmacist sign-off on
  every record. `evidence_level` and the *Insufficient Data* severity exist to
  keep that uncertainty visible.
- Chat sessions are held in an in-memory `Map`, which suits a single-instance
  academic deployment. A shared store (Redis or the database) would be needed
  before running more than one backend instance.
- The reply cache is per-process and resets on restart.
