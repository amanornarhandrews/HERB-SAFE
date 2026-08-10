const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

/**
 * COLD STARTS
 * On a free hosting tier the API sleeps after a period of inactivity and takes
 * up to a minute to come back. Three things happen here so that a visitor
 * never meets a raw failure:
 *
 *   1. `wakeBackend()` is fired the moment the app loads, so the server starts
 *      booting while the user is still reading the page.
 *   2. Real requests wait for that wake-up to finish instead of racing it, and
 *      retry through the 502/503/timeout responses a booting service returns.
 *   3. The status is published so the UI can say "starting the server" rather
 *      than showing a spinner that looks broken.
 */

/* ------------------------------------------------------------------ session */

const TOKEN_KEY = 'herbsafe-token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null; // private browsing with storage disabled
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable - the session simply will not persist */
  }
}

/** Signed-in requests carry a bearer token; guests send nothing extra. */
function authHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

const WAKE_TIMEOUT_MS = 90_000; // free instances can take ~50s; leave headroom
const SLOW_THRESHOLD_MS = 1_200; // only announce a cold start if it is actually slow
const RETRY_DELAYS_MS = [1_000, 2_000, 3_000, 5_000, 5_000, 8_000, 8_000, 10_000, 10_000, 10_000, 10_000];

let status = 'unknown'; // unknown | waking | ready | unreachable
let wakePromise = null;
const listeners = new Set();

function setStatus(next) {
  if (status === next) return;
  status = next;
  listeners.forEach((fn) => fn(status));
}

export function getBackendStatus() {
  return status;
}

export function subscribeBackendStatus(fn) {
  listeners.add(fn);
  fn(status);
  return () => listeners.delete(fn);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** A booting service refuses connections or answers 502/503/504. */
function isColdStartFailure(error, response) {
  if (response) return [502, 503, 504, 522, 524].includes(response.status);
  return true; // network-level failure: refused, DNS, aborted
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 20_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Pings the health endpoint until the API answers. Safe to call repeatedly -
 * every caller shares the same in-flight attempt.
 */
export function wakeBackend() {
  if (wakePromise) return wakePromise;

  wakePromise = (async () => {
    const startedAt = Date.now();
    // Stay quiet unless the wait is long enough to be worth explaining.
    const slowTimer = setTimeout(() => {
      if (status !== 'ready') setStatus('waking');
    }, SLOW_THRESHOLD_MS);

    try {
      for (let attempt = 0; ; attempt++) {
        try {
          const res = await fetchWithTimeout(`${BASE_URL}/health`, { method: 'GET' }, 15_000);
          if (res.ok) {
            setStatus('ready');
            return true;
          }
          if (!isColdStartFailure(null, res)) {
            // A 4xx means the server is awake and simply disagreed with us.
            setStatus('ready');
            return true;
          }
        } catch {
          // fall through to the retry decision below
        }

        if (Date.now() - startedAt > WAKE_TIMEOUT_MS) {
          setStatus('unreachable');
          return false;
        }
        await sleep(RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)]);
      }
    } finally {
      clearTimeout(slowTimer);
    }
  })();

  return wakePromise;
}

async function request(path, options = {}) {
  // Queue behind the initial wake-up so the first real action does not race a
  // booting server. Once awake this resolves instantly.
  if (status !== 'ready') await wakeBackend();

  let lastError;
  for (let attempt = 0; attempt < 4; attempt++) {
    let res;
    try {
      res = await fetchWithTimeout(
        `${BASE_URL}${path}`,
        {
          ...options,
          headers: { 'Content-Type': 'application/json', ...authHeaders(), ...(options.headers || {}) },
        },
        30_000
      );
    } catch (err) {
      // Network-level failure: the instance may have dropped back to sleep.
      lastError = new Error('Still getting things ready. Please try again in a moment.');
      setStatus('waking');
      await sleep(RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)]);
      continue;
    }

    if (isColdStartFailure(null, res) && attempt < 3) {
      setStatus('waking');
      await sleep(RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)]);
      continue;
    }

    setStatus('ready');
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || `Request failed with status ${res.status}`);
    return body;
  }

  setStatus('unreachable');
  throw lastError || new Error('HerbSafe is taking longer than usual. Please try again in a moment.');
}

export const api = {
  listHerbs: async () => (await request('/herbs')).herbs,
  listDrugs: async () => (await request('/drugs')).drugs,

  // Returns { match, suggestions } - match is an exact hit, suggestions are fuzzy candidates
  searchHerbs: (term) => request(`/herbs/search/${encodeURIComponent(term)}`),
  searchDrugs: (term) => request(`/drugs/search/${encodeURIComponent(term)}`),

  getHerb: (identifier) => request(`/herbs/${encodeURIComponent(identifier)}`),
  getDrug: (identifier) => request(`/drugs/${encodeURIComponent(identifier)}`),

  // herbIdentifier / drugIdentifier can be a herb_id/drug_id or an exact name - the
  // Rule-Based Interaction Engine resolves either.
  checkInteraction: (herbIdentifier, drugIdentifier) =>
    request(`/interactions/check?herb=${encodeURIComponent(herbIdentifier)}&drug=${encodeURIComponent(drugIdentifier)}`),

  // sessionId groups multi-turn slot-filling server-side (see backend routes/chat.js).
  // conversationId is only meaningful when signed in; it threads saved history.
  // sendChatMessage: (sessionId, message, conversationId) =>
  //   request('/chat', { method: 'POST', body: JSON.stringify({ sessionId, message, conversationId }) }),

sendChatMessage: (
  sessionId,
  message,
  conversationId,
  language
) =>
request('/chat', {
  method: 'POST',
  body: JSON.stringify({
    sessionId,
    message,
    conversationId,
    language,
  }),
}),

  // -------------------------------------------------------------- accounts
  register: (email, password, displayName) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password, displayName }) }),
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => request('/auth/me'),

  // --------------------------------------------------------------- history
  listConversations: async () => (await request('/history/conversations')).conversations,
  getConversation: (id) => request(`/history/conversations/${id}`),
  deleteConversation: (id) => request(`/history/conversations/${id}`, { method: 'DELETE' }),
  renameConversation: (id, title) =>
    request(`/history/conversations/${id}`, { method: 'PATCH', body: JSON.stringify({ title }) }),
  listChecks: async () => (await request('/history/checks')).checks,
  clearChecks: () => request('/history/checks', { method: 'DELETE' }),
  deleteCheck: (id) => request(`/history/checks/${id}`, { method: 'DELETE' }),
};
