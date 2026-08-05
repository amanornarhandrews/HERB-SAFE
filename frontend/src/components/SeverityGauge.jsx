import { useEffect, useState } from 'react';
import './SeverityGauge.css';

const SEVERITY_CONFIG = {
  S001: { label: 'Low Risk', rank: 1, color: 'var(--sev-low)', bg: 'var(--sev-low-bg)' },
  S002: { label: 'Use with caution', rank: 2, color: 'var(--sev-moderate)', bg: 'var(--sev-moderate-bg)' },
  S003: { label: 'High Risk', rank: 3, color: 'var(--sev-high)', bg: 'var(--sev-high-bg)' },
  S004: { label: 'Do not use together', rank: 4, color: 'var(--sev-contra)', bg: 'var(--sev-contra-bg)' },
  // Rank 0 is an absence of evidence, not a low reading. It must never render
  // as a position on the dial - showing "unknown" as "Low Risk" would tell a
  // user a combination is safer than the data supports.
  S005: { label: 'Not Enough Evidence', rank: 0, color: 'var(--sev-unknown)', bg: 'var(--sev-unknown-bg)' },
};

// Anything unrecognised is treated as unknown rather than defaulting to Low.
const UNKNOWN = SEVERITY_CONFIG.S005;

const ARC_LENGTH = 157; // path length of the 180-degree arc below

// Arc dial: needle position encodes severity rank 1-4 across a 180-degree sweep.
// The needle and arc animate from zero on mount so a new result reads as a
// measurement being taken rather than a static badge appearing.
export default function SeverityGauge({ severityId, severityName, size = 'md' }) {
  const config = SEVERITY_CONFIG[severityId] || UNKNOWN;
  const indeterminate = config.rank === 0;
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    setArmed(false);
    const id = requestAnimationFrame(() => setArmed(true));
    return () => cancelAnimationFrame(id);
  }, [severityId]);

  // Indeterminate results park the needle upright over an empty dial.
  const angle = indeterminate ? 0 : armed ? -90 + (config.rank - 1) * (180 / 3) : -90;
  const filled = indeterminate || !armed ? 0 : (config.rank / 4) * ARC_LENGTH;

  return (
    <div
      className={`gauge gauge--${size}${indeterminate ? ' gauge--unknown' : ''}`}
      role="img"
      aria-label={`Severity: ${severityName || config.label}`}
      style={{ '--sev-color': config.color, '--sev-bg': config.bg }}
    >
      <svg viewBox="0 0 120 76" className="gauge__svg">
        <path
          d="M 10 65 A 50 50 0 0 1 110 65"
          fill="none"
          stroke="var(--border)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={indeterminate ? '2 12' : undefined}
        />
        <path
          className="gauge__arc"
          d="M 10 65 A 50 50 0 0 1 110 65"
          fill="none"
          stroke="var(--sev-color)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${ARC_LENGTH}`}
        />
        {indeterminate ? (
          <text x="60" y="58" className="gauge__unknown-mark" textAnchor="middle" fill="var(--sev-color)">
            ?
          </text>
        ) : (
          <g className="gauge__needle" transform={`rotate(${angle} 60 65)`}>
            <line x1="60" y1="65" x2="60" y2="22" stroke="var(--sev-color)" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="60" cy="65" r="6" fill="var(--surface)" stroke="var(--sev-color)" strokeWidth="3" />
          </g>
        )}
      </svg>
      <div className="gauge__label">{severityName || config.label}</div>
    </div>
  );
}
