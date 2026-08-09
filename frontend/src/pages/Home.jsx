import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AutocompleteInput from '../components/AutocompleteInput';
import InteractionResultCard from '../components/InteractionResultCard';
// import { useAuth } from '../context/AuthContext';

import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { api } from '../services/api';
import './Home.css';

const SEVERITY_TONE = { S001: 'low', S002: 'moderate', S003: 'high', S004: 'contra', S005: 'unknown' };

// Concrete starting points. A blank two-field form gives a first-time user no
// idea what the database contains, so the empty state offers real combinations
// that span the severity range rather than describing the tool in prose.
const EXAMPLES = [
  { herb: 'Moringa', drug: 'Glucophage' },
  { herb: 'Griffonia', drug: 'Zoloft' },
  { herb: 'Aloe Vera', drug: 'Lasix' },
  { herb: 'Turmeric', drug: 'Coumadin' },
];

const TIPS = [
  'Use the exact herb or medication name where possible.',
  'Read both the effect and the recommendation, not just the severity.',
  'Confirm anything above Low risk with a qualified clinician.',
];

function ResultSkeleton() {
  return (
    <div className="home__skeleton" aria-hidden="true">
      <div className="home__skeleton-head">
        <div>
          <span className="hs-skeleton" style={{ width: 120, height: 12 }} />
          <span className="hs-skeleton" style={{ width: 260, height: 26, marginTop: 12 }} />
          <span className="hs-skeleton" style={{ width: 170, height: 12, marginTop: 10 }} />
        </div>
        <span className="hs-skeleton" style={{ width: 96, height: 76, borderRadius: 16 }} />
      </div>
      <div className="home__skeleton-chips">
        <span className="hs-skeleton" style={{ width: 130, height: 30, borderRadius: 999 }} />
        <span className="hs-skeleton" style={{ width: 160, height: 30, borderRadius: 999 }} />
      </div>
      <span className="hs-skeleton" style={{ width: '100%', height: 14 }} />
      <span className="hs-skeleton" style={{ width: '88%', height: 14 }} />
      <span className="hs-skeleton" style={{ width: '100%', height: 52, borderRadius: 12 }} />
    </div>
  );
}


