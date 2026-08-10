import './ChatSidebar.css';

export function groupByDay(conversations) {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const groups = { Today: [], Yesterday: [], 'Previous 7 days': [], Older: [] };

  for (const c of conversations) {
    const age = now - new Date(c.updatedAt).getTime();
    if (age < day) groups.Today.push(c);
    else if (age < 2 * day) groups.Yesterday.push(c);
    else if (age < 7 * day) groups['Previous 7 days'].push(c);
    else groups.Older.push(c);
  }
  return Object.entries(groups).filter(([, list]) => list.length);
}

// Display labels for groupByDay's (English) group keys. Shared shape used by
// both ChatSidebar and MobileNavDrawer so the two read the same either way.
export const DAY_GROUP_LABEL_TW = {
  Today: 'Nnɛ',
  Yesterday: 'Ɛnnora',
  'Previous 7 days': 'Nnaawɔtwe a etwaam',
  Older: 'Tete',
};

export default function ChatSidebar({
  open,
  conversations,
  activeId,
  loading,
  isGuest,
  language = 'en',
  onSelect,
  onNew,
  onDelete,
  onClose,
  onSignIn,
}) {
  return (
    <>
      {/* Backdrop only exists on small screens, where the sidebar overlays. */}
      {open && <div className="chat-sidebar__scrim" onClick={onClose} aria-hidden="true" />}

      <aside className={`chat-sidebar${open ? ' is-open' : ''}`} aria-label="Chat history">
        <button type="button" className="chat-sidebar__new" onClick={onNew}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          {language === 'tw' ? 'Nkɔmmɔbɔ foforo' : 'New chat'}
        </button>

        <div className="chat-sidebar__body">
          {isGuest ? (
            <div className="chat-sidebar__empty">
              <p className="chat-sidebar__empty-title">
                {language === 'tw' ? 'Wɔnkora wo nkɔmmɔbɔ' : "Your chats aren't saved"}
              </p>
              <p>
                {language === 'tw'
                  ? 'Hyɛn mu na woakora wo nkɔmmɔbɔ na woasan aba abɛhwɛ bio.'
                  : 'Sign in to keep your conversations and come back to them later.'}
              </p>
              <button type="button" onClick={onSignIn}>
                {language === 'tw' ? 'Hyɛn mu' : 'Sign in'}
              </button>
            </div>
          ) : loading ? (
            <div className="chat-sidebar__skeletons" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="hs-skeleton" style={{ height: 34 }} />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div className="chat-sidebar__empty">
              <p className="chat-sidebar__empty-title">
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
              <div key={label} className="chat-sidebar__group">
                <p className="chat-sidebar__group-label">
                  {language === 'tw' ? DAY_GROUP_LABEL_TW[label] || label : label}
                </p>
                {list.map((c) => (
                  <div
                    key={c.id}
                    className={`chat-sidebar__item${c.id === activeId ? ' is-active' : ''}`}
                  >
                    <button type="button" className="chat-sidebar__title" onClick={() => onSelect(c.id)}>
                      {c.title}
                    </button>
                    <button
                      type="button"
                      className="chat-sidebar__delete"
                      onClick={() => onDelete(c.id)}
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
      </aside>
    </>
  );
}
