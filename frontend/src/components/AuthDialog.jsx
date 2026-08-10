import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import './AuthDialog.css';

export default function AuthDialog({
  open,
  onClose,
  initialMode = 'signin',
  language = 'en',
}) {
  const { signIn, signUp } = useAuth();

  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const emailRef = useRef(null);
  const dialogRef = useRef(null);

  const isSignUp = mode === 'signup';

  useEffect(() => {
    if (!open) return;

    setMode(initialMode);
    setError(null);

    const id = setTimeout(() => {
      emailRef.current?.focus();
    }, 60);

    return () => clearTimeout(id);
  }, [open, initialMode]);

  // Escape closes, and focus is kept inside the dialog while it is open.
  useEffect(() => {
    if (!open) return;

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      if (e.key !== 'Tab') return;

      const focusables = dialogRef.current?.querySelectorAll(
        'button, input, [href], select, textarea, [tabindex]:not([tabindex="-1"])'
      );

      if (!focusables?.length) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();

    if (busy) return;

    setBusy(true);
    setError(null);

    try {
      if (isSignUp) {
        await signUp(email, password, displayName);
      } else {
        await signIn(email, password);
      }

      onClose();

      setEmail('');
      setPassword('');
      setDisplayName('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="auth-overlay"
      onMouseDown={(e) =>
        e.target === e.currentTarget && onClose()
      }
    >
      <div
        className="auth-dialog"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
      >
        <button
          type="button"
          className="auth-dialog__close"
          onClick={onClose}
          aria-label={language === 'tw' ? 'To mu' : 'Close'}
        >
          ×
        </button>

        <h2 id="auth-title">
          {isSignUp
            ? (language === 'tw' ? 'Yɛ akawnt' : 'Create an account')
            : (language === 'tw' ? 'Akwaaba bio' : 'Welcome back')}
        </h2>

        <p className="auth-dialog__lede">
          {isSignUp
            ? (language === 'tw'
              ? 'Kora wo nkɔmmɔbɔ ne wo nhwɛso so na woasan aba abɛhwɛ bio.'
              : 'Save your chats and checks so you can come back to them later.')
            : (language === 'tw'
              ? 'Hyɛn mu na woahwɛ wo nkɔmmɔbɔ ne nhwɛso a woakora.'
              : 'Sign in to see your saved chats and checks.')}
        </p>

        <form onSubmit={handleSubmit}>
          {isSignUp && (
            <label>
              <span>
                {language === 'tw' ? <>Din <em>(ɛho nhia)</em></> : <>Name <em>(optional)</em></>}
              </span>

              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ama"
                autoComplete="name"
              />
            </label>
          )}

          <label>
            <span>Email</span>

            <input
              ref={emailRef}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>

          <label>
            <span>Password</span>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                isSignUp
                  ? (language === 'tw' ? 'Nkyerɛde 8 anaa boro saa' : 'At least 8 characters')
                  : (language === 'tw' ? 'Wo password' : 'Your password')
              }
              autoComplete={
                isSignUp
                  ? 'new-password'
                  : 'current-password'
              }
              minLength={isSignUp ? 8 : undefined}
              required
            />
          </label>

          {error && (
            <p
              className="auth-dialog__error"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            className="auth-dialog__submit"
            disabled={busy}
          >
            {busy ? (
              <>
                <span
                  className="auth-dialog__spinner"
                  aria-hidden="true"
                />

                {isSignUp
                  ? (language === 'tw' ? 'Ɛreyɛ akawnt…' : 'Creating account…')
                  : (language === 'tw' ? 'Ɛrehyɛn mu…' : 'Signing in…')}
              </>
            ) : isSignUp ? (
              language === 'tw' ? 'Yɛ akawnt' : 'Create account'
            ) : (
              language === 'tw' ? 'Hyɛn mu' : 'Sign in'
            )}
          </button>
        </form>

        <p className="auth-dialog__switch">
          {isSignUp
            ? (language === 'tw' ? 'Wowɔ akawnt dedaw?' : 'Already have an account?')
            : (language === 'tw' ? 'Wonni akawnt?' : "Don't have an account?")}

          <button
            type="button"
            onClick={() => {
              setMode(
                isSignUp
                  ? 'signin'
                  : 'signup'
              );
              setError(null);
            }}
          >
            {isSignUp
              ? (language === 'tw' ? 'Hyɛn mu' : 'Sign in')
              : (language === 'tw' ? 'Yɛ baako' : 'Create one')}
          </button>
        </p>

        <p className="auth-dialog__guest">
          {language === 'tw'
            ? "Wobɛtumi de HerbSafe adi dwuma a wonni akawnt — wo abakɔsɛm nkoraa."
            : (
              <>
                You can keep using HerbSafe without an account —
                your history just won&rsquo;t be saved.
              </>
            )}
        </p>
      </div>
    </div>
  );
}