export default function Home() {
// export default function Home() {
// export default function Home({ language }) {


  // const { user } = useAuth();
  const { user } = useAuth();
  const { language } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  console.log("Current language:", language);

  const [herb, setHerb] = useState(null);
  const [drug, setDrug] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [recent, setRecent] = useState([]);
  const resultRef = useRef(null);

  const ready = Boolean(herb && drug);

  // Saved checks belong to an account; guests simply have none.
  const refreshRecent = useCallback(async () => {
    if (!user) {
      setRecent([]);
      return;
    }
    try {
      setRecent(await api.listChecks());
    } catch {
      /* the checker itself does not depend on this */
    }
  }, [user]);

  useEffect(() => {
    refreshRecent();
  }, [refreshRecent]);

  // MobileNavDrawer can't reach into this page's state directly, so tapping
  // a Check History row there navigates here with router state instead;
  // this just forwards that intent into the existing replayCheck below.
  useEffect(() => {
    const entry = location.state?.replayCheckEntry;
    if (!entry) return;
    replayCheck(entry);
    // Consume the intent once so it doesn't replay on a later re-render.
    navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  async function searchHerbs(term) {
    const { match, suggestions } = await api.searchHerbs(term);
    return match ? [match, ...suggestions.filter((s) => s.herb_id !== match.herb_id)] : suggestions;
  }

  async function searchDrugs(term) {
    const { match, suggestions } = await api.searchDrugs(term);
    return match ? [match, ...suggestions.filter((s) => s.drug_id !== match.drug_id)] : suggestions;
  }

  async function runCheck(herbEntity, drugEntity) {
    setLoading(true);
    setError(null);
    try {
      const res = await api.checkInteraction(herbEntity.herb_id, drugEntity.drug_id);
      setResult(res);
      refreshRecent();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  /** Re-run a saved check straight from the history list. */
  async function replayCheck(entry) {
    setLoading(true);
    setError(null);
    try {
      const [{ herb: h }, { drug: d }] = await Promise.all([
        api.getHerb(entry.herbId || entry.herbName),
        api.getDrug(entry.drugId || entry.drugName),
      ]);
      setHerb(h);
      setDrug(d);
      await runCheck(h, d);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  function handleCheck() {
    if (ready) runCheck(herb, drug);
  }

  // An example fills both fields and runs the check in one click.
  async function useExample(example) {
    setLoading(true);
    setError(null);
    try {
      const [{ herb: h }, { drug: d }] = await Promise.all([
        api.getHerb(example.herb),
        api.getDrug(example.drug),
      ]);
      setHerb(h);
      setDrug(d);
      await runCheck(h, d);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  function clearAll() {
    setHerb(null);
    setDrug(null);
    setResult(null);
    setError(null);
  }

  // Bring the result into view once it lands - on smaller screens it is below the fold.
  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [result]);

  return (
    <div className="home">
      {/* The task itself leads the page. Context is one line, not a hero block. */}
      <header className="home__intro">
        <h1>Check a herb&#8209;drug combination</h1>
        <p>
          Pick a herbal medicine and a medication to see documented interactions, severity, and
          what to do about it.
        </p>
      </header>

      <section className="home__search" aria-label="Interaction checker">
        <div className="home__fields">
          <AutocompleteInput
            label="Herbal medicine"
            placeholder="e.g. Moringa, Sobolo, Ginger"
            icon="🌿"
            onSearch={searchHerbs}
            onSelect={setHerb}
            selected={herb}
            idKey="herb_id"
            nameKey="herb_name"
          />
          <span className="home__fields-join" aria-hidden="true">
            +
          </span>
          <AutocompleteInput
            label="Medication"
            placeholder="e.g. Metformin, Warfarin"
            icon="💊"
            onSearch={searchDrugs}
            onSelect={setDrug}
            selected={drug}
            idKey="drug_id"
            nameKey="drug_name"
          />
          <button
            className={`home__check-btn${ready && !loading ? ' is-ready' : ''}`}
            onClick={handleCheck}
            disabled={!ready || loading}
          >
            {loading ? (
              <>
                <span className="home__btn-spinner" aria-hidden="true" />
                Checking&hellip;
              </>
            ) : (
              <>
                Check
                <span className="home__btn-arrow" aria-hidden="true">
                  →
                </span>
              </>
            )}
          </button>
        </div>

        <div className="home__search-foot">
          <p className="home__status">
            {ready
              ? 'Ready to check.'
              : herb || drug
                ? `Now choose a ${herb ? 'medication' : 'herbal medicine'}.`
                : 'Start typing in either field.'}
          </p>
          {(herb || drug || result) && (
            <button type="button" className="home__clear" onClick={clearAll}>
              Clear
            </button>
          )}
        </div>
      </section>

      {error && (
        <p className="home__error" role="alert">
          <span aria-hidden="true">!</span>
          {error}
        </p>
      )}

      <section className="home__result" ref={resultRef} aria-live="polite">
        {loading && <ResultSkeleton />}

        {!loading && result && (
          <InteractionResultCard
            result={result}
            language={language}
          />
        )}

        {/* Empty state doubles as onboarding: real combinations to try. */}
        {!loading && !result && (
          <div className="home__empty">
            <p className="home__empty-label">Or try one of these</p>
            <div className="home__examples">
              {EXAMPLES.map((ex, i) => (
                <button
                  key={`${ex.herb}-${ex.drug}`}
                  type="button"
                  onClick={() => useExample(ex)}
                  style={{ '--i': i }}
                >
                  <span className="home__example-pair">
                    {ex.herb} <i aria-hidden="true">+</i> {ex.drug}
                  </span>
                  <span className="home__example-go" aria-hidden="true">
                    →
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Saved checks, for signed-in users only. */}
      {user && recent.length > 0 && (
        <section className="home__recent" aria-label="Recent checks">
          <div className="home__recent-head">
            <p className="home__recent-label">Your recent checks</p>
            <button
              type="button"
              onClick={async () => {
                await api.clearChecks().catch(() => {});
                setRecent([]);
              }}
            >
              Clear
            </button>
          </div>
          <div className="home__recent-list">
            {recent.slice(0, 8).map((entry) => (
              <button
                key={entry.id}
                type="button"
                className={`home__recent-item tone-${SEVERITY_TONE[entry.severityId] || 'none'}`}
                onClick={() => replayCheck(entry)}
              >
                <span className="home__recent-dot" aria-hidden="true" />
                <span className="home__recent-pair">
                  {entry.herbName} <i aria-hidden="true">+</i> {entry.drugName}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Guidance sits after the task, where it informs rather than blocks. */}
      <aside className="home__tips">
        {TIPS.map((tip) => (
          <p key={tip}>{tip}</p>
        ))}
      </aside>
    </div>
  );
}
