import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import AuthDialog from './AuthDialog';
import './AccountMenu.css';

const initialOf = (user) =>
  (user?.displayName?.trim() || user?.email || '?').trim().charAt(0).toUpperCase();

export default function AccountMenu({ language = 'en' }) {
  const { user, loading, signOut } = useAuth();
  const [dialog, setDialog] = useState(null); // null | 'signin' | 'signup'
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e) {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (loading) {
    return <span className="account__placeholder" aria-hidden="true" />;
  }

  if (!user) {
    return (
      <>
        <button type="button" className="account__signin" onClick={() => setDialog('signin')}>
          {language === 'tw' ? 'Hyɛn mu' : 'Sign in'}
        </button>
        <AuthDialog
          open={Boolean(dialog)}
          initialMode={dialog || 'signin'}
          language={language}
          onClose={() => setDialog(null)}
        />
      </>
    );
  }

  return (
    <div className="account" ref={wrapRef}>
      <button
        type="button"
        className="account__avatar"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        title={user.email}
      >
        {initialOf(user)}
      </button>

      {open && (
        <div className="account__menu" role="menu">
          <div className="account__identity">
            <strong>{user.displayName || (language === 'tw' ? 'Wahyɛn mu' : 'Signed in')}</strong>
            <small>{user.email}</small>
          </div>
          <p className="account__note">
            {language === 'tw'
              ? 'Yɛrekora wo nkɔmmɔbɔ ne wo nhwɛso.'
              : 'Your chats and checks are being saved.'}
          </p>
          <button
            type="button"
            role="menuitem"
            className="account__signout"
            onClick={() => {
              setOpen(false);
              signOut();
            }}
          >
            {language === 'tw' ? 'Fi adi' : 'Sign out'}
          </button>
        </div>
      )}
    </div>
  );
}
