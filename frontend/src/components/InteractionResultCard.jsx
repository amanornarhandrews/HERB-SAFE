import SeverityGauge from './SeverityGauge';
import './InteractionResultCard.css';

// Maps a severity id to the accent used for the card's rail, chips and glow.
const SEVERITY_TONE = {
  S001: 'low',
  S002: 'moderate',
  S003: 'high',
  S004: 'contra',
  S005: 'unknown',
};

export default function InteractionResultCard({ result }) {
  if (!result) return null;

  if (result.status === 'NOT_FOUND') {
    return (
      <div className="result-card result-card--neutral">
        <span className="result-card__glyph" aria-hidden="true">?</span>
        <p>{result.message}</p>
      </div>
    );
  }

  if (result.status === 'NO_INTERACTION_FOUND') {
    return (
      <div className="result-card result-card--neutral result-card--clear">
        <span className="result-card__glyph" aria-hidden="true">✓</span>
        <div>
          <h3>
            {result.herb.herb_name} <span className="result-card__plus">+</span> {result.drug.drug_name}
          </h3>
          <p className="result-card__status">No documented interaction found</p>
          <p className="result-card__note">{result.message}</p>
        </div>
      </div>
    );
  }

  const { herb, drug, interaction } = result;
  const { severity, reference } = interaction;
  // Unknown ids fall back to the neutral tone, never to "low".
  const tone = SEVERITY_TONE[severity.id] || 'unknown';

  return (
    <article className={`result-card result-card--${tone}`}>
      <span className="result-card__rail" aria-hidden="true" />

      <div className="result-card__header hs-stagger">
        <div style={{ '--i': 0 }}>
          <p className="result-card__eyebrow">
            {tone === 'unknown' ? 'Evidence unclear' : 'Interaction found'}
          </p>
          <h3>
            {herb.herb_name} <span className="result-card__plus">+</span> {drug.drug_name}
          </h3>
          <p className="result-card__sub">
            {herb.local_name ? `${herb.local_name} · ` : ''}
            {drug.generic_name}
          </p>
        </div>
        <div style={{ '--i': 1 }}>
          <SeverityGauge severityId={severity.id} severityName={severity.uiDisplay} size="sm" />
        </div>
      </div>

      <div className="result-card__meta hs-stagger">
        <span className="result-card__chip" style={{ '--i': 2 }}>
          Evidence: {interaction.evidenceLevel || 'Not stated'}
        </span>
        {interaction.mechanism && (
          <span className="result-card__chip" style={{ '--i': 3 }}>
            Mechanism documented
          </span>
        )}
        {severity.guidance && (
          <span className="result-card__chip result-card__chip--tone" style={{ '--i': 4 }}>
            {severity.guidance}
          </span>
        )}
      </div>

      <dl className="result-card__body hs-stagger">
        <div className="result-card__row" style={{ '--i': 5 }}>
          <dt>Effect</dt>
          <dd>{interaction.effect}</dd>
        </div>
        {interaction.mechanism && (
          <div className="result-card__row" style={{ '--i': 6 }}>
            <dt>Mechanism</dt>
            <dd>{interaction.mechanism}</dd>
          </div>
        )}
        <div className="result-card__row" style={{ '--i': 7 }}>
          <dt>Recommendation</dt>
          <dd className="result-card__recommendation">{interaction.recommendation}</dd>
        </div>
      </dl>

      <footer className="result-card__foot">
        {reference && (
          <p className="result-card__ref">
            Source: {reference.title}
            {reference.year ? ` (${reference.year})` : ''}
          </p>
        )}
        <p className="result-card__disclaimer">
          Demo dataset for educational purposes. Always confirm with a qualified healthcare professional.
        </p>
      </footer>
    </article>
  );
}
