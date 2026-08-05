import { useEffect, useState } from 'react';
import { subscribeBackendStatus, wakeBackend } from '../services/api';
import './BackendStatus.css';

/**
 * A cold start on the hosting tier we use can take the better part of a minute.
 * The user is told the wait is finite and that nothing is broken, but not why -
 * hosting arrangements are our concern, not theirs, and naming them invites
 * doubt about the product. Keep the copy here neutral and reassuring.
 */
export default function BackendStatus() {
  const [status, setStatus] = useState('unknown');
  const [seconds, setSeconds] = useState(0);

  useEffect(() => subscribeBackendStatus(setStatus), []);

  useEffect(() => {
    if (status !== 'waking') {
      setSeconds(0);
      return;
    }
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [status]);

  if (status !== 'waking' && status !== 'unreachable') return null;

  const unreachable = status === 'unreachable';

  return (
    <div
      className={`backend-status${unreachable ? ' is-error' : ''}`}
      role="status"
      aria-live="polite"
    >
      {unreachable ? (
        <>
          <span className="backend-status__icon" aria-hidden="true">!</span>
          <span>
            HerbSafe is taking longer than usual to load.
            <button
              type="button"
              onClick={() => {
                window.location.reload();
              }}
            >
              Try again
            </button>
          </span>
        </>
      ) : (
        <>
          <span className="backend-status__spinner" aria-hidden="true" />
          <span>
            Getting things ready&hellip;
            {seconds > 3 && <span className="backend-status__timer"> ({seconds}s)</span>}
          </span>
        </>
      )}
    </div>
  );
}
