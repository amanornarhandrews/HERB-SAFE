import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { groupByDay } from './ChatSidebar';
import AuthDialog from './AuthDialog';
import './MobileNavDrawer.css';

// Mirrors the herb-drug severity -> color mapping already used on the
// homepage (Home.jsx), so a replayed check reads the same way in the drawer.
const SEVERITY_TONE = { S001: 'low', S002: 'moderate', S003: 'high', S004: 'contra', S005: 'unknown' };

/**
 * The single mobile-only place for history/navigation. It owns no thread or
 * checker state itself - Chat.jsx and Home.jsx keep that. Selecting a row
 * here navigates to the right page with router state; each page has a small
 * effect (see Chat.jsx / Home.jsx) that forwards that intent into its own
 * existing loader function (openConversation / startNewChat / replayCheck).
 */
export default function MobileNavDrawer({ open, onClose, language, setLanguage, theme, toggleTheme }) {
  const { user, isGuest } = useAuth();
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [recent, setRecent] = useState([]);
  const [checksLoading, setChecksLoading] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const refreshConversations = useCallback(async () => {
    if (!user) {
      setConversations([]);
      return;
    }
    setChatLoading(true);
    try {
      setConversations(await api.listConversations());
    } catch {
      /* history is a bonus - never block navigation because it failed to load */
    } finally {
      setChatLoading(false);
    }
  }, [user]);

  const refreshChecks = useCallback(async () => {
    if (!user) {
      setRecent([]);
      return;
    }
    setChecksLoading(true);
    try {
      setRecent(await api.listChecks());
    } catch {
      /* same - the checker itself does not depend on this */
    } finally {
      setChecksLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshConversations();
    refreshChecks();
  }, [refreshConversations, refreshChecks]);

  function goToNewChat() {
    onClose();
    navigate('/chat', { state: { newChat: true, ts: Date.now() } });
  }

  function openConversation(id) {
    onClose();
    navigate('/chat', { state: { openConversationId: id, ts: Date.now() } });
  }

  async function deleteConversation(id) {
    try {
      await api.deleteConversation(id);
      setConversations((list) => list.filter((c) => c.id !== id));
    } catch {
      /* leave the row in place if the delete failed */
    }
  }

  function openCheck(entry) {
    onClose();
    navigate('/', { state: { replayCheckEntry: entry, ts: Date.now() } });
  }

  async function clearChecks() {
    try {
      await api.clearChecks();
    } catch {
      /* fall through - still clear locally so the UI does not feel stuck */
    }
    setRecent([]);
  }

  return (
    <>
      {open && <div className="mobile-drawer__scrim" onClick={onClose} aria-hidden="true" />}

      <aside className={`mobile-drawer${open ? ' is-open' : ''}`} aria-label="History and settings">
        <div className="mobile-drawer__head">
          <span className="mobile-drawer__title">HerbSafe</span>
          <button
            type="button"
            className="mobile-drawer__close"
            onClick={onClose}
            aria-label="Close menu"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <button type="button" className="mobile-drawer__new-chat" onClick={goToNewChat}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          New chat
        </button>

        <div className="mobile-drawer__scroll">
          {/* -------------------------------------------------------- chat history */}
          <section className="mobile-drawer__history" aria-label="Chat history">
            <p className="mobile-drawer__history-title">Chat History</p>

            {isGuest ? (
              <div className="mobile-drawer__empty">
                <p className="mobile-drawer__empty-title">Your chats aren&rsquo;t saved</p>
                <p>Sign in to keep your conversations and come back to them later.</p>
                <button type="button" onClick={() => setAuthOpen(true)}>
                  Sign in
                </button>
              </div>
            ) : chatLoading ? (
              <div className="mobile-drawer__skeletons" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="hs-skeleton" style={{ height: 34 }} />
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="mobile-drawer__empty">
                <p className="mobile-drawer__empty-title">No saved chats yet</p>
                <p>Ask a question and it will appear here.</p>
              </div>
            ) : (
              groupByDay(conversations).map(([label, list]) => (
                <div key={label} className="mobile-drawer__history-group">
                  <p className="mobile-drawer__group-label">{label}</p>
                  {list.map((c) => (
                    <div key={c.id} className="mobile-drawer__history-item">
                      <button
                        type="button"
                        className="mobile-drawer__history-item-title"
                        onClick={() => openConversation(c.id)}
                      >
                        {c.title}
                      </button>
                      <button
                        type="button"
                        className="mobile-drawer__history-item-delete"
                        onClick={() => deleteConversation(c.id)}
                        aria-label={`Delete "${c.title}"`}
                        title="Delete"
                      >
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                          <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              ))
            )}
          </section>

          {/* ------------------------------------------------------- check history */}
          <section className="mobile-drawer__history" aria-label="Check history">
            <div className="mobile-drawer__history-head">
              <p className="mobile-drawer__history-title">Check History</p>
              {user && recent.length > 0 && (
                <button type="button" className="mobile-drawer__clear" onClick={clearChecks}>
                  Clear
                </button>
              )}
            </div>

            {isGuest ? (
              <div className="mobile-drawer__empty">
                <p className="mobile-drawer__empty-title">Checks aren&rsquo;t saved</p>
                <p>Sign in to keep a record of what you&rsquo;ve checked.</p>
                <button type="button" onClick={() => setAuthOpen(true)}>
                  Sign in
                </button>
              </div>
            ) : checksLoading ? (
              <div className="mobile-drawer__skeletons" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="hs-skeleton" style={{ height: 34 }} />
                ))}
              </div>
            ) : recent.length === 0 ? (
              <div className="mobile-drawer__empty">
                <p className="mobile-drawer__empty-title">No checks yet</p>
                <p>Run a herb-drug check and it will appear here.</p>
              </div>
            ) : (
              <div className="mobile-drawer__check-list">
                {recent.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    className={`mobile-drawer__check-item tone-${SEVERITY_TONE[entry.severityId] || 'none'}`}
                    onClick={() => openCheck(entry)}
                  >
                    <span className="mobile-drawer__check-dot" aria-hidden="true" />
                    <span className="mobile-drawer__check-pair">
                      {entry.herbName} <i aria-hidden="true">+</i> {entry.drugName}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* ---------------------------------------------------- language + theme */}
        <div className="mobile-drawer__bottom">
          <div className="mobile-drawer__section">
            <p className="mobile-drawer__section-label">
              <span className="mobile-drawer__icon" aria-hidden="true">🌐</span>
              Language
            </p>
            <div className="mobile-drawer__language-toggle">
              <button
                type="button"
                className={language === 'en' ? 'active' : ''}
                onClick={() => setLanguage('en')}
              >
                EN
              </button>
              <button
                type="button"
                className={language === 'tw' ? 'active' : ''}
                onClick={() => setLanguage('tw')}
              >
                TW
              </button>
            </div>
          </div>

          <div className="mobile-drawer__section">
            <p className="mobile-drawer__section-label">
              <span className="mobile-drawer__icon" aria-hidden="true">
                {theme === 'dark' ? '🌙' : '☀️'}
              </span>
              Theme
            </p>
            <button type="button" className="mobile-drawer__theme-btn" onClick={toggleTheme}>
              Switch to {theme === 'dark' ? 'light' : 'dark'}
            </button>
          </div>
        </div>
      </aside>

      <AuthDialog open={authOpen} initialMode="signup" onClose={() => setAuthOpen(false)} />
    </>
  );
}
