import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { groupByDay, DAY_GROUP_LABEL_TW } from './ChatSidebar';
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
  // Small, transient feedback for history actions that fail silently
  // otherwise (delete/clear not reaching the server).
  const [historyError, setHistoryError] = useState(null);

  function flashHistoryError(message) {
    setHistoryError(message);
    setTimeout(() => setHistoryError(null), 4000);
  }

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
      flashHistoryError(
        language === 'tw'
          ? 'Yɛrentumi mpopa nkɔmmɔbɔ yi. Yɛsrɛ wo, san yɛ bio.'
          : 'Unable to delete this conversation. Please try again.'
      );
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
      flashHistoryError(
        language === 'tw'
          ? 'Yɛrentumi mpopa wo nhwɛso ahorow no. Yɛsrɛ wo, san yɛ bio.'
          : 'Unable to clear your check history. Please try again.'
      );
      /* fall through - still clear locally so the UI does not feel stuck */
    }
    setRecent([]);
  }

  async function deleteCheck(id) {
    try {
      await api.deleteCheck(id);
      setRecent((list) => list.filter((c) => c.id !== id));
    } catch {
      flashHistoryError(
        language === 'tw'
          ? 'Yɛrentumi mpopa saa nhwɛso yi. Yɛsrɛ wo, san yɛ bio.'
          : 'Unable to delete this check. Please try again.'
      );
    }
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
            aria-label={language === 'tw' ? 'To mu' : 'Close menu'}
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
          {language === 'tw' ? 'Nkɔmmɔbɔ foforo' : 'New chat'}
        </button>

        {historyError && (
          <p className="mobile-drawer__error" role="alert">
            {historyError}
          </p>
        )}

        <div className="mobile-drawer__scroll">
          {/* -------------------------------------------------------- chat history */}
          <section className="mobile-drawer__history" aria-label="Chat history">
            <p className="mobile-drawer__history-title">
              {language === 'tw' ? 'Nkɔmmɔbɔ Abakɔsɛm' : 'Chat History'}
            </p>

            <div className="mobile-drawer__history-body">
              {isGuest ? (
                <div className="mobile-drawer__empty">
                  <p className="mobile-drawer__empty-title">
                    {language === 'tw' ? 'Wɔnkora wo nkɔmmɔbɔ' : "Your chats aren't saved"}
                  </p>
                  <p>
                    {language === 'tw'
                      ? 'Hyɛn mu na woakora wo nkɔmmɔbɔ na woasan aba abɛhwɛ bio.'
                      : 'Sign in to keep your conversations and come back to them later.'}
                  </p>
                  <button type="button" onClick={() => setAuthOpen(true)}>
                    {language === 'tw' ? 'Hyɛn mu' : 'Sign in'}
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
                  <p className="mobile-drawer__empty-title">
                    {language === 'tw' ? 'Nkɔmmɔbɔ biara nni hɔ' : 'No saved chats yet'}
                  </p>
                  <p>
                    {language === 'tw'
                      ? 'Bisa asɛm na ɛbɛda adi wɔ ha.'
                      : 'Ask a question and it will appear here.'}
                  </p>
                </div>
              ) : (
                groupByDay(conversations).map(([label, list]) => (
                  <div key={label} className="mobile-drawer__history-group">
                    <p className="mobile-drawer__group-label">
                      {language === 'tw' ? DAY_GROUP_LABEL_TW[label] || label : label}
                    </p>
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
            </div>
          </section>

          {/* ------------------------------------------------------- check history */}
          <section className="mobile-drawer__history" aria-label="Check history">
            <div className="mobile-drawer__history-head">
              <p className="mobile-drawer__history-title">
                {language === 'tw' ? 'Nhwɛso Abakɔsɛm' : 'Check History'}
              </p>
              {user && recent.length > 0 && (
                <button type="button" className="mobile-drawer__clear" onClick={clearChecks}>
                  {language === 'tw' ? 'Popa' : 'Clear'}
                </button>
              )}
            </div>

            <div className="mobile-drawer__history-body">
              {isGuest ? (
                <div className="mobile-drawer__empty">
                  <p className="mobile-drawer__empty-title">
                    {language === 'tw' ? 'Wɔnkora nhwɛso' : "Checks aren't saved"}
                  </p>
                  <p>
                    {language === 'tw'
                      ? 'Hyɛn mu na woakora nea woahwɛ.'
                      : "Sign in to keep a record of what you've checked."}
                  </p>
                  <button type="button" onClick={() => setAuthOpen(true)}>
                    {language === 'tw' ? 'Hyɛn mu' : 'Sign in'}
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
                  <p className="mobile-drawer__empty-title">
                    {language === 'tw' ? 'Nhwɛso biara nni hɔ' : 'No checks yet'}
                  </p>
                  <p>
                    {language === 'tw'
                      ? 'Yɛ afifide aduro ne aduro nhwɛso na ɛbɛda adi wɔ ha.'
                      : 'Run a herb-drug check and it will appear here.'}
                  </p>
                </div>
              ) : (
                <div className="mobile-drawer__check-list">
                  {recent.map((entry) => (
                    <div
                      key={entry.id}
                      className={`mobile-drawer__check-item tone-${SEVERITY_TONE[entry.severityId] || 'none'}`}
                    >
                      <button
                        type="button"
                        className="mobile-drawer__check-item-open"
                        onClick={() => openCheck(entry)}
                      >
                        <span className="mobile-drawer__check-dot" aria-hidden="true" />
                        <span className="mobile-drawer__check-pair">
                          {entry.herbName} <i aria-hidden="true">+</i> {entry.drugName}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="mobile-drawer__history-item-delete"
                        onClick={() => deleteCheck(entry.id)}
                        aria-label={`Delete "${entry.herbName} + ${entry.drugName}"`}
                        title="Delete"
                      >
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                          <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* ---------------------------------------------------- language + theme */}
        <div className="mobile-drawer__bottom">
          <div className="mobile-drawer__section">
            <p className="mobile-drawer__section-label">
              <span className="mobile-drawer__icon" aria-hidden="true">🌐</span>
              {language === 'tw' ? 'Kasa' : 'Language'}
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
              {language === 'tw' ? 'Su' : 'Theme'}
            </p>
            <button type="button" className="mobile-drawer__theme-btn" onClick={toggleTheme}>
              {language === 'tw'
                ? `Sesa kɔ ${theme === 'dark' ? 'hann' : 'sum'} mu`
                : `Switch to ${theme === 'dark' ? 'light' : 'dark'}`}
            </button>
          </div>
        </div>
      </aside>

      <AuthDialog
        open={authOpen}
        initialMode="signup"
        language={language}
        onClose={() => setAuthOpen(false)}
      />
    </>
  );
}
